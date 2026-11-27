export default function Loader({ text = 'Loading...' }) {
  return (
    <div className="loader-box">
      <div className="spinner" />
      <span>{text}</span>
    </div>
  )
}
