// Generates fictional appointments and invoices deterministically (no Math.random),
// so every fresh browser starts with the same demo data.
import { DEMO_NOW_TIME, DEMO_TODAY } from '@/constants/demo'
import { addDaysIso, daysBetween, weekdayNumber } from '@/utils/date'
import { timesOverlap, toHhmm, toMinutes } from '@/utils/time'

const CLINICIANS = ['s-ellis', 's-shah', 's-mbeki', 's-lind', 's-weber', 's-okoye', 's-joshi']

const REASONS = {
  'd-cardiology': ['Cardiology review', 'ECG and blood pressure check', 'Echocardiogram', 'Palpitations follow-up'],
  'd-paediatrics': ['Ear infection follow-up', 'Childhood vaccination', 'Growth check', 'Fever assessment'],
  'd-endocrinology': ['Annual diabetes review', 'Thyroid follow-up', 'Insulin adjustment review'],
  'd-orthopaedics': ['Knee consultation', 'Pre-op assessment', 'Fracture follow-up', 'Physiotherapy review'],
  'd-dermatology': ['Skin check', 'Eczema review', 'Mole assessment'],
  'd-emergency': ['Minor injury review', 'Wound dressing', 'Urgent care follow-up'],
  'd-laboratory': ['Fasting blood panel', 'Routine blood test', 'Cholesterol panel'],
}

// Base price per department (USD).
const PRICE = {
  'd-cardiology': 182,
  'd-paediatrics': 64.5,
  'd-endocrinology': 215,
  'd-orthopaedics': 146,
  'd-dermatology': 95,
  'd-emergency': 240,
  'd-laboratory': 120,
}

const HISTORY_START = '2026-08-31'
const FUTURE_END = '2026-12-11'

// Deterministic pseudo-random integer from a few numbers.
const hash = (a, b = 0, c = 0) => {
  let h = Math.imul(a + 1, 73856093) ^ Math.imul(b + 7, 19349663) ^ Math.imul(c + 13, 83492791)
  h = Math.imul(h ^ (h >>> 15), 2246822519)
  return (h ^ (h >>> 13)) >>> 0
}

// The eight visits shown in the design, all on the demo "today".
const NAMED_VISITS = [
  { patient: 'p-001', doctor: 's-ellis', time: '09:00', reason: 'Cardiology review', status: 'in_consultation' },
  { patient: 'p-002', doctor: 's-shah', time: '09:30', reason: 'Ear infection follow-up', status: 'checked_in', checkedInAt: '10:22' },
  { patient: 'p-003', doctor: 's-lind', time: '09:45', reason: 'Pre-op assessment', status: 'checked_in', checkedInAt: '10:15' },
  { patient: 'p-004', doctor: 's-lind', time: '10:15', reason: 'Knee consultation', status: 'checked_in', checkedInAt: '10:20' },
  { patient: 'p-005', doctor: 's-mbeki', time: '10:30', reason: 'Annual diabetes review', status: 'confirmed' },
  { patient: 'p-006', doctor: 's-joshi', time: '11:00', reason: 'Fasting blood panel', status: 'confirmed' },
  { patient: 'p-007', doctor: 's-weber', time: '11:45', reason: 'Skin check', status: 'confirmed' },
  { patient: 'p-008', doctor: 's-ellis', time: '12:15', reason: 'Echocardiogram', status: 'scheduled' },
]

function pastStatus(h) {
  if (h % 20 === 0) return 'cancelled'
  if (h % 25 === 0) return 'no_show'
  return 'completed'
}

export function buildAppointments(staff, patients) {
  const staffById = new Map(staff.map((s) => [s.id, s]))
  const appointments = []
  const booked = new Map() // `${date}|${doctorId}` -> [{ time, duration }]

  const place = (appt) => {
    const key = `${appt.date}|${appt.doctorId}`
    if (!booked.has(key)) booked.set(key, [])
    booked.get(key).push(appt)
    appointments.push(appt)
  }
  const isFree = (date, doctorId, time, duration) =>
    !(booked.get(`${date}|${doctorId}`) ?? []).some((b) => timesOverlap(b.time, b.duration, time, duration))

  NAMED_VISITS.forEach((v) => {
    place({
      date: DEMO_TODAY,
      patientId: v.patient,
      doctorId: v.doctor,
      time: v.time,
      duration: 30,
      reason: v.reason,
      status: v.status,
      checkedInAt: v.checkedInAt ?? null,
      notes: '',
    })
  })

  let day = 0
  for (let date = HISTORY_START; date <= FUTURE_END; date = addDaysIso(date, 1), day += 1) {
    const weekday = weekdayNumber(date)
    if (weekday === 0 || weekday === 6) continue
    const threshold = 3 // out of 10: same density every day, so month-on-month totals compare fairly

    CLINICIANS.forEach((doctorId, c) => {
      const doctor = staffById.get(doctorId)
      if (!doctor.shiftDays.includes(weekday)) return
      for (let slot = 0; slot < 16; slot += 1) {
        const time = toHhmm(toMinutes('09:00') + slot * 30)
        const h = hash(day, c, slot)
        if (h % 10 >= threshold || !isFree(date, doctorId, time, 30)) continue

        const patient = patients[h % patients.length]
        const reasons = REASONS[doctor.departmentId]
        let status
        if (date < DEMO_TODAY) status = pastStatus(h)
        else if (date === DEMO_TODAY) status = time < DEMO_NOW_TIME ? 'completed' : h % 3 === 0 ? 'scheduled' : 'confirmed'
        else status = h % 4 === 0 ? 'scheduled' : 'confirmed'

        place({
          date,
          patientId: patient.id,
          doctorId,
          time,
          duration: 30,
          reason: reasons[h % reasons.length],
          status,
          checkedInAt: null,
          notes: '',
        })
      }
    })
  }

  return appointments
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .map((appt, i) => ({ ...appt, id: `a-${String(i + 1).padStart(4, '0')}` }))
}

