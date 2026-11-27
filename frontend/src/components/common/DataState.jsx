import Loader from './Loader'

// Shows a loader or an error box, otherwise the children.
export default function DataState({ loading, error, onRetry, children }) {
  if (loading) return <Loader />
  if (error) {
    return (
      <div className="panel error-box">
        <strong>Could not load data</strong>
        <p>{error}</p>
        {onRetry && <button className="view-all" onClick={onRetry}>Retry</button>}
      </div>
    )
  }
  return children
}