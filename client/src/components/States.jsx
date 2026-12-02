// Shared loading, error and empty states.
export function Loading({ label = 'Loading...' }) {
  return (
    <div className="text-center text-muted py-4" role="status">
      <div className="spinner-border spinner-border-sm text-primary me-2" aria-hidden="true" />
      {label}
    </div>
  )
}

export function ErrorBox({ message, onRetry }) {
  if (!message) return null
  return (
    <div className="alert alert-danger d-flex justify-content-between align-items-center gap-3" role="alert">
      <span>{message}</span>
      {onRetry && (
        <button type="button" className="btn btn-sm btn-outline-danger" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  )
}

export function Empty({ children }) {
  return <p className="empty-state">{children}</p>
}
