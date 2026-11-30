import { AlertCircle, RefreshCw } from "lucide-react";

export function PanelError({ message, onRetry }) {
  return (
    <div className="panel-state panel-error" role="alert">
      <AlertCircle size={18} />
      <span>{message}</span>
      {onRetry && <button className="text-button" onClick={onRetry}><RefreshCw size={14} /> Retry</button>}
    </div>
  );
}

export function PanelLoading() {
  return <div className="panel-loading" aria-label="Loading dashboard data"><span className="button-spinner" /></div>;
}

export function EmptyState({ children }) {
  return <div className="empty-state">{children}</div>;
}
