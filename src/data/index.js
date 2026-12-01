import { accessGrantsSeed, buildAccessRequests, buildAuditEvents, rolesSeed, settingsSeed } from './accessSeed'
import { buildMedicalRecords, buildPrescriptions } from './clinicalSeed'
import { buildPatients } from './patientsSeed'
import { buildAppointments, buildInvoices } from './scheduleSeed'
import { departmentsSeed, staffSeed } from './staffSeed'

let cached

/** Builds the whole fictional dataset once, on first use. */
export function getSeed() {
  if (!cached) {
    const patients = buildPatients(staffSeed)
    const appointments = buildAppointments(staffSeed, patients)
    cached = {
      departments: departmentsSeed,
      staff: staffSeed,
      patients,
      appointments,
      invoices: buildInvoices(appointments, patients, staffSeed),
      medicalRecords: buildMedicalRecords(patients),
      prescriptions: buildPrescriptions(patients),
      accessRequests: buildAccessRequests(),
      accessGrants: accessGrantsSeed,
      auditEvents: buildAuditEvents(staffSeed, patients),
      roles: rolesSeed,
      settings: settingsSeed,
    }
  }
  return cached
}
