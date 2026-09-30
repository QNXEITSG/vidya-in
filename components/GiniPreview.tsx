/**
 * Static dark GINI chat mockup for the homepage showcase.
 * `data-theme="dark"` re-scopes the CSS variables to this subtree,
 * so it stays dark even on the light homepage.
 */
export default function GiniPreview() {
  return (
    <div
      data-theme="dark"
      aria-hidden
      className="rounded-2xl bg-bg p-5 shadow-[0_8px_30px_rgba(0,0,0,0.12)] ring-1 ring-black/10"
    >
      <div className="flex items-center gap-3 border-b border-brdr pb-4">
        <span className="text-sm font-bold tracking-[0.2em] text-sage">GINI</span>
        <span className="text-xs text-text-s">VIDYA Intelligence Interface</span>
        <span className="ml-auto h-2.5 w-2.5 rounded-full bg-[#7CB98A]" />
      </div>
      <div className="mt-4 flex flex-col gap-3">
        <div className="max-w-[85%] rounded-2xl bg-surf2 px-4 py-3 text-sm leading-relaxed text-charcoal">
          Hi, I am GINI — VIDYA&apos;s AI assistant. Ask me anything.
        </div>
        <div className="ml-auto max-w-[80%] rounded-2xl bg-sage px-4 py-3 text-sm text-white">
          Tell me about VIDYA.
        </div>
        <div className="max-w-[90%] rounded-2xl bg-surf2 px-4 py-3 text-sm leading-relaxed text-charcoal">
          VIDYA is an Indian technology company building independent
          intelligence — from the GINI assistant to apps, research and cloud
          infrastructure. Made in India, made to last.
        </div>
      </div>
      <div className="mt-5 flex items-center rounded-full border border-brdr bg-surf2 px-4 py-2.5 text-sm text-text-s">
        Ask GINI anything…
      </div>
    </div>
  );
}
