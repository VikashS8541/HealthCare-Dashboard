// End-to-end style tests: the whole app is rendered with its real routes,
// providers and the local demo repositories (reset before each test).
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '@/App'
import { DEMO_TODAY } from '@/constants/demo'
import { getSeed } from '@/data'
import { findConflict, openSlots } from '@/features/appointments/utils/scheduling'
import { queryClient } from '@/services/queryClient'
import { repositories } from '@/services/repositories'
import { resetDemoData } from '@/services/repositories/mockRepository'

function renderApp(path, userId) {
  window.history.pushState({}, '', path)
  if (userId) window.sessionStorage.setItem('carevia.session', userId)
  return render(<App />)
}

const navLink = (name) => within(screen.getByRole('navigation', { name: 'Main' })).queryByRole('link', { name })

beforeEach(() => {
  resetDemoData()
  queryClient.clear()
  window.sessionStorage.clear()
  window.localStorage.clear()
})

describe('authentication and navigation', () => {
  it('redirects signed-out visitors to the demo login', async () => {
    renderApp('/')
    expect(await screen.findByRole('heading', { name: 'Sign in to Carevia' })).toBeInTheDocument()
    expect(screen.getByRole('note')).toHaveTextContent(/no real security/i)
  })

  it('signs in through the demo two-step code and shows the dashboard', async () => {
    const user = userEvent.setup()
    renderApp('/')
    await user.click(await screen.findByRole('button', { name: /Rhea Kapoor/ }))
    await user.type(screen.getByLabelText('6-digit code'), 'abc')
    await user.click(screen.getByRole('button', { name: 'Verify and sign in' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Enter any 6 digits')

    await user.clear(screen.getByLabelText('6-digit code'))
    await user.type(screen.getByLabelText('6-digit code'), '123456')
    await user.click(screen.getByRole('button', { name: 'Verify and sign in' }))
    expect(await screen.findByRole('heading', { name: 'Overview' })).toBeInTheDocument()
  })

  it('navigates between sections from the sidebar', async () => {
    const user = userEvent.setup()
    renderApp('/', 'u-qureshi')
    await screen.findByRole('heading', { name: 'Overview' })
    await user.click(navLink('Appointments'))
    expect(await screen.findByRole('heading', { name: 'Appointments' })).toBeInTheDocument()
    await user.click(navLink('Staff and departments'))
    expect(await screen.findByRole('heading', { name: 'Staff and departments' })).toBeInTheDocument()
  })

  it('shows the receptionist only the sections their role allows', async () => {
    renderApp('/', 'u-kapoor')
    await screen.findByRole('heading', { name: 'Overview' })
    expect(navLink('Patients')).toBeInTheDocument()
    expect(navLink('Appointments')).toBeInTheDocument()
    expect(navLink('Billing')).not.toBeInTheDocument()
    expect(navLink('Access and audit')).not.toBeInTheDocument()
  })

  it('shows the no-access page when a role opens a forbidden route', async () => {
    renderApp('/billing', 'u-kapoor')
    expect(await screen.findByRole('heading', { name: 'You do not have access to this page' })).toBeInTheDocument()
  })

  it('shows billing staff billing but not patients', async () => {
    renderApp('/billing', 'u-castillo')
    expect(await screen.findByRole('heading', { name: 'Billing' })).toBeInTheDocument()
    expect(navLink('Billing')).toBeInTheDocument()
    expect(navLink('Patients')).not.toBeInTheDocument()
  })
})

describe('switching users on one browser', () => {
  it("sends the next user to the dashboard, not to the previous user's page", async () => {
    const user = userEvent.setup()
    renderApp('/doctors/s-ellis', 'u-ellis')
    await screen.findByRole('heading', { name: 'Doctor profile' })

    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    await user.click(await screen.findByRole('button', { name: /Owen Castillo/ }))
    await user.type(screen.getByLabelText('6-digit code'), '123456')
    await user.click(screen.getByRole('button', { name: 'Verify and sign in' }))

    // Billing staff may not open /doctors, so they must land on the dashboard.
    expect(await screen.findByRole('heading', { name: 'Overview' })).toBeInTheDocument()
    expect(screen.queryByText('You do not have access to this page')).not.toBeInTheDocument()
  })

  it('still returns a visitor to the page they were trying to open before signing in', async () => {
    const user = userEvent.setup()
    renderApp('/billing')
    await user.click(await screen.findByRole('button', { name: /Owen Castillo/ }))
    await user.type(screen.getByLabelText('6-digit code'), '123456')
    await user.click(screen.getByRole('button', { name: 'Verify and sign in' }))
    expect(await screen.findByRole('heading', { name: 'Billing' })).toBeInTheDocument()
  })
})

describe('dashboard', () => {
  it('computes "Patients today" from the appointment data', async () => {
    renderApp('/', 'u-qureshi')
    await screen.findByRole('heading', { name: 'Overview' })
    const expected = getSeed().appointments.filter((a) => a.date === DEMO_TODAY && !['cancelled', 'no_show'].includes(a.status)).length
    const tile = (await screen.findByText('Patients today')).parentElement
    expect(within(tile).getByText(String(expected))).toBeInTheDocument()
  })
})

describe('patients', () => {
  it('searches and paginates the patient list', async () => {
    const user = userEvent.setup()
    renderApp('/patients', 'u-qureshi')
    await screen.findByRole('heading', { name: 'Patients' })
    expect(await screen.findByText(/Showing 1-8 of/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Next page' }))
    expect(screen.getByText(/Page 2 of/)).toBeInTheDocument()

    await user.type(screen.getByRole('searchbox', { name: 'Search patients' }), 'Petrova')
    expect(await screen.findByText('Ana Petrova')).toBeInTheDocument()
    expect(screen.getByText(/Showing 1-1 of 1/)).toBeInTheDocument() // search resets to page 1
    expect(screen.queryByText('Marcus Oyelaran')).not.toBeInTheDocument()
  })

  it('validates the registration form, then registers a patient', async () => {
    const user = userEvent.setup()
    renderApp('/patients?new=1', 'u-kapoor')
    const dialog = await screen.findByRole('dialog', { name: 'Register patient' })

    await user.click(within(dialog).getByRole('button', { name: 'Register patient' }))
    expect(await within(dialog).findByText('Enter the full name')).toBeInTheDocument()
    expect(within(dialog).getByText('Assign a primary clinician')).toBeInTheDocument()

    await user.type(within(dialog).getByLabelText(/Full name/), 'Test Patient')
    await user.selectOptions(within(dialog).getByLabelText(/Gender/), 'F')
    fireEvent.change(within(dialog).getByLabelText(/Date of birth/), { target: { value: '1990-05-04' } })
    await user.type(within(dialog).getByLabelText(/Phone/), '+1 555 0123')
    await user.type(within(dialog).getByLabelText(/Address/), '12 Demo Street, Northfield')
    await user.selectOptions(within(dialog).getByLabelText(/Blood group/), 'O+')
    await user.selectOptions(within(dialog).getByLabelText(/Primary clinician/), 's-ellis')
    await user.click(within(dialog).getByRole('button', { name: 'Register patient' }))

    expect(await screen.findByText('Test Patient registered')).toBeInTheDocument()
    await user.type(screen.getByRole('searchbox', { name: 'Search patients' }), 'Test Patient')
    expect(await screen.findByText('Test Patient')).toBeInTheDocument()
  })

  it('lets a doctor see only their own patients and restricts other charts', async () => {
    const user = userEvent.setup()
    renderApp('/patients', 'u-ellis')
    expect(await screen.findByText('Ana Petrova')).toBeInTheDocument()
    await user.type(screen.getByRole('searchbox', { name: 'Search patients' }), 'Omar')
    expect(screen.queryByText('Omar Haddad')).not.toBeInTheDocument()
  })

  it('shows the restricted-chart screen when a doctor opens a chart outside their care team', async () => {
    renderApp('/patients/p-010', 'u-ellis') // Omar Haddad belongs to Dr. Okoye
    expect(await screen.findByRole('heading', { name: 'Restricted chart' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Patient record' })).not.toBeInTheDocument()
  })

  it('hides clinical tabs from the receptionist', async () => {
    renderApp('/patients/p-001', 'u-kapoor')
    expect(await screen.findByRole('heading', { name: 'Patient record' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Summary' })).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Visit notes' })).not.toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Prescriptions' })).not.toBeInTheDocument()
  })
})

describe('appointments', () => {
  it('blocks an overlapping booking for the same clinician, then books a free slot', async () => {
    const user = userEvent.setup()
    const seed = getSeed()
    const ellis = seed.staff.find((s) => s.id === 's-ellis')
    const freeTime = openSlots(seed.appointments, ellis, DEMO_TODAY).find(
      (time) => !findConflict(seed.appointments, { id: null, doctorId: 's-ellis', patientId: 'p-009', date: DEMO_TODAY, time, duration: 30 }),
    )

    renderApp('/appointments?new=1', 'u-kapoor')
    const dialog = await screen.findByRole('dialog', { name: 'Book appointment' })
    await user.selectOptions(await within(dialog).findByLabelText(/^Patient/), 'p-009')
    await user.selectOptions(within(dialog).getByLabelText(/^Clinician/), 's-ellis')
    await user.type(within(dialog).getByLabelText(/Reason for visit/), 'Follow-up check')

    // Ana Petrova is booked with Dr. Ellis at 09:00-09:30 in the demo data.
    fireEvent.change(within(dialog).getByLabelText(/^Time/), { target: { value: '09:00' } })
    await user.click(within(dialog).getByRole('button', { name: 'Book appointment' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/Dr\. Helen Ellis is already booked from 09:00 to 09:30/)

    fireEvent.change(within(dialog).getByLabelText(/^Time/), { target: { value: freeTime } })
    await user.click(within(dialog).getByRole('button', { name: 'Book appointment' }))
    expect(await screen.findByText('Appointment booked')).toBeInTheDocument()
  })

  it('rejects a booking outside the clinician working hours', async () => {
    const user = userEvent.setup()
    renderApp('/appointments?new=1', 'u-kapoor')
    const dialog = await screen.findByRole('dialog', { name: 'Book appointment' })
    await user.selectOptions(await within(dialog).findByLabelText(/^Patient/), 'p-009')
    await user.selectOptions(within(dialog).getByLabelText(/^Clinician/), 's-ellis')
    await user.type(within(dialog).getByLabelText(/Reason for visit/), 'Late visit')
    fireEvent.change(within(dialog).getByLabelText(/^Time/), { target: { value: '19:00' } })
    await user.click(within(dialog).getByRole('button', { name: 'Book appointment' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/works Mon to Thu, 08:00 to 16:00/)
  })

  it('filters the schedule by status', async () => {
    const user = userEvent.setup()
    renderApp('/appointments', 'u-kapoor')
    expect(await screen.findByText('Ana Petrova')).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Filter by status'), 'in_consultation')
    const table = screen.getByRole('table')
    expect(within(table).getByText('Ana Petrova')).toBeInTheDocument()
    expect(within(table).queryByText('Marcus Oyelaran')).not.toBeInTheDocument()
  })

  it('cancels an appointment after confirmation', async () => {
    const user = userEvent.setup()
    renderApp('/appointments', 'u-kapoor')
    await user.selectOptions(await screen.findByLabelText('Filter by status'), 'confirmed')
    await user.click(await screen.findByText('Tomas Ferreira'))
    const details = await screen.findByRole('dialog', { name: 'Appointment details' })
    await user.click(within(details).getByRole('button', { name: 'Cancel appointment' }))
    await user.click(await screen.findByRole('button', { name: 'Yes, continue' }))
    expect(await screen.findByText('Appointment cancelled')).toBeInTheDocument()
  })
})

describe('billing', () => {
  it('records a payment and rejects one above the balance', async () => {
    const user = userEvent.setup()
    renderApp('/billing/INV-20402', 'u-castillo') // $310 overdue, self-pay
    expect(await screen.findByRole('heading', { name: 'INV-20402', level: 1 })).toBeInTheDocument()
    expect(screen.getAllByText('Overdue').length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: 'Record payment' }))
    const dialog = await screen.findByRole('dialog', { name: 'Record payment' })
    const amount = within(dialog).getByLabelText(/Amount/)
    await user.clear(amount)
    await user.type(amount, '1000')
    await user.click(within(dialog).getByRole('button', { name: 'Record payment' }))
    expect(await within(dialog).findByText(/cannot exceed the balance of 310.00/)).toBeInTheDocument()

    await user.clear(amount)
    await user.type(amount, '310')
    await user.click(within(dialog).getByRole('button', { name: 'Record payment' }))
    expect(await screen.findByText('Payment recorded')).toBeInTheDocument()
    await waitFor(() => expect(screen.getAllByText('Paid').length).toBeGreaterThan(0))
  })

  it('voids an invoice only after confirmation', async () => {
    const user = userEvent.setup()
    renderApp('/billing/INV-20391', 'u-castillo')
    await screen.findByRole('heading', { name: 'INV-20391', level: 1 })
    await user.click(screen.getByRole('button', { name: 'Void' }))
    expect(await screen.findByText('Void this invoice?')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Void invoice' }))
    expect(await screen.findByText('Invoice voided')).toBeInTheDocument()
  })

  it('validates the new invoice form', async () => {
    const user = userEvent.setup()
    renderApp('/billing?new=1', 'u-castillo')
    const dialog = await screen.findByRole('dialog', { name: 'Create invoice' })
    await user.click(within(dialog).getByRole('button', { name: 'Create invoice' }))
    expect(await within(dialog).findByText('Select a patient', { selector: 'p' })).toBeInTheDocument()
    expect(within(dialog).getByText('Describe the service')).toBeInTheDocument()
  })
})

describe('custom roles', () => {
  it('creates a custom role, previews the app with it, then exits the preview', async () => {
    const user = userEvent.setup()
    renderApp('/access?new=1', 'u-qureshi')
    const dialog = await screen.findByRole('dialog', { name: 'New role' })
    await user.type(within(dialog).getByLabelText(/Role name/), 'Front helper')
    await user.click(within(dialog).getByRole('button', { name: 'Create role' }))
    expect(await screen.findByText('Role Front helper created')).toBeInTheDocument()

    await user.click(await screen.findByRole('button', { name: 'Preview as Front helper' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Previewing the custom role "Front helper"')
    // Levels were: appointments "View only", everything else "No access".
    expect(navLink('Appointments')).toBeInTheDocument()
    expect(navLink('Billing')).not.toBeInTheDocument()
    expect(navLink('Patients')).not.toBeInTheDocument()
    expect(navLink('Access and audit')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Exit preview' }))
    expect(await screen.findByRole('link', { name: 'Billing' })).toBeInTheDocument()
  })

  it('deletes a custom role after confirmation', async () => {
    const user = userEvent.setup()
    await repositories.roles.create({ id: 'role-temp', name: 'Temp role', staffRole: null, custom: true, clinical: 'No access', appointments: 'View only', billing: 'No access', staffData: 'No access' })
    renderApp('/access', 'u-qureshi')
    await user.click(await screen.findByRole('button', { name: 'Delete role Temp role' }))
    await user.click(await screen.findByRole('button', { name: 'Delete role' }))
    expect(await screen.findByText('Role deleted')).toBeInTheDocument()
  })
})

describe('departments', () => {
  it('adds a department and deletes it, but blocks deleting one that has staff', async () => {
    const user = userEvent.setup()
    renderApp('/staff', 'u-qureshi')
    await user.click(await screen.findByRole('button', { name: 'Add department' }))
    const form = await screen.findByRole('dialog', { name: 'Add department' })
    await user.type(within(form).getByLabelText(/Department name/), 'Radiology')
    await user.selectOptions(within(form).getByLabelText(/Head of department/), 's-ellis')
    await user.type(within(form).getByLabelText(/Description/), 'Imaging and scans')
    await user.click(within(form).getByRole('button', { name: 'Add department' }))
    expect(await screen.findByText('Department added')).toBeInTheDocument()

    await user.click(await screen.findByRole('button', { name: 'Radiology department details' }))
    await user.click(await screen.findByRole('button', { name: 'Delete department' }))
    const confirm = await screen.findByRole('dialog', { name: 'Delete department?' })
    await user.click(within(confirm).getByRole('button', { name: 'Delete department' }))
    expect(await screen.findByText('Department deleted')).toBeInTheDocument()

    await user.click(await screen.findByRole('button', { name: 'Cardiology department details' }))
    expect(await screen.findByRole('button', { name: 'Delete department' })).toBeDisabled()
  })
})

describe('patient deletion', () => {
  const lonelyPatient = { id: 'p-lonely', mrn: '999999', name: 'Lonely Patient', gender: 'F', dob: '1990-01-01', phone: '+1 555 0000', email: '', address: '1 Demo Road, Northfield', bloodGroup: 'A+', doctorId: 's-ellis', departmentId: 'd-cardiology', insurer: 'Self-pay', alert: '', status: 'active', registeredAt: '2026-11-30' }

  it('deletes a patient with no appointments or invoices', async () => {
    const user = userEvent.setup()
    await repositories.patients.create(lonelyPatient)
    renderApp('/patients/p-lonely', 'u-qureshi')
    await user.click(await screen.findByRole('button', { name: 'Delete' }))
    await user.click(await screen.findByRole('button', { name: 'Delete patient' }))
    expect(await screen.findByText('Patient deleted')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Patients' })).toBeInTheDocument()
  })

  it('does not allow deleting a patient who has linked appointments or invoices', async () => {
    renderApp('/patients/p-001', 'u-qureshi')
    expect(await screen.findByRole('button', { name: 'Delete' })).toBeDisabled()
  })
})

describe('doctor schedule editor', () => {
  it('changes working days, and refuses an empty schedule', async () => {
    const user = userEvent.setup()
    renderApp('/doctors/s-ellis', 'u-qureshi') // Dr. Ellis works Mon to Thu
    await user.click(await screen.findByRole('button', { name: 'Edit schedule' }))
    const dialog = await screen.findByRole('dialog', { name: 'Edit availability schedule' })

    await user.click(within(dialog).getByRole('button', { name: /^Fri/ }))
    await user.click(within(dialog).getByRole('button', { name: 'Save schedule' }))
    expect(await screen.findByText('Schedule updated')).toBeInTheDocument()
    expect((await screen.findAllByText(/Mon to Fri, 08:00 to 16:00/)).length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: 'Edit schedule' }))
    const again = await screen.findByRole('dialog', { name: 'Edit availability schedule' })
    for (const label of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']) {
      await user.click(within(again).getByRole('button', { name: new RegExp(`^${label}`) }))
    }
    await user.click(within(again).getByRole('button', { name: 'Save schedule' }))
    expect(await within(again).findByRole('alert')).toHaveTextContent('Choose at least one working day')
  })
})

describe('regressions from browser testing', () => {
  it('shows an error when an invoice total is edited below the amount already paid', async () => {
    const user = userEvent.setup()
    renderApp('/billing/INV-20418', 'u-castillo') // $182 already paid
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    const dialog = await screen.findByRole('dialog', { name: 'Edit INV-20418' })
    const price = within(dialog).getByLabelText(/Unit price/)
    await user.clear(price)
    await user.type(price, '100')
    await user.click(within(dialog).getByRole('button', { name: 'Save invoice' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/cannot be lower than the 182.00 already paid/)
    expect(dialog).toBeInTheDocument() // dialog stays open
  })

  it('signs the user out when demo data is reset', async () => {
    const user = userEvent.setup()
    renderApp('/settings', 'u-qureshi')
    await user.click(await screen.findByRole('button', { name: 'Reset demo data' }))
    await user.click(await screen.findByRole('button', { name: 'Reset' }))
    expect(window.sessionStorage.getItem('carevia.session')).toBeNull()
  })

  it('checks booking conflicts while typing and offers clickable free times', async () => {
    const user = userEvent.setup()
    renderApp('/appointments?new=1', 'u-kapoor')
    const dialog = await screen.findByRole('dialog', { name: 'Book appointment' })
    await user.selectOptions(await within(dialog).findByLabelText(/^Clinician/), 's-ellis')
    fireEvent.change(within(dialog).getByLabelText(/^Time/), { target: { value: '09:00' } })

    // No submit press needed: the conflict appears as soon as the time is entered.
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/already booked from 09:00 to 09:30/)
    const group = within(dialog).getByLabelText('Suggested free times')
    const first = within(group).getAllByRole('button')[0]
    await user.click(first)
    await waitFor(() => expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument())
    expect(within(dialog).getByLabelText(/^Time/)).toHaveValue(first.textContent)
  })

  it('marks the licence expiry as required for physicians', async () => {
    renderApp('/doctors?new=1', 'u-qureshi')
    const dialog = await screen.findByRole('dialog', { name: 'Add doctor' })
    expect(within(dialog).getByText('Required for physicians.')).toBeInTheDocument()
  })

  it('updates the clinic schedule counts when another date is chosen', async () => {
    const user = userEvent.setup()
    renderApp('/', 'u-qureshi')
    expect(await screen.findByText(/in consultation$/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^27 November/ }))
    expect(await screen.findByText(/\d+ completed$/)).toBeInTheDocument()
    expect(screen.queryByText(/in consultation$/)).not.toBeInTheDocument()
  })
})

describe('access and audit', () => {
  it('approves a pending request', async () => {
    const user = userEvent.setup()
    renderApp('/access', 'u-qureshi')
    expect(await screen.findByRole('heading', { name: 'Pending requests' })).toBeInTheDocument()
    const before = screen.getAllByRole('button', { name: 'Approve' }).length
    await user.click(screen.getAllByRole('button', { name: 'Approve' })[0])
    expect(await screen.findByText('Request approved')).toBeInTheDocument()
    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Approve' })).toHaveLength(before - 1))
  })
})
