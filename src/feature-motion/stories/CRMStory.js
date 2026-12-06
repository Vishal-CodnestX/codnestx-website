export const CRMStory = {
  id: 'crm', name: 'CRM & Sales', title: 'Enquiry to revenue', duration: 14, trace: 'Rahul Mehta', anchorProfile: 'customer', tone: 'amber',
  summary: 'Illustrative enquiry from Rahul Mehta, assigned to Priya Shah, quoted at ₹2,45,000, delivered by email and messaging, then won at the same value.',
  scenes: [
    { start: 0, end: 2, title: 'New product enquiry', type: 'notification', integration: 'messaging', label: 'Incoming enquiry', text: 'Hi, we are interested in your products. Please share a quotation.' },
    { start: 2, end: 4, title: 'Create the CRM lead', type: 'lead', profile: 'customer', label: 'Product enquiry', note: 'CRM lead · New', badge: 'Captured' },
    { start: 4, end: 6, title: 'Assign a sales owner', type: 'assignment', profile: 'sales', label: 'Follow-up · Today, 11:30 AM', note: 'Rahul Mehta · Product enquiry', badge: 'Assigned' },
    { start: 6, end: 8, title: 'Generate the quotation', type: 'quotation', value: 245000, label: 'QT-2026-0142', note: 'Prepared for Rahul Mehta' },
    { start: 8, end: 10, title: 'Deliver the quotation', type: 'delivery', integrations: ['email', 'messaging'], label: 'QT-2026-0142', note: '₹2,45,000 · Rahul Mehta', detail: 'Quotation delivered' },
    { start: 10, end: 14, title: 'Deal successfully converted', type: 'revenue', value: 245000, label: 'Revenue won', note: 'Rahul Mehta · QT-2026-0142', outcome: 'Deal won' },
  ],
};
