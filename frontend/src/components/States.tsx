import { Icon } from "./Icon";

export function Loading({ text = "ခဏစောင့်ပေးပါ…" }: { text?: string }) {
  return (
    <div className="loading-state" role="status">
      <span className="spinner" />
      {text}
    </div>
  );
}
export function ErrorNotice({
  message,
  retry,
}: {
  message: string;
  retry?: () => void;
}) {
  return (
    <div className="notice notice-error" role="alert">
      <Icon name="info" />
      <span>{message}</span>
      {retry && (
        <button
          className="icon-button"
          aria-label="ပြန်စမ်းရန်"
          onClick={retry}
        >
          <Icon name="refresh" />
        </button>
      )}
    </div>
  );
}
export function Empty({
  title,
  description,
  icon = "calendar",
}: {
  title: string;
  description: string;
  icon?: "calendar" | "clock" | "history";
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon name={icon} size={28} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}
