// Fictional access requests, temporary grants, audit events, roles and settings.
import { DEMO_TODAY } from '@/constants/demo'
import { addDaysIso } from '@/utils/date'

export const rolesSeed = [
  { id: 'role-physician', name: 'Physician', staffRole: 'Physician', clinical: 'Own patients', appointments: 'Full', billing: 'View only', staffData: 'No access' },
  { id: 'role-nurse', name: 'Nurse', staffRole: 'Nurse', clinical: 'Assigned ward', appointments: 'Full', billing: 'No access', staffData: 'No access' },
  { id: 'role-front-desk', name: 'Front desk', staffRole: 'Front desk', clinical: 'Demographics', appointments: 'Full', billing: 'Payments', staffData: 'No access' },
  { id: 'role-lab', name: 'Lab supervisor', staffRole: 'Lab supervisor', clinical: 'Results only', appointments: 'View only', billing: 'No access', staffData: 'No access' },
  { id: 'role-billing', name: 'Billing officer', staffRole: 'Billing officer', clinical: 'No access', appointments: 'View only', billing: 'Full', staffData: 'No access' },
  { id: 'role-hr', name: 'HR manager', staffRole: 'HR manager', clinical: 'No access', appointments: 'No access', billing: 'No access', staffData: 'Full' },
  { id: 'role-admin', name: 'Administrator', staffRole: 'Administrator', clinical: 'No access', appointments: 'Full', billing: 'Full', staffData: 'Full' },
]

export const settingsSeed = [
  {
    id: 'app',
    clinicName: 'Northfield Medical',
    accent: '11 127 69',
    twoStep: true,
    autoSignOut: true,
    breakGlass: true,
  },
]

export const accessGrantsSeed = [
  { id: 'grant-1', staffId: 's-weber', patientId: 'p-001', scope: 'Summary, read only', reason: 'Referral', expiresAt: '2026-12-12' },
]

const HISTORY = [
  ['s-okoye', 'p-008', 'chart', 'Emergency admission review'],
  ['s-nair', 'p-001', 'chart', 'Cardiology care team cover'],
  ['s-lind', 'p-009', 'chart', 'Second opinion on referral'],
  ['s-shah', 'p-020', 'chart', 'Family follow-up consult'],
  ['s-chen', 'p-012', 'chart', 'Ward round cover'],
]

export function buildAccessRequests() {
  const pending = [
    { id: 'req-1', requesterId: 's-mbeki', kind: 'chart', patientId: 'p-001', summary: '', reason: 'Joint endocrine and cardiology consult.', status: 'pending', createdAt: '2026-11-30T07:25' },
    { id: 'req-2', requesterId: 's-nair', kind: 'other', patientId: null, summary: 'Cover for Orthopaedics ward, 2 to 4 December.', reason: '', status: 'pending', createdAt: '2026-11-30T08:10' },
    { id: 'req-3', requesterId: 's-castillo', kind: 'other', patientId: null, summary: 'Export of November claims data for the insurer audit.', reason: '', status: 'pending', createdAt: '2026-11-30T08:40' },
    { id: 'req-4', requesterId: 's-okoye', kind: 'chart', patientId: 'p-016', summary: '', reason: 'Follow-up of an emergency attendance.', status: 'pending', createdAt: '2026-11-30T09:15' },
  ]
  const resolved = Array.from({ length: 19 }, (_, i) => {
    const [requesterId, patientId, kind, reason] = HISTORY[i % HISTORY.length]
    return {
      id: `req-h${i + 1}`,
      requesterId,
      kind,
      patientId,
      summary: '',
      reason,
      status: i % 6 === 5 ? 'declined' : 'approved',
      createdAt: `${addDaysIso(DEMO_TODAY, -(2 + i))}T10:00`,
    }
  })
  return [...pending, ...resolved]
}

export function buildAuditEvents(staff, patients) {
  const events = [
    { actorId: 's-ellis', type: 'viewed', text: 'Opened the cardiology visit note for Ana Petrova', patientId: 'p-001', at: '2026-11-30T09:02' },
    { actorId: 's-nair', type: 'edited', text: 'Recorded blood pressure and weight for Ana Petrova', patientId: 'p-001', at: '2026-11-30T08:55' },
    { actorId: 's-kapoor', type: 'edited', text: 'Checked in Ana Petrova for the 09:00 appointment', patientId: 'p-001', at: '2026-11-30T08:41' },
    { actorId: 's-mbeki', type: 'denied', text: 'Tried to open a chart outside their care team', patientId: 'p-001', at: '2026-11-27T14:05' },
    { actorId: 's-castillo', type: 'exported', text: 'Exported invoice INV-20418 as PDF', patientId: 'p-001', at: '2026-11-27T11:20' },
    { actorId: 's-grant', type: 'edited', text: 'Changed shift pattern for Grace Mutasa', patientId: null, at: '2026-11-26T16:48' },
  ]
  const actors = staff.filter((s) => s.status === 'active')
  for (let i = 0; i < 60; i += 1) {
    const actor = actors[(i * 7) % actors.length]
    const patient = patients[(i * 11) % patients.length]
    const type = i % 5 === 0 ? 'denied' : i % 11 === 0 ? 'exported' : i % 3 === 0 ? 'edited' : 'viewed'
    const text = {
      denied: `Tried to open ${patient.name}'s chart outside their care team`,
      exported: `Exported the visit list for ${patient.name}`,
      edited: `Updated the record for ${patient.name}`,
      viewed: `Opened the summary for ${patient.name}`,
    }[type]
    events.push({
      actorId: actor.id,
      type,
      text,
      patientId: patient.id,
      at: `${addDaysIso(DEMO_TODAY, -(1 + (i % 28)))}T${String(8 + (i % 9)).padStart(2, '0')}:${String((i * 13) % 60).padStart(2, '0')}`,
    })
  }
  return events
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((event, i) => ({ ...event, id: `audit-${i + 1}` }))
}
