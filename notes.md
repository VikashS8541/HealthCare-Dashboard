# PROJECT: MEDIFLOW – PROFESSIONAL HEALTHCARE MANAGEMENT SYSTEM

Act as a Senior React Developer, Frontend Architect, UI/UX Engineer and Software Quality Engineer.

I want to build a complete, professional Healthcare Management System (HMS) Admin Dashboard inspired by modern hospital management SaaS applications.

The project must be developed using React and JavaScript, with a scalable architecture, reusable components, clean code, consistent UI, proper validation and working frontend functionality.

The final application should be suitable for a professional frontend developer portfolio and demonstrate real-world healthcare management workflows.

IMPORTANT: This is initially a portfolio/demo application using fictional data. Do not use real patient information or claim that the application is compliant with HIPAA, GDPR or other healthcare regulations. Real deployment requires a properly secured backend, legal/compliance review and appropriate infrastructure.

# 1. PROJECT OBJECTIVE

Build a modern Healthcare Management System that allows hospital administrators and authorized staff to manage:

- Patients
- Doctors
- Appointments
- Departments
- Hospital staff
- Medical records
- Prescriptions
- Billing and invoices
- Payments
- Analytics and reports
- User roles and permissions
- Application settings

The application should feel like a real hospital management platform, not just a static dashboard template.

# 2. TECHNOLOGY STACK

Use:

Core:
- React.js
- JavaScript ES6+
- Vite
- React Router DOM

UI:
- Tailwind CSS
- Lucide React
- Reusable React components

Data and API:
- Axios
- TanStack Query
- Centralized API configuration

Forms and Validation:
- React Hook Form
- Zod

Tables:
- TanStack Table

Charts:
- Recharts

Utilities:
- date-fns

Testing:
- Vitest
- React Testing Library
- React Testing Library User Event

Code Quality:
- ESLint

IMPORTANT:
- Use JavaScript only, not TypeScript.
- Verify current stable package versions and compatibility before installation.
- Avoid unnecessary dependencies.
- Do not install Redux Toolkit initially.
- Use React Context for appropriate global client-side state.
- Use TanStack Query for server-state management.
- Keep the implementation understandable for a developer learning React.

# 3. PROJECT ARCHITECTURE

Create a scalable feature-based folder structure.

Use this as the initial architecture and improve it only when there is a clear reason.

src/
│
├── assets/
│   ├── images/
│   ├── icons/
│   └── fonts/
│
├── components/
│   ├── ui/
│   │   ├── Button.jsx
│   │   ├── Input.jsx
│   │   ├── Select.jsx
│   │   ├── Modal.jsx
│   │   ├── Badge.jsx
│   │   ├── Loader.jsx
│   │   ├── EmptyState.jsx
│   │   └── ConfirmDialog.jsx
│   │
│   ├── layout/
│   │   ├── Sidebar.jsx
│   │   ├── Header.jsx
│   │   ├── DashboardLayout.jsx
│   │   ├── PageHeader.jsx
│   │   └── Breadcrumbs.jsx
│   │
│   └── feedback/
│       ├── ErrorMessage.jsx
│       └── ToastProvider.jsx
│
├── features/
│   ├── auth/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── hooks/
│   │   └── services/
│   │
│   ├── dashboard/
│   │   ├── pages/
│   │   ├── components/
│   │   └── services/
│   │
│   ├── patients/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── utils/
│   │
│   ├── appointments/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── hooks/
│   │   └── services/
│   │
│   ├── doctors/
│   │   ├── pages/
│   │   ├── components/
│   │   └── services/
│   │
│   ├── staff/
│   │   ├── pages/
│   │   ├── components/
│   │   └── services/
│   │
│   ├── departments/
│   │   ├── pages/
│   │   └── services/
│   │
│   ├── medical-records/
│   │   ├── pages/
│   │   ├── components/
│   │   └── services/
│   │
│   ├── prescriptions/
│   │   ├── pages/
│   │   └── services/
│   │
│   ├── billing/
│   │   ├── pages/
│   │   ├── components/
│   │   └── services/
│   │
│   ├── reports/
│   │   ├── pages/
│   │   └── components/
│   │
│   └── settings/
│       ├── pages/
│       └── components/
│
├── context/
├── hooks/
├── services/
│   ├── apiClient.js
│   ├── queryClient.js
│   └── endpoints.js
│
├── routes/
│   ├── AppRoutes.jsx
│   ├── ProtectedRoute.jsx
│   └── PermissionRoute.jsx
│
├── utils/
├── constants/
├── data/
├── styles/
│
├── App.jsx
└── main.jsx

