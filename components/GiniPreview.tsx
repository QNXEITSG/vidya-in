/**
 * Static dark GINI preview card for the homepage showcase — reflects the
 * local-first GINI terminal/interface aesthetic.
 */
export default function GiniPreview() {
  return (
    <div
      data-theme="dark"
      aria-hidden
      className="overflow-hidden rounded-xl border border-[#2C2C26] bg-[#141412]"
    >
      <div className="flex items-center justify-between border-b border-[#282822] px-5 py-3.5">
        <div className="flex items-center gap-3">
          <span className="text-[13px] font-bold tracking-[0.22em] text-sage">
            GINI
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A8A59B]">
            Local Intelligence
          </span>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#2C2C26] bg-[#1E1E1A] px-2.5 py-0.5 font-mono text-[10px] text-[#C8C5BC]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#7CB98A]" />
          anna-1
        </span>
      </div>

      <div className="flex flex-col gap-3 p-5">
        <div className="max-w-[85%] rounded-xl border border-[#282822] bg-[#1E1E1A] px-4 py-3 text-[13px] leading-relaxed text-[#EDEBE4]">
          Hi, I am GINI — VIDYA&apos;s local AI assistant. Ask me anything.
        </div>
        <div className="ml-auto max-w-[80%] rounded-xl bg-sage px-4 py-3 text-[13px] text-white">
          Calculate (128 * 45) / 12 + 37
        </div>
        <div className="max-w-[85%] rounded-xl border border-[#282822] bg-[#1E1E1A] px-4 py-3 text-[13px] leading-relaxed text-[#EDEBE4]">
          The result is 517.
          <span className="mt-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#A8A59B]">
            math · exact offline rpn
          </span>
        </div>
      </div>

      <div className="border-t border-[#282822] px-5 py-3">
        <div className="flex items-center justify-between rounded-full border border-[#2C2C26] bg-[#1E1E1A] px-4 py-2 text-[12px] text-[#A8A59B]">
          <span>Ask GINI anything…</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.12em]">
            Enter
          </span>
        </div>
      </div>
    </div>
  );
}
