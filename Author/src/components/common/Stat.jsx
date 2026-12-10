import Icon from './Icon'

export default function Stat({ title, value, icon, tone, trend, detail, down, badge }) {
  return (
    <article className="stat-card">
      <div className="stat-title">{title}</div>
      <strong className="stat-value">{value}</strong>
      <span className={`stat-icon ${tone}`}>
        <Icon name={icon} />
        {badge && <span className="stat-badge">{badge}</span>}
      </span>
      <p className={down ? 'down' : ''}><b>{down ? '↘' : '↗'} {trend}</b> {detail}</p>
    </article>
  )
}

