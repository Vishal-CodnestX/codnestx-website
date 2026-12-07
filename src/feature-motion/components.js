import { asset, profiles, integrations } from './assets.js';
import { formatNumber } from './StoryTimeline.js';
import { Icon, createIcon } from './icons.js';
export { Icon } from './icons.js';

export const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const e = escapeHTML;


export function ProfileCard(key, detail, badge = '') {
  const p = profiles[key];
  return `<div class="fm-profile">${Portrait(key)}<div class="fm-profile-copy"><strong>${e(p.name)}</strong><small>${e(detail || p.role)}</small></div>${badge ? `<span class="fm-badge">${e(badge)}</span>` : ''}</div>`;
}
export function Portrait(key, cls = '') {
  const p = profiles[key];
  return `<img class="fm-avatar ${cls}" src="${e(p.image)}" width="36" height="36" alt="Illustrative ${e(p.name)} profile" decoding="async"/>`;
}
export function IntegrationLogo(key) {
  const integration = integrations[key];
  return `<span class="fm-integration" data-integration="${e(key)}">${integration.image ? `<img src="${e(integration.image)}" width="20" height="20" alt="${integration.wordmark ? e(integration.label) : ''}"/>` : Icon(integration.icon)}${integration.wordmark ? '' : `<span>${e(integration.label)}</span>`}</span>`;
}
export function NotificationCard(scene) {
  return `<div class="fm-notification">${IntegrationLogo(scene.integration)}<strong>${e(scene.label)}</strong><p>${e(scene.text)}</p>${scene.attachment ? `<div class="fm-attachment">${Icon('document')}<span>${e(scene.attachment)}</span></div>` : ''}</div>`;
}
export function AnimatedCounter(from, to, { currency = false, suffix = '', label = '' } = {}) {
  return `<span class="fm-counter" data-counter-from="${from}" data-counter-to="${to}" data-currency="${currency}" data-suffix="${e(suffix)}" ${label ? `aria-label="${e(label)}"` : ''}>${formatNumber(from, currency)}${e(suffix)}</span>`;
}
export function AnimatedChart(label) {
  return `<div class="fm-chart"><span>${e(label)}</span><svg viewBox="0 0 220 45" preserveAspectRatio="none" aria-hidden="true"><path class="fm-chart-grid" d="M0 12H220M0 30H220M0 44H220"/><path class="fm-chart-area" d="M0 43 35 39 70 32 105 33 140 20 180 15 220 3V45H0Z"/><path class="fm-chart-line" pathLength="100" d="M0 43 35 39 70 32 105 33 140 20 180 15 220 3"/></svg></div>`;
}
export function ProgressIndicator(label, from = 0, to = 100, suffix = '%') {
  return `<div class="fm-progress-label"><span>${e(label)}</span><strong>${AnimatedCounter(from, to, { suffix })}</strong></div><div class="fm-progress"><span class="fm-progress-fill"></span></div>`;
}
export function DocumentScanner({ profile, label }) {
  return `<div class="fm-scanner ${profile ? 'fm-scanner--face' : ''}">${profile ? Portrait(profile) : `<img class="fm-document-image" src="${asset('documents/purchase-order.svg')}" width="56" height="70" alt="Illustrative purchase order for ABC Industries"/>`}<span class="fm-scan-bracket"></span><span class="fm-scan-line"></span><div><strong>${e(profile ? profiles[profile].name : label)}</strong><small>${profile ? 'Verifying employee identity' : 'Reading order details'}</small></div></div>`;
}
export function ApprovalCard(scene) {
  return `<div class="fm-panel">${ProfileCard(scene.profile, 'HR manager')}<div class="fm-approval-row"><span>${e(scene.label)}</span><span class="fm-approval-state"><span class="fm-pending">Pending</span><span class="fm-approved">${Icon('check')}Approved</span></span></div></div>`;
}
export function WorkflowNode(label, icon = 'document', state = '') {
  return `<span class="fm-workflow-node ${state}">${Icon(icon)}<span>${e(label)}</span></span>`;
}
export function DataConnector() {
  return createIcon('arrow', 'fm-data-connector').outerHTML.replace('</svg>', '<circle class="fm-data-packet" cx="5" cy="12" r="1.5"/></svg>');
}
export function SuccessState(outcome, note = '') {
  return `<div class="fm-success">${Icon('check')}<div><strong>${e(outcome)}</strong>${note ? `<small>${e(note)}</small>` : ''}</div></div>`;
}
const Fields = fields => `<dl class="fm-fields">${fields.map(([key, value]) => `<div><dt>${e(key)}</dt><dd>${e(value)}</dd></div>`).join('')}</dl>`;
const FooterNote = text => `<p class="fm-note">${e(text)}</p>`;
const Delivery = keys => `<div class="fm-delivery">${keys.map((key, index) => `${index ? DataConnector() : ''}${IntegrationLogo(key)}`).join('')}</div>`;

