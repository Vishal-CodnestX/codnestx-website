import { StoryTimeline, formatNumber } from './StoryTimeline.js';

export class SceneTransition {
  static add(timeline, element, scene, last) {
    timeline.fromTo(element, { autoAlpha: 0, y: 7 }, { autoAlpha: 1, y: 0, duration: .24, ease: 'power2.out', immediateRender: false }, scene.start);
    if (!last) timeline.to(element, { autoAlpha: 0, y: -5, duration: .18, ease: 'power1.in' }, scene.end - .18);
  }
}

export class MotionEngine {
  constructor(view, { gsap = window.gsap, manual = false, initialDelay = 0, onUpdate } = {}) {
    this.view = view;
    this.model = new StoryTimeline(view.story);
    this.gsap = gsap;
    this.manual = manual;
    this.visible = manual;
    this.paused = false;
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.delay = initialDelay;
    this.onUpdate = onUpdate;
    this.initialized = false;
    this.timeline = null;
    this.time = 0;
    this.speed = 1;
    this.build();
  }
  build() {
    if (!this.gsap) { this.staticState(); return; }
    const gsap = this.gsap;
    const clock = { value: 0 };
    gsap.set(this.view.scenes, { autoAlpha: 0 });
    const timeline = gsap.timeline({ paused: true, repeat: -1, repeatDelay: .4, onUpdate: () => this.render(timeline.time()) });
    timeline.to(clock, { value: 14, duration: 14, ease: 'none' }, 0);
    this.view.scenes.forEach((element, index) => {
      const scene = this.view.story.scenes[index];
      SceneTransition.add(timeline, element, scene, index === 5);
      element.querySelectorAll('[data-counter-to]').forEach(counter => {
        const value = { current: Number(counter.dataset.counterFrom) };
        const duration = scene.type === 'production' ? 2.4 : scene.type === 'revenue' ? 1.35 : 1.15;
        timeline.fromTo(value, { current: Number(counter.dataset.counterFrom) }, { current: Number(counter.dataset.counterTo), duration, ease: 'power1.inOut', immediateRender: false, onUpdate: () => {
          counter.textContent = formatNumber(value.current, counter.dataset.currency === 'true') + counter.dataset.suffix;
        } }, scene.start + .28);
      });
      element.querySelectorAll('.fm-progress-fill').forEach(bar => {
        const end = scene.type === 'stock' ? .7 : 1;
        timeline.fromTo(bar, { scaleX: 0 }, { scaleX: end, transformOrigin: 'left', duration: scene.type === 'production' ? 2.4 : 1.2, immediateRender: false, ease: 'power1.inOut' }, scene.start + .28);
      });
      element.querySelectorAll('.fm-chart-line').forEach(path => timeline.fromTo(path, { strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: scene.type === 'production' ? 2.4 : 1.35, ease: 'power1.inOut', immediateRender: false }, scene.start + .28));
      element.querySelectorAll('.fm-chart-area').forEach(area => timeline.fromTo(area, { opacity: 0 }, { opacity: .06, duration: 1, immediateRender: false }, scene.start + .5));
      element.querySelectorAll('.fm-scan-line').forEach(line => timeline.fromTo(line, { top: '10%', opacity: 0 }, { top: '82%', opacity: 1, duration: 1.4, immediateRender: false, ease: 'none' }, scene.start + .25));
      element.querySelectorAll('.fm-data-packet').forEach((packet, position) => timeline.fromTo(packet, { attr: { cx: 5 }, opacity: 0 }, { attr: { cx: 19 }, opacity: 1, duration: .7, repeat: 1, immediateRender: false, ease: 'power1.inOut' }, scene.start + .25 + position * .15));
      element.querySelectorAll('.fm-task-check').forEach((check, position) => timeline.fromTo(check, { backgroundColor: '#ffffff', color: '#94a3b8' }, { backgroundColor: '#f0f7f4', color: '#137452', duration: .25, immediateRender: false }, scene.start + .4 + position * .4));
      element.querySelectorAll('.fm-approved,.fm-delivered,.fm-node-dispatched').forEach(target => timeline.fromTo(target, { autoAlpha: 0, y: 3 }, { autoAlpha: 1, y: 0, duration: .25, immediateRender: false }, scene.start + .9));
      element.querySelectorAll('.fm-pending').forEach(target => timeline.to(target, { autoAlpha: 0, duration: .2 }, scene.start + .8));
      element.querySelectorAll('.fm-success').forEach(target => timeline.fromTo(target, { scale: .98 }, { scale: 1, duration: .4, immediateRender: false, ease: 'power2.out' }, scene.start + .25));
    });
    this.timeline = timeline;
    this.seek(.3);
    if (this.reduced) this.staticState();
  }
  render(time) {
    this.time = time;
    const index = this.model.sceneAt(time);
    this.view.setScene(index, time, this.model);
    this.onUpdate?.({ time, scene: index, playing: this.isPlaying() });
  }
  reconcile() {
    if (!this.timeline) return;
    if (this.reduced) { this.staticState(); return; }
    const canPlay = !this.paused && this.visible && !document.hidden;
    if (!canPlay) { this.pendingStart?.kill(); this.pendingStart = null; this.timeline.pause(); }
    else if (!this.initialized && this.delay) {
      if (!this.pendingStart) this.pendingStart = this.gsap.delayedCall(this.delay, () => { this.initialized = true; this.pendingStart = null; this.reconcile(); });
    } else { this.initialized = true; this.timeline.play(); }
    this.view.root.dataset.fmPlaying = String(this.isPlaying());
  }
  setVisible(value) { this.visible = value; this.reconcile(); }
  setPaused(value) { this.paused = value; this.reconcile(); }
  setReducedMotion(value) {
    this.reduced = value;
    this.view.root.dataset.fmReduced = String(value);
    if (!value) this.seek(.3);
    this.reconcile();
  }
  setSpeed(value) { this.speed = value; this.timeline?.timeScale(value); }
  seek(time) {
    if (!this.timeline) { this.staticState(); return; }
    const value = Math.max(.001, Math.min(14, Number(time)));
    this.timeline?.time(value, false);
    this.render(value);
  }
  replay() { if (this.reduced) { this.staticState(); return; } this.seek(.001); this.reconcile(); }
  isPlaying() { return Boolean(this.timeline && !this.timeline.paused() && !this.reduced); }
  staticState() {
    this.timeline?.pause();
    if (this.timeline) this.timeline.time(13.5, false);
    this.view.scenes.forEach((scene, index) => {
      if (this.gsap) this.gsap.set(scene, { autoAlpha: index === 5 ? 1 : 0, y: 0 });
      else { scene.style.visibility = index === 5 ? 'visible' : 'hidden'; scene.style.opacity = index === 5 ? '1' : '0'; }
    });
    if (!this.gsap) {
      this.view.canvas.querySelectorAll('[data-counter-to]').forEach(counter => {
        counter.textContent = formatNumber(Number(counter.dataset.counterTo), counter.dataset.currency === 'true') + counter.dataset.suffix;
      });
      this.view.canvas.querySelectorAll('.fm-chart-line').forEach(path => { path.style.strokeDashoffset = '0'; });
      this.view.canvas.querySelectorAll('.fm-chart-area').forEach(path => { path.style.opacity = '.06'; });
    }
    this.view.root.dataset.fmReduced = String(this.reduced);
    this.view.root.dataset.fmPlaying = 'false';
    this.render(14);
  }
  destroy() { this.pendingStart?.kill(); this.timeline?.kill(); this.timeline = null; }
}
