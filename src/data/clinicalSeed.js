// Fictional medical records and prescriptions. Not medical advice; not real patients.
import { addDaysIso } from '@/utils/date'
import { DEMO_TODAY } from '@/constants/demo'

const DIAGNOSES = {
  'd-cardiology': ['Essential hypertension, well controlled', 'Stable angina, medication review', 'Palpitations, benign on ECG'],
  'd-paediatrics': ['Acute otitis media, resolving', 'Seasonal allergic rhinitis', 'Routine growth and development check'],
  'd-endocrinology': ['Type 2 diabetes, HbA1c improving', 'Hypothyroidism, stable on treatment'],
  'd-orthopaedics': ['Meniscal strain, conservative management', 'Healed wrist fracture, physiotherapy ongoing'],
  'd-dermatology': ['Atopic eczema, mild flare', 'Benign naevus, no change'],
  'd-emergency': ['Minor laceration, sutured', 'Ankle sprain, grade 1'],
}

const NOTES = [
  'Patient reports improvement. Continue current plan and review at next visit.',
  'Vitals within expected range. Advice on diet and activity given.',
  'Discussed treatment options. Patient understands and agrees with plan.',
]

const MEDICATIONS = [
  ['Atorvastatin', '20 mg', 'One tablet each evening'],
  ['Metformin', '500 mg', 'One tablet twice daily with meals'],
  ['Lisinopril', '10 mg', 'One tablet each morning'],
  ['Paracetamol', '500 mg', 'One to two tablets every 6 hours if needed, maximum 8 per day'],
  ['Cetirizine', '10 mg', 'One tablet daily during symptoms'],
  ['Ibuprofen', '400 mg', 'One tablet three times daily with food, up to 5 days'],
]

export function buildMedicalRecords(patients) {
  const records = []
  patients.forEach((patient, i) => {
    const count = 1 + (i % 3)
    const diagnoses = DIAGNOSES[patient.departmentId] ?? DIAGNOSES['d-emergency']
    for (let n = 0; n < count; n += 1) {
      records.push({
        id: `mr-${records.length + 1}`,
        patientId: patient.id,
        doctorId: patient.doctorId,
        date: addDaysIso(DEMO_TODAY, -(14 + n * 45 + (i % 9))),
        diagnosis: diagnoses[(i + n) % diagnoses.length],
        notes: NOTES[(i + n) % NOTES.length],
      })
    }
  })
  return records
}

export function buildPrescriptions(patients) {
  const prescriptions = []
  patients.forEach((patient, i) => {
    if (i % 3 === 2) return
    const [medication, dosage, instructions] = MEDICATIONS[i % MEDICATIONS.length]
    prescriptions.push({
      id: `rx-${prescriptions.length + 1}`,
      patientId: patient.id,
      doctorId: patient.doctorId,
      date: addDaysIso(DEMO_TODAY, -(10 + (i % 20))),
      status: i % 4 === 0 ? 'completed' : 'active',
      items: [{ id: 'rx-item-1', medication, dosage, instructions }],
      notes: 'Demo prescription with fictional details.',
    })
  })
  return prescriptions
}
