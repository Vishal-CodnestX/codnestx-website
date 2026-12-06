export const AutomationStory = {
  id: 'automation', name: 'AI & Automation', title: 'Document to action', duration: 14, trace: 'PO-2026-0142', tone: 'blue',
  summary: 'Illustrative purchase order from ABC Industries for 500 units worth ₹1,85,000 is received by email, scanned, extracted, structured in ERP, assigned to Amit Patel, synchronized and notified.',
  scenes: [
    { start: 0, end: 2, title: 'Purchase order received', type: 'notification', integration: 'email', label: 'ABC Industries', text: 'Please process the attached purchase order.', attachment: 'Purchase_Order.pdf' },
    { start: 2, end: 4, title: 'Scan the purchase order', type: 'document', label: 'Purchase_Order.pdf', note: 'Document scan in progress' },
    { start: 4, end: 6, title: 'Extract order details', type: 'extraction', fields: [['Customer', 'ABC Industries'], ['Quantity', '500 units'], ['Order value', '₹1,85,000']] },
    { start: 6, end: 8, title: 'Structure the ERP order', type: 'structured', fields: [['Customer', 'ABC Industries'], ['Quantity', '500 units'], ['Value', '₹1,85,000']], label: 'PO-2026-0142' },
    { start: 8, end: 10, title: 'Create order and assign owner', type: 'assignment', profile: 'employee', label: 'ERP order · 500 units', note: 'ABC Industries · ₹1,85,000', badge: 'Assigned' },
    { start: 10, end: 14, title: 'Workflow executed successfully', type: 'success', outcome: 'Workflow completed', integrations: ['accounting', 'messaging'], details: ['Order synchronized', 'Automatic notification sent'], note: 'ABC Industries · 500 units' },
  ],
};
