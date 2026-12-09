import { FeatureMotionCard } from './FeatureMotionCard.js';
import { stories } from './stories/index.js';

export function mountFeatureMotion(section) {
  const ids = ['erp', 'crm', 'hrms', 'ai'];
  const cards = [];
  stories.forEach((story, index) => {
    const root = section.querySelector(`#cx-system-${ids[index]} .cx-system-preview`);
    if (!root) return;
    try { cards.push(new FeatureMotionCard(root, story, { initialDelay: index * .28 })); }
    catch (error) {
      root.querySelector('.fm-canvas')?.remove();
      root.classList.remove('fm-mounted');
      root.querySelectorAll('.fm-size-anchor').forEach(child => { child.classList.remove('fm-size-anchor'); child.removeAttribute('aria-hidden'); });
      console.warn(`Feature motion fallback: ${story.id}`, error);
    }
  });
  const update = () => cards.forEach(card => card.engine.setPaused(section.classList.contains('is-motion-paused')));
  const observer = new MutationObserver(update);
  observer.observe(section, { attributes: true, attributeFilter: ['class'] });
  update();
  const destroy = () => { observer.disconnect(); cards.forEach(card => card.destroy()); };
  const onPageHide = event => { if (!event.persisted) destroy(); else cards.forEach(card => card.engine.setPaused(true)); };
  window.addEventListener('pagehide', onPageHide, { once: true });
  window.addEventListener('pageshow', update);
  const cleanup = () => { destroy(); window.removeEventListener('pagehide', onPageHide); window.removeEventListener('pageshow', update); };
  if (typeof import.meta !== 'undefined' && import.meta.hot) import.meta.hot.dispose(cleanup);
  return { cards, destroy: cleanup };
}
