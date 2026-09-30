/**
 * Capability card — one of the 12 capabilities describing how VIDYA's
 * AI thinks. White card with 3px sage left border; thickens on hover.
 */
export default function BrainModule({
  label,
  description,
}: {
  label: string;
  description: string;
}) {
  return (
    <div className="rounded-lg border border-brdr border-l-[3px] border-l-sage bg-card p-4 transition-all duration-150 hover:border-l-4 hover:bg-bg">
      <div className="text-xs font-bold uppercase tracking-[0.08em] text-charcoal">
        {label}
      </div>
      <p className="mt-1 text-xs leading-snug text-text-s">{description}</p>
    </div>
  );
}