Also create:
- README.md
- .env.example
- .gitignore
- Proper Vite configuration
- ESLint configuration
- Testing configuration

Do not create unnecessary or empty files. Every file must have a clear responsibility.

# 4. DESIGN AND UI/UX REQUIREMENTS

Create a premium, modern healthcare SaaS dashboard.

Visual direction:
- Clean and professional interface
- White or very light background
- Professional healthcare blue and teal accents
- Subtle shadows and borders
- Consistent typography
- Consistent spacing
- Modern cards
- Clean tables
- Rounded corners
- Clear status badges
- Professional icons
- Consistent hover and active states

Main layout:
- Collapsible sidebar
- Top navigation bar
- Search field
- Notification area
- User profile menu
- Breadcrumb navigation
- Main page content

Make the interface responsive for desktop, laptop, tablet and mobile.

Do not blindly copy an existing design. Build an original interface inspired by modern healthcare SaaS products.

# 5. DASHBOARD MODULE

Create an overview dashboard showing:

Statistics:
- Total patients
- Total doctors
- Today's appointments
- Pending appointments
- Completed appointments
- Total revenue
- Outstanding payments

Charts:
- Monthly patient registrations
- Appointment statistics
- Revenue analytics
- Department-wise patient distribution

Additional sections:
- Upcoming appointments
- Recent patient registrations
- Recent transactions
- Doctor availability
- Recent activities

All statistics and charts must be calculated from the demo dataset rather than unrelated hardcoded values.

# 6. PATIENT MANAGEMENT MODULE

Create a complete patient management section.

Features:
- Patient listing
- Register new patient
- Edit patient information
- View patient profile
- Delete/archive demo patients
- Search patients
- Filter patients
- Pagination
- Patient status

Patient profile should include fictional demo information:
- Patient ID
- Full name
- Age
- Gender
- Contact details
- Address
- Blood group
- Assigned doctor
- Department
- Appointment history
- Medical history (fictional)
- Prescriptions (fictional)

Use proper form validation.

Never expose patient records to unauthorized roles.

# 7. APPOINTMENT MANAGEMENT MODULE

Create an appointment management system.

Features:
- Book appointment
- Edit appointment
- Reschedule appointment
- Cancel appointment
- View appointment details
- Search appointments
- Filter by doctor
- Filter by department
- Filter by date
- Filter by status

Appointment statuses:
- Scheduled
- Confirmed
- Completed
- Cancelled
- No-show

Include:
- Appointment list
- Calendar view
- Today's appointments
- Upcoming appointments

Prevent obvious scheduling conflicts in the demo workflow, such as assigning the same doctor to overlapping appointments.

# 8. DOCTOR MANAGEMENT MODULE

Features:
- Doctor listing
- Add doctor
- Edit doctor
- View doctor profile
- Department assignment
- Specialization
- Contact details
- Availability schedule
- Appointment statistics
- Active/inactive status

Create realistic fictional doctor records.

# 9. STAFF AND DEPARTMENT MANAGEMENT

Staff:
- Add employee
- Edit employee
- View employee details
- Assign department
- Assign role
- Search and filter staff
- Activate/deactivate staff

Departments:
- Add department
- Edit department
- Department details
- Assigned doctors
- Assigned staff
- Department statistics

