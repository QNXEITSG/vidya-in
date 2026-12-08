/**
 * Architectural capability cell — renders inside the 12-cell hairline matrix
 * on the homepage.
 */
export default function BrainModule({
  label,
  description,
  index,
}: {
  label: string;
  description: string;
  index?: number;
}) {
  return (
    <div className="group flex flex-col justify-between bg-card p-5 transition-colors duration-150 hover:bg-cream">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-semibold uppercase tracking-[0.1em] text-charcoal">
          {label}
        </span>
        {index !== undefined && (
          <span className="font-mono text-[10px] tabular-nums text-text-s transition-colors group-hover:text-sage">
            {String(index + 1).padStart(2, "0")}
          </span>
        )}
      </div>
      <p className="mt-2.5 text-[12px] leading-relaxed text-text-s">
        {description}
      </p>
    </div>
  );
}
