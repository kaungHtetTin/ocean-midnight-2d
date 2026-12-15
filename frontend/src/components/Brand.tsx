import { Icon } from "./Icon";

export function Mascot({ className = "" }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="Ocean Midnight"
      className={`mascot ${className}`}
    />
  );
}
export function Brand({
  compact = false,
  name = "Ocean Midnight",
  tagline = "R E S U L T S",
}: {
  compact?: boolean;
  name?: string;
  tagline?: string;
}) {
  return (
    <div className={`brand-lockup ${compact ? "brand-compact" : ""}`}>
      <Icon name="crown" className="brand-crown" size={25} />
      <strong>{name}</strong>
      <span>{tagline}</span>
    </div>
  );
}