export function renderScene(scene) {
  switch (scene.type) {
    case 'order': return `<div class="fm-panel">${ProfileCard(scene.profile)}<div class="fm-fields--order">${Fields(scene.fields.filter(([key]) => key !== 'Order'))}</div><span class="fm-badge fm-badge--blue">${e(scene.note)}</span></div>`;
    case 'stock': return `<div class="fm-stock-stats"><div><small>Available</small><strong>350<span> / 500</span></strong></div><span class="fm-badge fm-badge--amber">150 short</span></div>${ProgressIndicator('Stock availability', 0, 70)}${FooterNote('Required: 500 units · Shortfall: 150 units')}`;
    case 'assignment': return `<div class="fm-document-label">${Icon('document')}<strong>${e(scene.label)}</strong></div>${ProfileCard(scene.profile, null, scene.badge)}${FooterNote(scene.note)}`;
    case 'production': return `${ProgressIndicator(scene.label)}${AnimatedChart('Production progress')}<div class="fm-finished-stock">${FooterNote('Finished stock')}<div class="fm-stock-total">${AnimatedCounter(scene.from, scene.to, { suffix: ' units' })}</div></div>`;
    case 'dispatch': return `<div class="fm-node-row">${WorkflowNode('Packed', 'box', 'fm-node-packed')}${DataConnector()}${WorkflowNode('Dispatched', 'check', 'fm-node-dispatched')}</div>${FooterNote(scene.note)}<span class="fm-badge fm-badge--blue">${e(scene.label)}</span>`;
    case 'success': return `${SuccessState(scene.outcome, scene.note)}${Delivery(scene.integrations)}<div class="fm-delivery-details">${scene.details.map(text => `<span>${Icon('check')}${e(text)}</span>`).join('')}</div>`;
    case 'notification': return NotificationCard(scene);
    case 'lead': return `${ProfileCard(scene.profile, scene.label, scene.badge)}<div class="fm-lead-stages"><span class="is-selected">New</span><span>Contacted</span><span>Qualified</span></div>`;
    case 'quotation': return `<div class="fm-document-label">${Icon('document')}<strong>${e(scene.label)}</strong><span class="fm-badge fm-badge--amber">Quotation</span></div><div class="fm-amount">${AnimatedCounter(0, scene.value, { currency: true })}</div>${FooterNote(scene.note)}`;
    case 'delivery': return `<div class="fm-document-label">${Icon('document')}<strong>${e(scene.label)}</strong></div>${FooterNote(scene.note)}${Delivery(scene.integrations)}<div class="fm-delivered">${Icon('check')}${e(scene.detail)}</div>`;
    case 'revenue': return `<div class="fm-revenue-row"><span class="fm-badge">${Icon('check')}${e(scene.outcome)}</span><small>${e(scene.label)}</small></div><div class="fm-amount">${AnimatedCounter(0, scene.value, { currency: true })}</div>${AnimatedChart('Closed-won revenue')}${FooterNote(scene.note)}`;
    case 'face': return DocumentScanner(scene);
    case 'verified': return `${ProfileCard(scene.profile, scene.note, scene.badge)}<div class="fm-check-in">${Icon('check')}<strong>${e(scene.label)}</strong><span>Check-in recorded</span></div>`;
    case 'tasks': return `<div class="fm-task-list">${scene.tasks.map(task => `<div><span class="fm-task-check">${Icon('check')}</span><span>${e(task)}</span></div>`).join('')}</div>${ProgressIndicator('Daily tasks')}`;
    case 'approval': return ApprovalCard(scene);
    case 'payroll': return `<span class="fm-badge fm-badge--amber">${e(scene.label)}</span><div class="fm-node-row">${WorkflowNode('Attendance', 'check')}${DataConnector()}${WorkflowNode('Payroll', 'document')}</div>${ProgressIndicator('Calculating payroll')}`;
    case 'salary': return `<div class="fm-document-label">${Icon('document')}<strong>${e(scene.label)}</strong></div>${Delivery(scene.integrations)}${SuccessState(scene.outcome, scene.note)}`;
    case 'document': return DocumentScanner(scene);
    case 'extraction': return `<div class="fm-extraction-label">${Icon('sync')}<strong>AI extracted fields</strong><span class="fm-badge">Validated</span></div>${Fields(scene.fields)}`;
    case 'structured': return `<div class="fm-document-label">${IntegrationLogo('erp')}<span class="fm-badge fm-badge--blue">Draft order</span></div>${Fields(scene.fields)}`;
    default: return '';
  }
}