Use reusable forms and table components.

# 10. MEDICAL RECORDS MODULE

Create a demo medical records interface.

Features:
- View patient medical records
- Add a fictional medical record
- Record diagnosis
- Record visit date
- Assign doctor
- Add clinical notes
- View medical history
- Search records

Use fictional records only.

Access must be restricted according to the selected demo user role.

Do not build real clinical decision-making functionality or automated diagnosis.

# 11. PRESCRIPTION MODULE

Create a demo prescription management interface.

Features:
- Create prescription
- View prescription
- Edit prescription
- Associate prescription with patient
- Associate prescription with doctor
- Add fictional medication entries
- Add dosage and instructions
- Prescription history

Display a clear demo-data disclaimer.

Do not claim to provide medical advice or automatically recommend medication.

# 12. BILLING AND PAYMENT MODULE

Features:
- Create invoice
- View invoice details
- Edit invoice
- Delete or void demo invoices with confirmation
- Patient billing history
- Payment records
- Payment status
- Outstanding balance
- Invoice search
- Date filters
- Payment method filters

Payment statuses:
- Paid
- Pending
- Partially paid
- Overdue

Include a professional invoice detail view and printable invoice layout.

Do not integrate real payment processing without a proper backend and payment provider.

# 13. REPORTS AND ANALYTICS

Create reports for:
- Patient registrations
- Appointments
- Doctor performance
- Department statistics
- Revenue
- Outstanding billing

Include:
- Date range filters
- Charts
- Summary cards
- Tables
- Export to CSV for fictional demo data

Ensure report calculations use consistent source data.

# 14. AUTHENTICATION AND ROLE-BASED ACCESS

Create a demo authentication workflow.

Demo roles:

1. Super Admin
2. Hospital Administrator
3. Doctor
4. Receptionist
5. Billing Staff

Define clear permissions.

Example:
- Super Admin: all demo modules
- Administrator: operational management
- Doctor: assigned appointments and permitted medical records
- Receptionist: patient registration and appointments
- Billing Staff: invoices and payments

Requirements:
- Login screen
- Logout
- Demo user selection or clearly documented demo credentials
- Protected routes
- Role-based navigation
- Permission-aware UI
- Unauthorized access page

IMPORTANT SECURITY REQUIREMENTS:

- Clearly label authentication as a frontend demo.
- Do not store passwords or sensitive patient records in localStorage.
- Do not pretend frontend route guards provide real security.
- Explain that real authorization must be enforced by the backend for every protected API request.
- Do not put secrets or API credentials in frontend code.
- Do not use real patient data.

# 15. DATA MANAGEMENT AND API ARCHITECTURE

Initially use fictional mock data.

Create a clean separation between:
- UI components
- Business logic
- Mock data
- API services
- Server-state management

Use Axios with:
- Centralized API client
- Environment-based API base URL
- Appropriate request/response handling
- Consistent error handling

Use TanStack Query for server-state operations when an API backend is available.

For the initial demo:
- Implement local mock repositories.
- Persist appropriate non-sensitive demo entities locally.
- Keep mock repositories separate from real API service implementations.
- Make it possible to replace mock repositories with real backend services without rewriting the UI.

Do not mix localStorage calls directly throughout page components.

# 16. REUSABLE COMPONENTS

Create reusable components for:
- Buttons
- Inputs
- Selects
- Search fields
- Data tables
- Pagination
- Modals
- Confirmation dialogs
- Status badges
- Statistic cards
- Chart cards
- Page headers
- Empty states
- Loading indicators
- Error states
- Toast notifications

Avoid duplicated code.

# 17. CODE QUALITY

Follow professional React development practices.

- Functional components
- Clear component naming
- Meaningful variable names
- Small and focused components
- Custom hooks where useful
- Consistent import conventions
- Semantic HTML
- Accessible form controls
- Proper error handling
- Correct React keys
- Avoid unnecessary useEffect
- Avoid duplicated business logic
- Avoid deeply nested conditions
- Avoid overly complicated abstractions
- Keep code understandable for junior and senior developers

