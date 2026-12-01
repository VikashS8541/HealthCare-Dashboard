// Fictional staff and departments. Names and details are invented.

export const departmentsSeed = [
  { id: 'd-cardiology', name: 'Cardiology', headId: 's-ellis', site: 'Main Street', description: 'Heart and vascular care, echocardiography and cardiac review clinics.' },
  { id: 'd-emergency', name: 'Emergency', headId: 's-okoye', site: 'Main Street', description: 'Urgent and emergency care, open around the clock.' },
  { id: 'd-paediatrics', name: 'Paediatrics', headId: 's-shah', site: 'Northfield Annex', description: 'Care for infants, children and adolescents.' },
  { id: 'd-orthopaedics', name: 'Orthopaedics', headId: 's-lind', site: 'Northfield Annex', description: 'Bone, joint and muscle conditions, pre- and post-operative care.' },
  { id: 'd-laboratory', name: 'Laboratory', headId: 's-joshi', site: 'Main Street', description: 'Blood panels, phlebotomy and diagnostic testing.' },
  { id: 'd-administration', name: 'Administration', headId: 's-kapoor', site: 'Main Street', description: 'Front desk, billing, HR and practice management.' },
  { id: 'd-dermatology', name: 'Dermatology', headId: 's-weber', site: 'Northfield Annex', description: 'Skin checks and dermatological treatment.' },
  { id: 'd-endocrinology', name: 'Endocrinology', headId: 's-mbeki', site: 'Main Street', description: 'Diabetes and hormone-related conditions.' },
]

const WEEK = [1, 2, 3, 4, 5]
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6]

// shiftDays: 0 = Sunday ... 6 = Saturday. licenceExpiry: null when no licence is required.
let counter = 0
const person = (id, name, title, role, departmentId, shiftDays, shiftStart, shiftEnd, licenceExpiry, extra = {}) => ({
  id,
  name,
  title,
  role,
  departmentId,
  shiftDays,
  shiftStart,
  shiftEnd,
  licenceExpiry,
  email: `${name.toLowerCase().replace(/^dr\.\s+/, '').replace(/[^a-z]+/g, '.')}@carevia.example`,
  phone: `+1 555 0${300 + ++counter}`,
  status: 'active',
  onLeave: false,
  ...extra,
})

export const staffSeed = [
  person('s-ellis', 'Dr. Helen Ellis', 'Consultant cardiologist', 'Physician', 'd-cardiology', [1, 2, 3, 4], '08:00', '16:00', '2028-08-31'),
  person('s-shah', 'Dr. Kiran Shah', 'Consultant paediatrician', 'Physician', 'd-paediatrics', [2, 3, 4, 5], '08:30', '17:00', '2028-03-31'),
  person('s-mbeki', 'Dr. Amara Mbeki', 'Endocrinologist', 'Physician', 'd-endocrinology', [1, 3, 5], '09:00', '17:00', '2026-12-21'),
  person('s-lind', 'Dr. Erik Lindqvist', 'Orthopaedic surgeon', 'Physician', 'd-orthopaedics', WEEK, '08:00', '16:00', '2028-06-30'),
  person('s-weber', 'Dr. Jonas Weber', 'Dermatologist', 'Physician', 'd-dermatology', WEEK, '09:00', '17:00', '2027-09-30'),
  person('s-okoye', 'Dr. Samuel Okoye', 'Emergency physician', 'Physician', 'd-emergency', WEEK, '08:00', '16:00', '2027-05-31'),
  person('s-rahman', 'Dr. Aisha Rahman', 'Emergency physician', 'Physician', 'd-emergency', EVERY_DAY, '20:00', '08:00', '2028-01-31'),
  person('s-nowak', 'Dr. Tomasz Nowak', 'Paediatrician', 'Physician', 'd-paediatrics', [1, 2, 3], '08:30', '16:30', '2027-07-31'),
  person('s-mutasa', 'Grace Mutasa', 'Charge nurse', 'Nurse', 'd-emergency', EVERY_DAY, '20:00', '08:00', '2027-11-30'),
  person('s-osei', 'Daniel Osei', 'Emergency nurse', 'Nurse', 'd-emergency', EVERY_DAY, '08:00', '20:00', '2027-06-30'),
  person('s-nair', 'Priya Nair', 'Registered nurse', 'Nurse', 'd-cardiology', WEEK, '08:00', '16:00', '2027-04-30'),
  person('s-chen', 'Mei Chen', 'Cardiac nurse', 'Nurse', 'd-cardiology', WEEK, '08:00', '16:00', '2027-10-31'),
  person('s-fischer', 'Lena Fischer', 'Paediatric nurse', 'Nurse', 'd-paediatrics', WEEK, '08:30', '16:30', '2027-08-31'),
  person('s-hassan', 'Tariq Hassan', 'Orthopaedic nurse', 'Nurse', 'd-orthopaedics', WEEK, '08:00', '16:00', '2027-03-31'),
  person('s-joshi', 'Meera Joshi', 'Laboratory manager', 'Lab supervisor', 'd-laboratory', WEEK, '07:30', '15:30', '2027-02-28'),
  person('s-sule', 'Ibrahim Sule', 'Laboratory technician', 'Lab supervisor', 'd-laboratory', WEEK, '07:30', '15:30', '2027-09-30', { onLeave: true }),
  person('s-park', 'Hana Park', 'Phlebotomist', 'Lab supervisor', 'd-laboratory', WEEK, '07:30', '15:30', '2028-02-29'),
  person('s-kapoor', 'Rhea Kapoor', 'Front desk lead', 'Front desk', 'd-administration', WEEK, '08:00', '16:00', null),
  person('s-martin', 'Zoe Martin', 'Receptionist', 'Front desk', 'd-administration', WEEK, '08:00', '16:00', null),
  person('s-castillo', 'Owen Castillo', 'Billing officer', 'Billing officer', 'd-administration', WEEK, '09:00', '17:00', null),
  person('s-grant', 'Nadia Grant', 'HR manager', 'HR manager', 'd-administration', WEEK, '09:00', '17:00', null),
  person('s-qureshi', 'Samir Qureshi', 'Practice administrator', 'Administrator', 'd-administration', WEEK, '08:00', '17:00', null),
]
