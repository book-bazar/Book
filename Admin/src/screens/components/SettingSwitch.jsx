export default function SettingSwitch({ checked, onChange, label, description }) {
  return (
    <div className="settings-switch-row">
      <span className="settings-switch-copy">
        <strong>{label}</strong>
        <small>{description}</small>
      </span>
      <button
        type="button"
        className={`settings-switch ${checked ? 'on' : ''}`}
        onClick={onChange}
        role="switch"
        aria-checked={checked}
      >
        <span />
      </button>
    </div>
  )
}
