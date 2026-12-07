import { gsap } from 'gsap';
import { FeatureMotionCard } from './FeatureMotionCard.js';
import { stories } from './stories/index.js';
import './studio.css';

const stage = document.getElementById('studio-stage');
const select = document.getElementById('studio-story');
const play = document.getElementById('studio-play');
const replay = document.getElementById('studio-replay');
const speed = document.getElementById('studio-speed');
const width = document.getElementById('studio-width');
const reduced = document.getElementById('studio-reduced');
const fallback = document.getElementById('studio-fallback');
const gallery = document.getElementById('studio-gallery');
const scrub = document.getElementById('studio-time');
const output = document.getElementById('studio-time-value');
const status = document.getElementById('studio-state');
let views = [];
let paused = false;
let scrubbing = false;
let lastScene = '';

function announce(time, scene, story) {
  if (scrubbing || gallery.checked) return;
  scrub.value = String(time);
  output.value = `${time.toFixed(1)} / 14.0s`;
  const state = `${story.name}: scene ${scene + 1}/6 · ${story.scenes[scene].title}`;
  if (state !== lastScene) { status.textContent = state; lastScene = state; }
}
function render() {
  views.forEach(view => view.destroy());
  views = [];
  stage.replaceChildren();
  stage.classList.toggle('studio-stage--gallery', gallery.checked);
  const selected = select.value === 'all' ? stories : stories.filter(story => story.id === select.value);
  selected.forEach(story => {
    const scenes = gallery.checked ? story.scenes : [null];
    scenes.forEach((scene, index) => {
      const wrapper = document.createElement('article');
      wrapper.className = 'studio-sample';
      wrapper.innerHTML = `<div class="studio-sample-header"><h2>${story.name}</h2><span>${scene ? `${index + 1}/6 · ${scene.title}` : '14-second loop'}</span></div><div class="studio-visual cx-system-preview" data-testid="${story.id}${scene ? `-scene-${index + 1}` : ''}"></div>`;
      stage.appendChild(wrapper);
      let view;
      view = new FeatureMotionCard(wrapper.querySelector('.studio-visual'), story, { gsap: fallback.checked ? null : gsap, manual: true, initialDelay: gallery.checked ? 0 : stories.indexOf(story) * .28, onUpdate: snapshot => { if (view === views[0]) announce(snapshot.time, snapshot.scene, story); } });
      views.push(view);
      view.engine.setPaused(gallery.checked || paused);
      view.engine.setSpeed(Number(speed.value));
      if (scene) view.engine.seek(scene.end - .3);
      else view.engine.setReducedMotion(reduced.checked || matchMedia('(prefers-reduced-motion: reduce)').matches);
    });
  });
  scrub.disabled = gallery.checked || reduced.checked || fallback.checked;
  play.disabled = gallery.checked || reduced.checked || fallback.checked;
  replay.disabled = gallery.checked || reduced.checked || fallback.checked;
  play.textContent = paused ? 'Play' : 'Pause';
  if (gallery.checked) status.textContent = 'All six stages of each selected story, held for inspection.';
  else if (reduced.checked) status.textContent = 'Reduced-motion preview: meaningful final states, no playback.';
  else if (fallback.checked) status.textContent = 'Static fallback: meaningful final states without GSAP.';
}
select.addEventListener('change', render);
gallery.addEventListener('change', render);
reduced.addEventListener('change', render);
fallback.addEventListener('change', render);
width.addEventListener('change', () => { stage.dataset.width = width.value; });
play.addEventListener('click', () => { paused = !paused; views.forEach(view => view.engine.setPaused(paused)); play.textContent = paused ? 'Play' : 'Pause'; });
replay.addEventListener('click', () => views.forEach(view => view.engine.replay()));
speed.addEventListener('change', () => views.forEach(view => view.engine.setSpeed(Number(speed.value))));
scrub.addEventListener('input', () => {
  scrubbing = true;
  paused = true;
  play.textContent = 'Play';
  views.forEach(view => { view.engine.setPaused(true); view.engine.seek(Number(scrub.value)); });
  output.value = `${Number(scrub.value).toFixed(1)} / 14.0s`;
  const story = views[0]?.story;
  const index = views[0]?.engine.model.sceneAt(Number(scrub.value));
  if (story) status.textContent = `${story.name}: scene ${index + 1}/6 · ${story.scenes[index].title}`;
  scrubbing = false;
});
window.addEventListener('pagehide', () => views.forEach(view => view.destroy()), { once: true });
document.getElementById('capture-save').addEventListener('click', async () => {
  const output = document.getElementById('capture-status');
  try {
    const response = await fetch('/__motion-studio/capture', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: document.getElementById('capture-name').value, data: document.getElementById('capture-data').value }) });
    if (!response.ok) throw new Error(await response.text());
    output.textContent = `Saved ${(await response.json()).saved}`;
    document.getElementById('capture-data').value = '';
  } catch (error) { output.textContent = error.message; }
});
if (import.meta.hot) import.meta.hot.dispose(() => views.forEach(view => view.destroy()));
render();
