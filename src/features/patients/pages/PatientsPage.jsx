import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '@/components/layout/PageHeader'
import Avatar from '@/components/ui/Avatar'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import DataTable from '@/components/ui/DataTable'
import FilterPills from '@/components/ui/FilterPills'
import Modal from '@/components/ui/Modal'
import Pagination from '@/components/ui/Pagination'
import QueryBoundary from '@/components/ui/QueryBoundary'
import SearchField from '@/components/ui/SearchField'
import Select from '@/components/ui/Select'
import { PERMISSIONS as P } from '@/constants/permissions'
import { useAuth } from '@/hooks/useAuth'
import { useLookups } from '@/hooks/useLookups'
import { useModalParam } from '@/hooks/useModalParam'
import { usePagination } from '@/hooks/usePagination'
import { ageFromDob } from '@/utils/date'
import PatientForm from '../components/PatientForm'
import { usePatientAccess } from '../hooks/usePatientAccess'

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'archived', label: 'Archived' },
  { value: 'all', label: 'All' },
]
const GENDERS = [
  { value: 'F', label: 'Female' },
  { value: 'M', label: 'Male' },
  { value: 'X', label: 'Other' },
]

export default function PatientsPage() {
  const { can } = useAuth()
  const navigate = useNavigate()
  const create = useModalParam('new')
  const lookups = useLookups()
  const { visiblePatients, isLoading, isError } = usePatientAccess()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('active')
  const [doctorId, setDoctorId] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [gender, setGender] = useState('')

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return visiblePatients.filter((p) => {
      if (status !== 'all' && p.status !== status) return false
      if (doctorId && p.doctorId !== doctorId) return false
      if (departmentId && p.departmentId !== departmentId) return false
      if (gender && p.gender !== gender) return false
      return !query || `${p.name} ${p.mrn} ${p.phone}`.toLowerCase().includes(query)
    })
  }, [visiblePatients, q, status, doctorId, departmentId, gender])

  const paging = usePagination(filtered, 8, [q, status, doctorId, departmentId, gender].join('|'))

  const columns = useMemo(
    () => [
      {
        id: 'patient',
        header: 'Patient',
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            <Avatar name={row.original.name} />
            <div>
              <div className="font-bold">{row.original.name}</div>
              <div className="text-xs text-muted">
                {row.original.gender}, {ageFromDob(row.original.dob)} / MRN {row.original.mrn}
              </div>
            </div>
          </div>
        ),
      },
      { id: 'contact', header: 'Contact', cell: ({ row }) => row.original.phone },
      { id: 'doctor', header: 'Primary clinician', cell: ({ row }) => lookups.staffById.get(row.original.doctorId)?.name },
      { id: 'department', header: 'Department', cell: ({ row }) => lookups.departmentById.get(row.original.departmentId)?.name },
      { id: 'blood', header: 'Blood', cell: ({ row }) => row.original.bloodGroup },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1.5">
            <Badge tone={row.original.status === 'active' ? 'success' : 'neutral'}>{row.original.status === 'active' ? 'Active' : 'Archived'}</Badge>
            {row.original.alert && <Badge tone="danger">{row.original.alert}</Badge>}
          </div>
        ),
      },
    ],
    [lookups],
  )

  const doctors = [...lookups.staffById.values()].filter((s) => s.role === 'Physician')
  const clearable = q || doctorId || departmentId || gender

  return (
    <>
      <PageHeader title="Patients" description="Fictional demo patients. Select a row to open the chart." />
      <Card className="flex flex-col gap-4">
        <QueryBoundary isLoading={isLoading || lookups.isLoading} isError={isError || lookups.isError}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <FilterPills label="Patient status" options={STATUS_OPTIONS} value={status} onChange={setStatus} />
            {can(P.PATIENTS_WRITE) && <Button onClick={create.open}>Add patient</Button>}
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            <SearchField value={q} onChange={setQ} placeholder="Search name, MRN or phone" label="Search patients" />
            <Select aria-label="Filter by clinician" placeholder="All clinicians" value={doctorId} onChange={(e) => setDoctorId(e.target.value)} options={doctors.map((d) => ({ value: d.id, label: d.name }))} />
            <Select aria-label="Filter by department" placeholder="All departments" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} options={[...lookups.departmentById.values()].map((d) => ({ value: d.id, label: d.name }))} />
            <Select aria-label="Filter by gender" placeholder="All genders" value={gender} onChange={(e) => setGender(e.target.value)} options={GENDERS} />
          </div>
          {clearable && (
            <div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setQ('')
                  setDoctorId('')
                  setDepartmentId('')
                  setGender('')
                }}
              >
                Clear filters
              </Button>
            </div>
          )}
          <DataTable columns={columns} data={paging.pageItems} onRowClick={(p) => navigate(`/patients/${p.id}`)} caption="Patients" emptyTitle="No patients found" emptyDescription="Try a different search or filter." />
          <Pagination {...paging} onPageChange={paging.setPage} />
        </QueryBoundary>
      </Card>

      <Modal open={create.isOpen && can(P.PATIENTS_WRITE)} onClose={create.close} title="Register patient" description="Use fictional information only." size="lg">
        <PatientForm onDone={create.close} />
      </Modal>
    </>
  )
}
