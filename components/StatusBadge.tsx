import { Badge } from "@/components/ui/CardBadge";
import { type BadgeKey, BADGES } from "@/data/badges";

export default function StatusBadge({
  kind,
  className = "",
}: {
  kind: BadgeKey;
  className?: string;
}) {
  const meta = BADGES[kind];
  return (
    <Badge tone={meta.key} title={meta.meaning} className={className}>
      {meta.label}
    </Badge>
  );
}
