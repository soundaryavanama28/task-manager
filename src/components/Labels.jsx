// ===== Small coloured label chips ("UI", "Backend", …) =====

// The colours a label can have: name -> { background, text }
export const LABEL_COLORS = {
  gray: { background: '#eef0f3', text: '#4b5563' },
  red: { background: '#fde8e8', text: '#c53030' },
  orange: { background: '#ffedd5', text: '#c2410c' },
  yellow: { background: '#fef3c7', text: '#a16207' },
  green: { background: '#dcfce7', text: '#15803d' },
  teal: { background: '#ccfbf1', text: '#0f766e' },
  blue: { background: '#dbeafe', text: '#1d4ed8' },
  purple: { background: '#ede9fe', text: '#6d28d9' },
}

export const LABEL_COLOR_NAMES = Object.keys(LABEL_COLORS)

// One label chip
export function LabelChip({ label, small = false }) {
  const colors = LABEL_COLORS[label.color] ?? LABEL_COLORS.gray

  return (
    <span
      className={small ? 'label-chip small' : 'label-chip'}
      style={{ background: colors.background, color: colors.text }}
      title={label.name}
    >
      {label.name}
    </span>
  )
}

// A row of chips. "max" shows only the first few, then "+2".
export function LabelList({ labels, max, small = false }) {
  if (!labels || labels.length === 0) return null

  const shown = max ? labels.slice(0, max) : labels
  const hidden = labels.length - shown.length

  return (
    <span className="label-list">
      {shown.map((label) => (
        <LabelChip key={label.id} label={label} small={small} />
      ))}
      {hidden > 0 && (
        <span
          className={small ? 'label-chip small more' : 'label-chip more'}
          title={labels.slice(max).map((label) => label.name).join(', ')}
        >
          +{hidden}
        </span>
      )}
    </span>
  )
}