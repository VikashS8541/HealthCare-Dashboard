/** "#0B7F45" -> "11 127 69" (the space-separated channels used by the colour tokens). */
export function hexToChannels(hex) {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!match) return null
  const value = parseInt(match[1], 16)
  return `${(value >> 16) & 255} ${(value >> 8) & 255} ${value & 255}`
}

/** "11 127 69" -> "#0b7f45" */
export function channelsToHex(channels) {
  const [r, g, b] = channels.split(' ').map(Number)
  return `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`
}
