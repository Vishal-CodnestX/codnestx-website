export const HRMSStory = {
  id: 'hrms', name: 'HRMS & Workforce', title: 'Employee lifecycle', duration: 14, trace: 'Amit Patel', anchorProfile: 'employee', tone: 'teal',
  summary: 'Illustrative employee Amit Patel checks in at 09:58 AM, completes daily tasks, receives leave approval from Neha Joshi, then moves explicitly to month-end payroll and salary-slip delivery.',
  scenes: [
    { start: 0, end: 2, title: 'Selfie attendance', type: 'face', profile: 'employee', note: 'Match selfie to employee profile' },
    { start: 2, end: 4, title: 'Attendance verified', type: 'verified', profile: 'employee', label: '09:58 AM', note: 'Check-in recorded', badge: 'Verified' },
    { start: 4, end: 6, title: 'Complete daily tasks', type: 'tasks', tasks: ['Review assigned orders', 'Update stock records', 'Submit daily report'] },
    { start: 6, end: 8, title: 'Route leave for approval', type: 'approval', profile: 'hr', label: 'Amit Patel · 1 day leave', note: 'Request routed to HR manager' },
    { start: 8, end: 10, title: 'Month-end payroll', type: 'payroll', label: 'Month-end · January 2026', note: 'Attendance records → Payroll', fields: [['Employee', 'Amit Patel'], ['Records', 'Attendance + approved leave']] },
    { start: 10, end: 14, title: 'Employee lifecycle managed digitally', type: 'salary', profile: 'employee', integrations: ['email', 'messaging'], label: 'Salary slip · January 2026', note: 'Amit Patel · Secure delivery', outcome: 'Salary slip delivered' },
  ],
};
