import { mountFeatureMotion } from './src/feature-motion/index.js';
import { createIcon, mountSystemIcons } from './src/feature-motion/icons.js';

const section = document.getElementById('business-systems-section');

if (section) {
  mountSystemIcons(section);
  const grid = section.querySelector('.cx-systems-grid');
  const hub = section.querySelector('.cx-systems-hub');
  const svg = section.querySelector('.cx-systems-connections');
  const cards = [...section.querySelectorAll('.cx-systems-card')];
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = section.querySelector('.cx-systems-motion');
  const label = toggle ? toggle.querySelector('span') : null;
  let userPaused = false;
  let resizeFrame = 0;

  function updateMotion() {
    const paused = userPaused || motion.matches;
    section.classList.toggle('is-motion-paused', paused);
    if (toggle) {
      toggle.setAttribute('aria-pressed', String(paused));
      toggle.disabled = motion.matches;
      const icon = toggle.querySelector('svg');
      if (icon) icon.replaceWith(createIcon(paused ? 'play' : 'pause', 'cx-systems-motion-icon'));
      if (label) label.textContent = motion.matches ? 'Reduced motion enabled' : paused ? 'Resume animation' : 'Pause animation';
    }
  }
  if (toggle) toggle.addEventListener('click', () => { userPaused = !userPaused; updateMotion(); });
  motion.addEventListener('change', updateMotion);
  updateMotion();

  // Derive the routes from actual card bounds so they stay connected at every breakpoint.
  function drawConnections() {
    const bounds = grid.getBoundingClientRect();
    const center = hub.getBoundingClientRect();
    const mobile = window.matchMedia('(max-width: 639px)').matches;
    svg.setAttribute('viewBox', `0 0 ${bounds.width} ${bounds.height}`);
    const hubX = center.left - bounds.left + center.width / 2;
    const hubY = center.top - bounds.top;
    const wires = [];

    cards.forEach((card, index) => {
      // On mobile, each pair shares a short vertical connection in the space beside the hub.
      if (mobile && index !== 1 && index !== 2) return;
      const box = card.getBoundingClientRect();
      const upper = index < 2;
      const startX = box.left - bounds.left + box.width / 2;
      const startY = upper ? box.bottom - bounds.top : box.top - bounds.top;
      const endX = mobile ? hubX : center.left - bounds.left + (index % 2 === 0 ? 14 : center.width - 14);
      const endY = upper ? hubY + 20 : hubY + center.height - 20;
      const midY = mobile ? (startY + endY) / 2 : upper ? hubY + 22 : hubY + center.height - 22;
      const d = `M ${startX} ${startY} C ${startX} ${midY}, ${startX} ${midY}, ${(startX + endX) / 2} ${midY} S ${endX} ${midY}, ${endX} ${endY}`;
      wires.push(`<path class="cx-system-wire" d="${d}"/><path class="cx-system-signal" d="${d}" style="animation-delay:-${index * 1.25}s"/>`);
    });
    svg.innerHTML = wires.join('');
  }
  const sizeObserver = new ResizeObserver(() => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(drawConnections);
  });
  sizeObserver.observe(grid);
  sizeObserver.observe(hub);
  drawConnections();
  document.fonts.ready.then(drawConnections);

  // Content is visible by default; only enhance elements once the observers are available.
  if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-revealed');
        reveal.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    section.querySelectorAll('[data-system-reveal]').forEach(element => {
      element.classList.add('will-reveal');
      reveal.observe(element);
    });
    const visibility = new IntersectionObserver(entries => {
      section.classList.toggle('is-in-view', entries.some(entry => entry.isIntersecting));
    }, { threshold: 0 });
    visibility.observe(section);
  } else {
    section.classList.add('is-in-view');
  }
  mountFeatureMotion(section);
}
