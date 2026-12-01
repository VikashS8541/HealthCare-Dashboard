export const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

export const toHhmm = (minutes) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`

/** True when [startA, startA+durationA) and [startB, startB+durationB) overlap. */
export const timesOverlap = (startA, durationA, startB, durationB) => {
  const a = toMinutes(startA)
  const b = toMinutes(startB)
  return a < b + durationB && b < a + durationA
}
