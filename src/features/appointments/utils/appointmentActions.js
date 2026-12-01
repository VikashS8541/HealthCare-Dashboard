// Which status changes are allowed from each status, and how they are labelled.
export const STATUS_ACTIONS = {
  scheduled: ['confirm', 'check_in', 'cancel', 'no_show'],
  confirmed: ['check_in', 'cancel', 'no_show'],
  checked_in: ['start', 'cancel'],
  in_consultation: ['complete'],
  completed: [],
  cancelled: [],
  no_show: [],
}

export const ACTION_DEFS = {
  confirm: { label: 'Confirm', status: 'confirmed', variant: 'primary', verb: 'confirmed' },
  check_in: { label: 'Check in', status: 'checked_in', variant: 'dark', verb: 'checked in' },
  start: { label: 'Start consultation', status: 'in_consultation', variant: 'dark', verb: 'started' },
  complete: { label: 'Mark completed', status: 'completed', variant: 'primary', verb: 'completed' },
  cancel: { label: 'Cancel appointment', status: 'cancelled', variant: 'danger', verb: 'cancelled', needsConfirm: true },
  no_show: { label: 'Mark no-show', status: 'no_show', variant: 'outline', verb: 'marked as no-show', needsConfirm: true },
}

/** Only visits that have not started can be edited or moved. */
export const isEditable = (status) => status === 'scheduled' || status === 'confirmed'
