// Fictional patients. No real people; names, numbers and addresses are invented.
import { BLOOD_GROUPS } from '@/constants/status'

// [name, gender, age, doctorId, mrn?, dob?]
const PEOPLE = [
  ['Ana Petrova', 'F', 52, 's-ellis', '004218', '1974-03-14'],
  ['Marcus Oyelaran', 'M', 7, 's-shah', '007731'],
  ['Lucy Brandt', 'F', 34, 's-lind', '005902'],
  ['Hannah Novak', 'F', 41, 's-lind', '006114'],
  ['Tomas Ferreira', 'M', 63, 's-mbeki', '002877'],
  ['Daniel Reyes', 'M', 29, 's-mbeki', '008350'],
  ['Sofia Kowalczyk', 'F', 38, 's-weber', '006489'],
  ['Peter Adeyemi', 'M', 71, 's-ellis', '001953'],
  ['Mia Johansson', 'F', 26, 's-weber'],
  ['Omar Haddad', 'M', 45, 's-okoye'],
  ['Chloe Dubois', 'F', 9, 's-nowak'],
  ['Ravi Menon', 'M', 58, 's-ellis'],
  ['Elena Rossi', 'F', 67, 's-mbeki'],
  ['Noah Fitzgerald', 'M', 12, 's-shah'],
  ['Amina Yusuf', 'F', 33, 's-lind'],
  ['Lukas Meyer', 'M', 49, 's-okoye'],
  ['Isabel Costa', 'F', 74, 's-ellis'],
  ['Kenji Watanabe', 'M', 36, 's-weber'],
  ['Fatima Al-Sayed', 'F', 28, 's-rahman'],
  ['Oliver Grant', 'M', 5, 's-nowak'],
  ['Sara Lindholm', 'F', 55, 's-mbeki'],
  ['Mateo Garcia', 'M', 40, 's-lind'],
  ['Nina Volkova', 'F', 62, 's-ellis'],
  ['Joseph Mensah', 'M', 31, 's-okoye'],
  ['Priyanka Das', 'F', 47, 's-weber'],
  ['Henrik Berg', 'M', 69, 's-ellis'],
  ['Leila Karimi', 'F', 22, 's-rahman'],
  ['Thomas Walsh', 'M', 53, 's-lind'],
  ['Yuki Tanaka', 'F', 8, 's-shah'],
  ['Carlos Mendes', 'M', 44, 's-mbeki'],
  ['Grace Obi', 'F', 37, 's-okoye'],
  ['Adam Kovacs', 'M', 60, 's-ellis'],
  ['Zainab Khan', 'F', 30, 's-weber'],
  ['Pavel Novotny', 'M', 66, 's-lind'],
  ['Emily Clarke', 'F', 14, 's-nowak'],
  ['Diego Alvarez', 'M', 51, 's-mbeki'],
  ['Ingrid Solberg', 'F', 43, 's-ellis'],
  ['Samuel Adler', 'M', 27, 's-rahman'],
  ['Hye-jin Seo', 'F', 35, 's-weber'],
  ['Bruno Silva', 'M', 57, 's-lind'],
]

const STREETS = ['Maple Street', 'Harbor Road', 'Linden Avenue', 'Cedar Court', 'Willow Lane', 'Station Road', 'Orchard Way', 'Park Terrace']
const INSURERS = ['Bluefield Insurance', 'Harbor Mutual', 'Public scheme', 'Self-pay']
const ALERTS = { 'Ana Petrova': 'Penicillin allergy', 'Peter Adeyemi': 'Anticoagulant therapy', 'Marcus Oyelaran': 'Latex allergy' }

export function buildPatients(staff) {
  const departmentOf = (doctorId) => staff.find((s) => s.id === doctorId).departmentId

  return PEOPLE.map(([name, gender, age, doctorId, mrn, dob], i) => {
    const month = String((i % 11) + 1).padStart(2, '0')
    const day = String(((i * 3) % 27) + 1).padStart(2, '0')
    const slug = name.toLowerCase().replace(/[^a-z]+/g, '.')
    return {
      id: `p-${String(i + 1).padStart(3, '0')}`,
      mrn: mrn ?? String(1000 + i * 137).padStart(6, '0'),
      name,
      gender,
      dob: dob ?? `${2026 - age}-${month}-${day}`,
      phone: `+1 555 01${String(10 + i).slice(-2)} ${String(2000 + i * 53).slice(-4)}`,
      email: `${slug}@example.com`,
      address: `${12 + i * 3} ${STREETS[i % STREETS.length]}, Northfield`,
      bloodGroup: BLOOD_GROUPS[i % BLOOD_GROUPS.length],
      doctorId,
      departmentId: departmentOf(doctorId),
      insurer: INSURERS[i % INSURERS.length],
      alert: ALERTS[name] ?? '',
      status: 'active',
      // Spread registrations over the last 12 months so registration charts have data.
      registeredAt: `${i < 8 ? '2025' : '2026'}-${String(((i * 5) % 11) + 1).padStart(2, '0')}-${String(((i * 7) % 26) + 1).padStart(2, '0')}`,
    }
  })
}
