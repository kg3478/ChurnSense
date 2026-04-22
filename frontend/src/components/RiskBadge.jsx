export default function RiskBadge({ tier }) {
  const dot = { High: '●', Medium: '◐', Low: '○' }[tier] || '○'
  return (
    <span className={`risk-badge ${tier}`}>
      {dot} {tier}
    </span>
  )
}
