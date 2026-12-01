import { Pencil, Printer } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import PageHeader from '@/components/layout/PageHeader'
import { StatusBadge } from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import EmptyState from '@/components/ui/EmptyState'
import Modal from '@/components/ui/Modal'
import QueryBoundary from '@/components/ui/QueryBoundary'
import Select from '@/components/ui/Select'
import { PERMISSIONS as P } from '@/constants/permissions'
import { CLAIM_STATUS } from '@/constants/status'
import { useAudit } from '@/hooks/useAudit'
import { useAuth } from '@/hooks/useAuth'
import * as entities from '@/hooks/useEntities'
import { useLookups } from '@/hooks/useLookups'
import { useSettings } from '@/hooks/useSettings'
import { useToast } from '@/hooks/useToast'
import { formatCurrency } from '@/utils/format'
import InvoiceDocument from '../components/InvoiceDocument'
import InvoiceForm from '../components/InvoiceForm'
import PaymentForm from '../components/PaymentForm'
import { balanceDue } from '../utils/invoiceMath'

export default function InvoiceDetailPage() {
  const { invoiceId } = useParams()
  const { can } = useAuth()
  const canWrite = can(P.BILLING_WRITE)
  const navigate = useNavigate()
  const toast = useToast()
  const audit = useAudit()
  const { settings } = useSettings()
  const lookups = useLookups()
  const invoicesQuery = entities.invoices.useList()
  const update = entities.invoices.useUpdate()
  const remove = entities.invoices.useRemove()
  const [dialog, setDialog] = useState(null) // 'edit' | 'pay' | 'void' | 'delete'

  const invoice = (invoicesQuery.data ?? []).find((i) => i.id === invoiceId)
  const patient = invoice ? lookups.patientById.get(invoice.patientId) : null
  const close = () => setDialog(null)

  const voidInvoice = async () => {
    await update.mutateAsync({ id: invoice.id, changes: { voided: true } })
    await audit('edited', `Voided invoice ${invoice.id}`, invoice.patientId)
    toast.success('Invoice voided')
    close()
  }
  const deleteInvoice = async () => {
    await remove.mutateAsync(invoice.id)
    await audit('edited', `Deleted voided invoice ${invoice.id}`, invoice.patientId)
    toast.success('Invoice deleted')
    navigate('/billing')
  }
  const setClaim = async (claimStatus) => {
    await update.mutateAsync({ id: invoice.id, changes: { claimStatus } })
    await audit('edited', `Set the claim on ${invoice.id} to ${CLAIM_STATUS[claimStatus].label.toLowerCase()}`, invoice.patientId)
    toast.success('Claim status updated')
  }

  let content
  if (!invoice) {
    content = <EmptyState title="Invoice not found" action={<Link to="/billing" className="font-semibold text-accent">Back to billing</Link>} />
  } else {
    const balance = balanceDue(invoice)
    content = (
      <>
        <PageHeader
          title={invoice.id}
          description={patient ? `Billed to ${patient.name}` : undefined}
          actions={
            <>
              <Button variant="outline" icon={Printer} onClick={() => window.print()}>
                Print
              </Button>
              {canWrite && !invoice.voided && (
                <>
                  <Button variant="secondary" icon={Pencil} onClick={() => setDialog('edit')}>
                    Edit
                  </Button>
                  {balance > 0 && <Button onClick={() => setDialog('pay')}>Record payment</Button>}
                  <Button variant="danger" onClick={() => setDialog('void')}>
                    Void
                  </Button>
                </>
              )}
              {canWrite && invoice.voided && (
                <Button variant="danger" onClick={() => setDialog('delete')}>
                  Delete
                </Button>
              )}
            </>
          }
        />
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[1fr_300px]">
          <InvoiceDocument invoice={invoice} patient={patient} clinicName={settings.clinicName} />
          <aside className="flex flex-col gap-4 no-print">
            {invoice.claimStatus && !invoice.voided && (
              <Card className="flex flex-col gap-3">
                <h2 className="text-xl font-semibold tracking-tight">Insurance claim</h2>
                <StatusBadge map={CLAIM_STATUS} value={invoice.claimStatus} />
                {invoice.claimNote && <p className="rounded-xl bg-danger-soft p-3 text-sm text-danger-strong">{invoice.claimNote}</p>}
                {canWrite && (
                  <Select aria-label="Change claim status" value={invoice.claimStatus} onChange={(e) => setClaim(e.target.value)} options={Object.entries(CLAIM_STATUS).map(([value, { label }]) => ({ value, label }))} />
                )}
              </Card>
            )}
            <Card className="text-sm">
              <h2 className="mb-2 text-xl font-semibold tracking-tight">Summary</h2>
              <p className="text-muted">Balance due</p>
              <p className="text-3xl font-semibold tracking-tight">{formatCurrency(balance)}</p>
              {patient && can(P.PATIENTS_VIEW) && (
                <Link to={`/patients/${patient.id}`} className="mt-3 inline-block font-semibold text-accent hover:underline">
                  Open patient record
                </Link>
              )}
            </Card>
          </aside>
        </div>

        <Modal open={dialog === 'edit'} onClose={close} title={`Edit ${invoice.id}`} size="lg">
          {dialog === 'edit' && <InvoiceForm invoice={invoice} patients={[...lookups.patientById.values()]} onDone={close} />}
        </Modal>
        <Modal open={dialog === 'pay'} onClose={close} title="Record payment" description={invoice.id}>
          {dialog === 'pay' && <PaymentForm invoice={invoice} onDone={close} />}
        </Modal>
        <ConfirmDialog open={dialog === 'void'} title="Void this invoice?" message={`${invoice.id} will be marked void and owe nothing. Recorded payments stay in the history.`} confirmLabel="Void invoice" loading={update.isPending} onConfirm={voidInvoice} onCancel={close} />
        <ConfirmDialog open={dialog === 'delete'} title="Delete this invoice?" message={`${invoice.id} will be permanently removed from the demo data.`} confirmLabel="Delete invoice" loading={remove.isPending} onConfirm={deleteInvoice} onCancel={close} />
      </>
    )
  }

  return (
    <QueryBoundary isLoading={invoicesQuery.isLoading || lookups.isLoading} isError={invoicesQuery.isError}>
      {content}
    </QueryBoundary>
  )
}
