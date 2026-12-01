// The Appwrite data model. ONE definition used by:
//   - scripts/setup-appwrite.mjs  (creates the tables, columns and indexes)
//   - appwriteRepository.js       (converts between app objects and Appwrite rows)
//
// Every app entity becomes a table whose id is the entity key (e.g. "patients").
// Row id = the entity's own id. Columns are optional (nullable) so partial updates work.
// Nested data (invoice items and payments, prescription items) is stored as JSON text.

const text = (key, size) => ({ key, type: 'string', size })
const json = (key, size = 20000) => ({ key, type: 'string', size, json: true })
const int = (key) => ({ key, type: 'integer' })
const intList = (key) => ({ key, type: 'integer', array: true })
const bool = (key) => ({ key, type: 'boolean' })

export const TABLES = {
  departments: {
    name: 'Departments',
    columns: [text('name', 64), text('headId', 36), text('site', 64), text('description', 300)],
    indexes: [],
  },
  staff: {
    name: 'Staff',
    columns: [
      text('name', 80), text('title', 80), text('role', 32), text('departmentId', 64),
      text('email', 128), text('phone', 32), intList('shiftDays'), text('shiftStart', 5),
      text('shiftEnd', 5), text('licenceExpiry', 10), text('status', 16), bool('onLeave'),
    ],
    indexes: [{ key: 'idx_department', columns: ['departmentId'] }],
  },
  patients: {
    name: 'Patients',
    columns: [
      text('mrn', 16), text('name', 80), text('gender', 1), text('dob', 10), text('phone', 32),
      text('email', 128), text('address', 200), text('bloodGroup', 4), text('doctorId', 36),
      text('departmentId', 64), text('insurer', 64), text('alert', 100), text('status', 16),
      text('registeredAt', 10),
    ],
    indexes: [{ key: 'idx_mrn', columns: ['mrn'] }, { key: 'idx_doctor', columns: ['doctorId'] }],
  },
  appointments: {
    name: 'Appointments',
    columns: [
      text('date', 10), text('patientId', 36), text('doctorId', 36), text('time', 5), int('duration'),
      text('reason', 160), text('status', 24), text('checkedInAt', 5), text('notes', 600),
    ],
    indexes: [
      { key: 'idx_date', columns: ['date'] },
      { key: 'idx_doctor', columns: ['doctorId'] },
      { key: 'idx_patient', columns: ['patientId'] },
    ],
  },
  invoices: {
    name: 'Invoices',
    columns: [
      text('patientId', 36), text('appointmentId', 36), text('issueDate', 10), text('dueDate', 10),
      json('items'), text('payerName', 64), text('payerType', 16), text('claimStatus', 16),
      text('claimNote', 300), json('payments'), bool('voided'),
    ],
    indexes: [{ key: 'idx_patient', columns: ['patientId'] }, { key: 'idx_issue', columns: ['issueDate'] }],
  },
  medicalRecords: {
    name: 'Medical records',
    columns: [text('patientId', 36), text('doctorId', 36), text('date', 10), text('diagnosis', 200), text('notes', 1200)],
    indexes: [{ key: 'idx_patient', columns: ['patientId'] }],
  },
  prescriptions: {
    name: 'Prescriptions',
    columns: [text('patientId', 36), text('doctorId', 36), text('date', 10), text('status', 16), json('items'), text('notes', 400)],
    indexes: [{ key: 'idx_patient', columns: ['patientId'] }],
  },
  accessRequests: {
    name: 'Access requests',
    columns: [
      text('requesterId', 36), text('kind', 16), text('patientId', 36), text('summary', 300),
      text('reason', 300), text('status', 16), text('createdAt', 16),
    ],
    indexes: [{ key: 'idx_status', columns: ['status'] }],
  },
  accessGrants: {
    name: 'Access grants',
    columns: [text('staffId', 36), text('patientId', 36), text('scope', 64), text('reason', 200), text('expiresAt', 10)],
    indexes: [{ key: 'idx_patient', columns: ['patientId'] }],
  },
  auditEvents: {
    name: 'Audit events',
    columns: [text('actorId', 36), text('type', 16), text('text', 400), text('patientId', 36), text('at', 16)],
    indexes: [{ key: 'idx_at', columns: ['at'] }, { key: 'idx_patient', columns: ['patientId'] }],
  },
  roles: {
    name: 'Roles',
    columns: [
      text('name', 64), text('staffRole', 32), text('clinical', 32), text('appointments', 32),
      text('billing', 32), text('staffData', 32), bool('custom'),
    ],
    indexes: [],
  },
  settings: {
    name: 'Settings',
    columns: [text('clinicName', 100), text('accent', 20), bool('twoStep'), bool('autoSignOut'), bool('breakGlass')],
    indexes: [],
  },
}

const columnMap = (table) => Object.fromEntries(TABLES[table].columns.map((c) => [c.key, c]))

/** App object -> data for createRow/updateRow. Works for partial objects (updates). */
export function toRowData(table, entity) {
  const columns = columnMap(table)
  const data = {}
  for (const [key, value] of Object.entries(entity)) {
    if (key === 'id' || value === undefined) continue
    const column = columns[key]
    if (!column) throw new Error(`"${key}" is not a column of the ${table} table.`)
    data[key] = column.json ? JSON.stringify(value) : value
  }
  return data
}

/** Appwrite row -> app object (system `$` fields are dropped, `$id` becomes `id`). */
export function fromRow(table, row) {
  const entity = { id: row.$id }
  for (const column of TABLES[table].columns) {
    const value = row[column.key]
    if (column.json) entity[column.key] = value ? JSON.parse(value) : []
    else if (column.array) entity[column.key] = value ?? []
    else if (column.type === 'boolean') entity[column.key] = Boolean(value)
    else entity[column.key] = value === undefined ? null : value
  }
  return entity
}

/** Problems that would make Appwrite reject this entity. Used by the setup script's dry run. */
export function validateEntity(table, entity) {
  const columns = columnMap(table)
  const problems = []
  for (const [key, value] of Object.entries(entity)) {
    if (key === 'id' || value === null || value === undefined) continue
    const column = columns[key]
    if (!column) {
      problems.push(`unknown column "${key}"`)
      continue
    }
    const sent = column.json ? JSON.stringify(value) : value
    if (column.type === 'string' && String(sent).length > column.size) problems.push(`"${key}" is ${String(sent).length} characters (limit ${column.size})`)
    if (column.type === 'integer' && !column.array && !Number.isInteger(value)) problems.push(`"${key}" must be an integer`)
  }
  if (typeof entity.id !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(entity.id)) problems.push(`invalid row id "${entity.id}"`)
  return problems
}
