function AuthInput({ label, type = 'text', value, onChange, onBlur, error, required, placeholder, inputMode, maxLength, autoComplete }) {
  return (
    <label className="auth-field">
      <span>{label}{required && <em> *</em>}</span>
      <input type={type} value={value} onChange={onChange} onBlur={onBlur} placeholder={placeholder} required={required} inputMode={inputMode} maxLength={maxLength} autoComplete={autoComplete} />
      {error && <small style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px', display: 'block' }}>{error}</small>}
    </label>
  )
}

function FileInput({ label, file, onChange }) {
  return (
    <label className="file-input">
      <span>{label}</span>
      <input type="file" onChange={onChange} accept=".pdf,.png,.jpg,.jpeg" />
      <strong>{file || 'Choose a file'}</strong>
      {file && <small>Selected locally</small>}
    </label>
  )
}

export { AuthInput, FileInput }
