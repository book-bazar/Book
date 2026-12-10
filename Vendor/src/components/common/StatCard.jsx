import Icon from './Icon'

function StatCard({ title, value, sub, tone, icon }) {
  return (
    <div className="vd-stat">
      <div className="vd-stat-icon" data-tone={tone}><Icon name={icon} /></div>
      <p className="vd-stat-title">{title}</p>
      <strong className="vd-stat-value">{value}</strong>
      {sub && <small className="vd-stat-sub">{sub}</small>}
    </div>
  )
}

export default StatCard
