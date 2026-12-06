import {
  createElement, Mail, MessageSquare, UsersRound, Check, FileText,
  RefreshCw, Package, ArrowRight, RotateCcw, Boxes, Handshake,
  Zap, Layers, UserRound, CalendarCheck, Pause, Play,
} from 'lucide';

// Named imports keep the shipped icon set limited to the symbols used here.
const icons = {
  mail: [Mail, 'mail'],
  message: [MessageSquare, 'message-square'],
  people: [UsersRound, 'users-round'],
  check: [Check, 'check'],
  document: [FileText, 'file-text'],
  sync: [RefreshCw, 'refresh-cw'],
  box: [Package, 'package'],
  arrow: [ArrowRight, 'arrow-right'],
  replay: [RotateCcw, 'rotate-ccw'],
  boxes: [Boxes, 'boxes'],
  handshake: [Handshake, 'handshake'],
  bolt: [Zap, 'zap'],
  layers: [Layers, 'layers'],
  person: [UserRound, 'user-round'],
  task: [CalendarCheck, 'calendar-check'],
  pause: [Pause, 'pause'],
  play: [Play, 'play'],
};

export function createIcon(name, className = 'fm-icon') {
  const [node, label] = icons[name] || icons.document;
  const svg = createElement(node);
  svg.setAttribute('class', `lucide lucide-${label} ${className}`.trim());
  svg.setAttribute('data-lucide', label);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('stroke-width', '1.6');
  return svg;
}

export const Icon = (name, className = '') => createIcon(name, `fm-icon ${className}`).outerHTML;

export function mountSystemIcons(section) {
  const symbols = {
    'cx-sys-layers': 'layers', 'cx-sys-boxes': 'boxes',
    'cx-sys-handshake': 'handshake', 'cx-sys-users': 'people',
    'cx-sys-bolt': 'bolt', 'cx-sys-mail': 'mail',
    'cx-sys-person': 'person', 'cx-sys-task': 'task',
  };
  Object.entries(symbols).forEach(([id, name]) => {
    const symbol = section.querySelector(`#${id}`);
    if (!symbol) return;
    const svg = createIcon(name);
    symbol.replaceChildren(...svg.children);
    symbol.dataset.lucide = svg.dataset.lucide;
  });
}
