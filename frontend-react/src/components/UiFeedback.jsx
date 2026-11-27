export function Spinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-ink/60">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}

export function EmptyState({ title = 'No records found', subtitle = '' }) {
  return (
    <div className="py-10 text-center space-y-1">
      <p className="text-sm font-semibold text-ink/75">{title}</p>
      {subtitle && <p className="text-xs text-ink/50">{subtitle}</p>}
    </div>
  );
}

export function ToastBanner({ feedback, onClose }) {
  if (!feedback?.text) return null;
  const isError = feedback.type === 'error';
  return (
    <div
      className={
        'flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ' +
        (isError
          ? 'border-ink/25 bg-ink/5 text-ink'
          : 'border-primary/25 bg-primary/10 text-primary')
      }
    >
      <span>{feedback.text}</span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-semibold opacity-70 hover:opacity-100"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
