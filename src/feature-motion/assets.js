const base = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) ? import.meta.env.BASE_URL : '/';
export const asset = path => (typeof window !== 'undefined' && window.__CX_MOTION_ASSETS__ && window.__CX_MOTION_ASSETS__[path]) || `${base}motion/${path}`;
export const profiles = {
  customer: { name: 'Rahul Mehta', role: 'Customer', image: asset('profiles/customer.jpg') },
  sales: { name: 'Priya Shah', role: 'Sales executive', image: asset('profiles/sales-executive.jpg') },
  supervisor: { name: 'Vikram Desai', role: 'Production supervisor', image: asset('profiles/production-supervisor.jpg') },
  employee: { name: 'Amit Patel', role: 'Operations', image: asset('profiles/employee.jpg') },
  hr: { name: 'Neha Joshi', role: 'HR manager', image: asset('profiles/hr-manager.jpg') },
};

// Capabilities confirmed by the user. Official artwork is stored locally;
// these are illustrative transaction demos, not live provider connections.
export const integrations = {
  email: { label: 'Gmail', image: asset('logos/gmail.svg') },
  messaging: { label: 'WhatsApp', image: asset('logos/whatsapp.svg'), wordmark: true },
  accounting: { label: 'Tally', image: asset('logos/tally.svg'), wordmark: true },
  erp: { label: 'CodnestX ERP', image: asset('logos/codnestx.svg') },
};
