import { MotionEngine } from './MotionEngine.js';
import { Icon, escapeHTML, renderScene } from './components.js';
import './feature-motion.css';

export class FeatureMotionCard {
  constructor(root, story, options = {}) {
    this.root = root;
    this.story = story;
    this.originalChildren = [...root.children];
    this.originalChildren.forEach(child => { child.classList.add('fm-size-anchor'); child.setAttribute('aria-hidden', 'true'); });
    root.classList.add('fm-mounted');
    root.dataset.fmStory = story.id;
    root.dataset.fmTone = story.tone;
    this.canvas = document.createElement('div');
    this.canvas.className = 'fm-canvas';
    this.canvas.innerHTML = `<div class="fm-header"><span class="fm-story-title">${Icon(({ erp: 'box', crm: 'message', hrms: 'people', automation: 'document' })[story.id])}<strong>${escapeHTML(story.title)}</strong></span></div>
      <div class="fm-trace">${escapeHTML(story.trace)}</div>
      <div class="fm-stage">${story.scenes.map((scene, index) => `<div class="fm-scene" data-scene="${index}" role="group" aria-label="${escapeHTML(scene.title)}" aria-hidden="true">${renderScene(scene)}</div>`).join('')}</div>
      <div class="fm-footer"><div class="fm-footer-copy"><span class="fm-scene-caption"></span><div class="fm-timeline-track" aria-hidden="true">${story.scenes.map(() => '<span><i></i></span>').join('')}</div></div><button class="fm-replay" type="button" aria-label="Replay ${escapeHTML(story.name)} story" title="Replay story">${Icon('replay')}</button></div>
      <span class="fm-sr-only">${escapeHTML(story.summary)} All people and transactions are illustrative.</span>`;
    root.appendChild(this.canvas);
    this.scenes = [...this.canvas.querySelectorAll('.fm-scene')];
    this.caption = this.canvas.querySelector('.fm-scene-caption');
    this.tracks = [...this.canvas.querySelectorAll('.fm-timeline-track i')];
    this.engine = new MotionEngine(this, options);
    this.replay = () => this.engine.replay();
    this.canvas.querySelector('.fm-replay').addEventListener('click', this.replay);
    this.media = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.onMedia = () => { this.engine.setReducedMotion(this.media.matches); this.updateReplay(); };
    this.media.addEventListener('change', this.onMedia);
    this.onVisibility = () => this.engine.reconcile();
    document.addEventListener('visibilitychange', this.onVisibility);
    if (!options.manual) {
      this.observer = new IntersectionObserver(entries => this.engine.setVisible(entries.some(entry => entry.isIntersecting)), { threshold: .2 });
      this.observer.observe(root);
    }
    this.updateReplay();
  }
  setScene(index, time, model) {
    this.root.dataset.fmScene = String(index + 1);
    this.root.dataset.fmTime = time.toFixed(2);
    const labels = {
      erp: ['Order received', 'Check stock', 'Production job', 'Production progress', 'Pack & dispatch', 'Order dispatched'],
      crm: ['New enquiry', 'Create lead', 'Assign owner', 'Create quotation', 'Send quotation', 'Deal won'],
      hrms: ['Selfie check-in', 'Attendance verified', 'Daily tasks', 'Leave approval', 'Month-end payroll', 'Salary slip delivered'],
      automation: ['Purchase order received', 'Scan purchase order', 'Extract order details', 'Create ERP draft', 'Assign order owner', 'Workflow completed'],
    };
    this.caption.textContent = `${index + 1}/6 · ${labels[this.story.id][index]}`;
    this.scenes.forEach((scene, position) => scene.setAttribute('aria-hidden', String(position !== index)));
    this.tracks.forEach((track, position) => { track.style.transform = `scaleX(${model.progressAt(time, position)})`; });
  }
  updateReplay() {
    const button = this.canvas.querySelector('.fm-replay');
    button.disabled = this.media.matches;
    button.title = this.media.matches ? 'Static preview: reduced motion enabled' : 'Replay story';
  }
  destroy() {
    this.engine.destroy();
    this.observer?.disconnect();
    this.media.removeEventListener('change', this.onMedia);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.canvas.remove();
    this.originalChildren.forEach(child => { child.classList.remove('fm-size-anchor'); child.removeAttribute('aria-hidden'); });
    this.root.classList.remove('fm-mounted');
    this.root.removeAttribute('data-fm-compact');
    ['fmStory', 'fmTone', 'fmScene', 'fmTime', 'fmPlaying', 'fmReduced'].forEach(key => delete this.root.dataset[key]);
  }
}
