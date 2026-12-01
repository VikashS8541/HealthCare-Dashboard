// Label + badge tone for every status shown in the UI.
// Tones: neutral | accent | success | info | warning | danger

export const APPOINTMENT_STATUS = {
  scheduled: { label: 'Scheduled', tone: 'neutral' },
  confirmed: { label: 'Confirmed', tone: 'accent' },
  checked_in: { label: 'Checked in', tone: 'success' },
  in_consultation: { label: 'In consult', tone: 'info' },
  completed: { label: 'Completed', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
  no_show: { label: 'No-show', tone: 'warning' },
}

/** Statuses that still occupy a clinician's calendar slot. */
export const ACTIVE_APPOINTMENT_STATUSES = ['scheduled', 'confirmed', 'checked_in', 'in_consultation']

export const INVOICE_STATUS = {
  paid: { label: 'Paid', tone: 'success' },
  pending: { label: 'Pending', tone: 'info' },
  partially_paid: { label: 'Partially paid', tone: 'warning' },
  overdue: { label: 'Overdue', tone: 'danger' },
  void: { label: 'Void', tone: 'neutral' },
}

export const CLAIM_STATUS = {
  draft: { label: 'Draft', tone: 'neutral' },
  submitted: { label: 'Submitted', tone: 'info' },
  approved: { label: 'Approved', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
}

export const AUDIT_TYPE = {
  viewed: { label: 'Viewed', tone: 'neutral' },
  edited: { label: 'Edited', tone: 'info' },
  denied: { label: 'Denied', tone: 'danger' },
  exported: { label: 'Exported', tone: 'warning' },
}

export const PAYMENT_METHODS = [
  { value: 'card', label: 'Card' },
  { value: 'cash', label: 'Cash' },
  { value: 'bank_transfer', label: 'Bank transfer' },
  { value: 'insurance', label: 'Insurance' },
]

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

export const STAFF_ROLES = [
  'Physician',
  'Nurse',
  'Lab supervisor',
  'Front desk',
  'Billing officer',
  'HR manager',
  'Administrator',
]

/** Roles whose staff can be booked for appointments. */
export const CLINICIAN_ROLES = ['Physician', 'Lab supervisor']
