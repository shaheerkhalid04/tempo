import { useId } from 'react'

// A labelled input that shows its own validation message.
export default function Field({ label, error, as: Tag = 'input', children, ...props }) {
  const id = useId()
  const base = Tag === 'select' ? 'form-select' : 'form-control'
  return (
    <div className="mb-3">
      <label className="form-label" htmlFor={id}>
        {label}
      </label>
      <Tag id={id} className={`${base} ${error ? 'is-invalid' : ''}`} {...props}>
        {children}
      </Tag>
      {error && <div className="invalid-feedback d-block">{error}</div>}
    </div>
  )
}
