export const ERPStory = {
  id: 'erp', name: 'Custom ERP', title: 'Order to dispatch', duration: 14, trace: 'SO-2026-0142', tone: 'blue',
  summary: 'Illustrative order for 500 units: 350 available, 150 produced, 500 packed and dispatched, invoice synchronized and customer notified.',
  scenes: [
    { start: 0, end: 2, title: 'Sales order received', type: 'order', profile: 'customer', label: 'Sales order', fields: [['Order', 'SO-2026-0142'], ['Quantity', '500 units']], note: 'Customer order received' },
    { start: 2, end: 4, title: 'Check available stock', type: 'stock', available: 350, required: 500, shortfall: 150 },
    { start: 4, end: 6, title: 'Create production job', type: 'assignment', profile: 'supervisor', label: 'JOB-0142 · 150 units', note: 'Produce the 150-unit shortfall', badge: 'Assigned' },
    { start: 6, end: 9, title: 'Produce the shortfall', type: 'production', from: 350, to: 500, quantity: 150, label: 'Production · 150 units' },
    { start: 9, end: 11, title: 'Pack and dispatch', type: 'dispatch', quantity: 500, label: 'SO-2026-0142', note: '500 units ready for dispatch' },
    { start: 11, end: 14, title: 'Order successfully dispatched', type: 'success', outcome: 'Order dispatched', integrations: ['accounting', 'messaging'], details: ['Invoice synchronized', 'Dispatch notification sent'], note: '500 units · SO-2026-0142' },
  ],
};
