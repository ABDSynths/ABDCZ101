// helpers de color y mapeo de variables para contracts/themes.js
export function withAlpha(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function luminance(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = c.map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

export function textOn(hex) {
  return luminance(hex) > 0.18 ? '#000000' : '#ffffff';
}

export function toVars(p) {
  return {
    '--bg-dark': p.background,
    '--bg-panel': p.surface,
    '--color-section': p.sectionBackground,
    '--color-surface-light': p.surfaceLight,
    '--border-light': p.border,
    '--color-accent': p.accentCyan,
    '--color-accent-dim': withAlpha(p.accentCyan, 0.15),
    '--color-accent-2': p.accentOrange,
    '--color-accent-3': p.accentTertiary,
    '--color-glow': p.glowColor,
    '--color-modern': p.modernIndicator,
    '--color-lcd-bg': p.lcdBg,
    '--color-lcd-text': p.lcdText,
    '--text-primary': p.textPrimary,
    '--text-secondary': p.textSecondary,
    '--text-on-accent': textOn(p.accentCyan),
  };
}
