import { useEffect, useRef } from 'react'
import Icon from './Icons.jsx'

// The native <dialog> element handles focus trapping and the Escape key for us.
export default function Modal({ title, onClose, children }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal()
    dialog.querySelector('input, select, textarea')?.focus() // start typing right away
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className="modal-box card-soft"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <div className="card-title-row">
        <h2>{title}</h2>
        <button type="button" className="btn-icon" onClick={onClose} aria-label="Close">
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  )
}
