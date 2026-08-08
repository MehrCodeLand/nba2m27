export function hexToNumber(hex) {
  return parseInt(hex.replace('#', ''), 16);
}

export function luminance(hex) {
  const value = hexToNumber(hex);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

export function readableTextColor(hex) {
  return luminance(hex) > 0.55 ? '#12161f' : '#ffffff';
}

export function mixHex(hex, amount) {
  const value = hexToNumber(hex);
  const r = Math.min(255, Math.max(0, ((value >> 16) & 255) + amount));
  const g = Math.min(255, Math.max(0, ((value >> 8) & 255) + amount));
  const b = Math.min(255, Math.max(0, (value & 255) + amount));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}
