let counter = 0

/** Short unique id for new records created in the browser, e.g. uniqueId('pay') -> "pay-lq3x1a2". */
export function uniqueId(prefix) {
  counter += 1
  return `${prefix}-${Date.now().toString(36)}${counter}`
}
