import { useRemote } from "../lib/useRemote";
import { DATA_REFRESH_SECONDS } from "../lib/config";

export function AnnouncementBanner() {
  const { data } = useRemote<{ message: string }>("announcement", DATA_REFRESH_SECONDS);
  if (!data?.message) return null;

  return (
    <div
      className="announcement-banner"
      role="region"
      aria-label={`ကြေညာချက်: ${data.message}`}
      tabIndex={0}
    >
      <span
        key={data.message}
        className="announcement-marquee"
        aria-hidden="true"
        style={{ animationDuration: `${Math.max(20, Array.from(data.message).length * 0.2)}s` }}
      >
        {data.message}
      </span>
    </div>
  );
}