Add comments only where logic is not immediately obvious.

# 18. TESTING AND QUALITY ASSURANCE

Configure and use:
- ESLint
- Vitest
- React Testing Library

Test important workflows:
- Navigation
- Form validation
- Patient creation and editing
- Appointment scheduling
- Appointment conflict prevention
- Search and filters
- Pagination
- Role-based UI visibility
- Billing calculations

After each phase:
1. Run ESLint.
2. Run tests for implemented functionality.
3. Run the production build.
4. Fix errors caused by your changes.
5. Verify imports and routes.
6. Check responsive behavior where relevant.

Never claim a test passed unless it was actually executed.

# 19. IMPLEMENTATION PHASES

Do not implement the entire project in one response or one massive change.

PHASE 1 – Project Inspection and Planning
- Inspect the existing Vite project.
- Check package.json.
- Check existing dependencies.
- Check configuration files.
- Propose the final folder structure.
- Identify required dependencies.
- Explain the application architecture.
- Identify security limitations.

Stop and wait for approval.

PHASE 2 – Project Setup
- Install compatible dependencies.
- Configure Tailwind CSS.
- Configure React Router.
- Configure TanStack Query.
- Configure global styles.
- Establish design tokens.

PHASE 3 – Main Application Layout
- Sidebar
- Header
- Dashboard layout
- Responsive navigation
- Breadcrumbs
- Route configuration

PHASE 4 – Dashboard Overview
- Statistics cards
- Charts
- Upcoming appointments
- Recent activities
- Recent billing information

PHASE 5 – Patients
- Patient listing
- Registration
- Patient profile
- Editing and archiving
- Search and pagination

PHASE 6 – Appointments
- Appointment listing
- Booking
- Calendar
- Rescheduling
- Cancellation
- Scheduling conflict prevention

PHASE 7 – Doctors, Staff and Departments
- CRUD workflows
- Search and filters
- Profile pages

PHASE 8 – Medical Records and Prescriptions
- Fictional medical records
- Prescription management
- Role-based access in the demo

PHASE 9 – Billing and Reports
- Invoice management
- Payment records
- Reports
- Charts
- CSV export

PHASE 10 – Authentication and Permissions
- Demo login
- Protected routes
- Role-based navigation
- Permission checks

PHASE 11 – Final Quality Check
- Test all implemented workflows
- Fix errors
- Run ESLint
- Run tests
- Run production build
- Verify responsiveness
- Update README.md
- Document limitations and setup instructions

# 20. STRICT WORKING INSTRUCTIONS

- Start with inspection only.
- Do not modify files before presenting the implementation plan.
- Wait for my approval before starting code changes.
- Work phase by phase.
- Never skip quality checks.
- Do not rewrite working files unnecessarily.
- Do not delete existing code without explaining why.
- Do not invent API endpoints or backend capabilities.
- Do not introduce unnecessary dependencies.
- Do not use TypeScript.
- Do not use real patient information.
- Do not claim the frontend demo is production-secure.
- Do not leave non-functional buttons.
- Do not use placeholder pages where functionality has been requested.
- If a requirement is unclear, ask before making assumptions.

At the end of each phase, report:
1. Files created or modified.
2. Features implemented.
3. Packages installed.
4. Tests and build results.
5. Known limitations.
6. What is planned for the next phase.

# FINAL EXPECTED RESULT

Build a professional Healthcare Management System using React + JavaScript.

The final portfolio project should demonstrate:
- Professional React architecture
- Reusable component development
- Complex forms and validation
- CRUD operations
- Appointment management
- Data tables and filtering
- Charts and analytics
- API architecture
- Authentication concepts
- Role-based access concepts
- Responsive design
- Testing and code quality

Start with PHASE 1 ONLY.

Inspect my current project and provide the architecture, dependencies and implementation plan. Do not modify any files until I approve the plan.