// The invoices printed in the design, keyed by the visit they belong to.
const NAMED_INVOICES = [
  { id: 'INV-20418', patient: 'p-001', desc: 'Cardiology review', payer: 'Bluefield Insurance', due: '2026-12-12', total: 182, claim: 'approved', paid: [['2026-11-29', 182, 'insurance']] },
  { id: 'INV-20419', patient: 'p-004', desc: 'Orthopaedic consult', payer: 'Harbor Mutual', due: '2026-12-14', total: 64.5, claim: 'submitted', paid: [] },
  { id: 'INV-20420', patient: 'p-002', desc: 'Paediatric follow-up', payer: 'Public scheme', due: '2026-12-14', total: 0, claim: null, paid: [] },
  { id: 'INV-20421', patient: 'p-005', desc: 'Diabetes annual review', payer: 'Bluefield Insurance', due: '2026-12-15', total: 215, claim: 'draft', paid: [] },
  { id: 'INV-20407', patient: 'p-008', desc: 'Echocardiogram', payer: 'Harbor Mutual', due: '2026-11-29', total: 480, claim: 'rejected', claimNote: 'Missing referral code. Resubmit before 7 Dec.', paid: [] },
  { id: 'INV-20402', patient: 'p-006', desc: 'Blood panel', payer: 'Self-pay', due: '2026-11-08', total: 310, claim: null, paid: [] },
  { id: 'INV-20398', patient: 'p-003', desc: 'Pre-op assessment', payer: 'Bluefield Insurance', due: '2026-12-05', total: 146, claim: 'approved', paid: [['2026-11-30', 146, 'insurance']] },
  { id: 'INV-20391', patient: 'p-007', desc: 'Dermatology', payer: 'Self-pay', due: '2026-12-02', total: 95, claim: null, paid: [] },
]

const payerType = (payer) => (payer === 'Self-pay' ? 'self_pay' : payer === 'Public scheme' ? 'public' : 'insurance')

export function buildInvoices(appointments, patients, staff) {
  const patientById = new Map(patients.map((p) => [p.id, p]))
  const departmentOf = new Map(staff.map((s) => [s.id, s.departmentId]))
  let payment = 0

  const generated = []
  let skippedOrtho = 0
  appointments
    .filter((a) => a.status === 'completed')
    .forEach((appt, i) => {
      const dept = departmentOf.get(appt.doctorId)
      // Three recent orthopaedic visits are deliberately left uncharged ("Needs attention" panel).
      if (dept === 'd-orthopaedics' && appt.date >= '2026-11-27' && appt.date <= '2026-11-28' && skippedOrtho < 3) {
        skippedOrtho += 1
        return
      }
      const patient = patientById.get(appt.patientId)
      const price = PRICE[dept] * (patient.insurer === 'Public scheme' ? 0 : 1)
      const h = hash(i, 5, 9)
      const age = daysBetween(DEMO_TODAY, appt.date)
      const type = payerType(patient.insurer)
      const invoice = {
        id: `INV-${String(10000 + generated.length)}`,
        patientId: appt.patientId,
        appointmentId: appt.id,
        issueDate: appt.date,
        dueDate: addDaysIso(appt.date, 14),
        items: [{ id: 'li-1', description: appt.reason, quantity: 1, unitPrice: price }],
        payerName: patient.insurer,
        payerType: type,
        claimStatus: null,
        claimNote: '',
        payments: [],
        voided: false,
      }
      if (type === 'insurance') {
        invoice.claimStatus = age > 20 ? (h % 12 === 0 ? 'rejected' : 'approved') : age > 7 ? 'submitted' : 'draft'
        if (invoice.claimStatus === 'approved' && age > 12) {
          invoice.payments.push({ id: `pay-${(payment += 1)}`, date: addDaysIso(appt.date, 10), amount: price, method: 'insurance' })
        }
      } else if (type === 'self_pay') {
        const method = ['card', 'cash', 'bank_transfer'][h % 3]
        if (h % 7 === 0 && age > 3) invoice.payments.push({ id: `pay-${(payment += 1)}`, date: appt.date, amount: Math.round(price / 2), method })
        else if (h % 5 !== 0) invoice.payments.push({ id: `pay-${(payment += 1)}`, date: appt.date, amount: price, method })
      }
      generated.push(invoice)
    })

  const named = NAMED_INVOICES.map((n) => ({
    id: n.id,
    patientId: n.patient,
    appointmentId: null,
    issueDate: addDaysIso(n.due, -14),
    dueDate: n.due,
    items: [{ id: 'li-1', description: n.desc, quantity: 1, unitPrice: n.total }],
    payerName: n.payer,
    payerType: payerType(n.payer),
    claimStatus: n.claim,
    claimNote: n.claimNote ?? '',
    payments: n.paid.map(([date, amount, method], i) => ({ id: `pay-n${i}-${n.id}`, date, amount, method })),
    voided: false,
  }))

  return [...generated, ...named].sort((a, b) => b.issueDate.localeCompare(a.issueDate) || b.id.localeCompare(a.id))
}
