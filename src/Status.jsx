export function Loading({ children }) {
  return <p className="status" role="status">{children}</p>
}

export function Failed({ children, onRetry }) {
  return (
    <div className="status" role="alert">
      <p>{children} Check your connection, then try again.</p>
      <button type="button" onClick={onRetry}>Try again</button>
    </div>
  )
}
