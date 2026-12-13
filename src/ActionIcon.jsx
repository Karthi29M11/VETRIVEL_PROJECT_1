import './Actions.css'

const icons = {
  edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></>,
  view: <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12Z" /><circle cx="12" cy="12" r="3" /></>,
  delete: <><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6M14 11v6" /></>,
  tags: <><path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8Z" /><circle cx="7" cy="7" r="1.5" /></>,
  download: <><path d="M12 3v12" /><path d="M7 10l5 5 5-5" /><path d="M4 21h16" /></>,
}
const names = { edit: 'Edit', view: 'View', delete: 'Delete', tags: 'Tags', download: 'Download' }

// A small icon button with its name written underneath
export function Action({ type, label, onClick, disabled, large }) {
  const text = label ?? names[type]
  return (
    <button type="button" className={`act act-${type}${large ? ' act-lg' : ''}`} onClick={onClick}
      disabled={disabled} title={text} aria-label={text}>
      <svg viewBox="0 0 24 24" aria-hidden="true">{icons[type]}</svg>
      <span>{text}</span>
    </button>
  )
}

export function Actions({ children }) {
  return <div className="acts">{children}</div>
}
