/**
 * Static Example preview block for GINI on the homepage showcase (Stage 2 · C1).
 * Explicitly labeled "Example" rather than pretending to be a live chat session.
 */
export default function GiniPreview() {
  return (
    <div
      data-theme="dark"
      className="overflow-hidden rounded-xl border border-[#32322B] bg-[#141412]"
    >
      <div className="flex items-center justify-between border-b border-[#2C2C26] px-5 py-3.5">
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold tracking-[0.22em] text-[#8FA97F]">
            GINI
          </span>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#B0ADA3]">
            Static Transcript
          </span>
        </div>
        <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-[#3A3A32] bg-[#1E1E1A] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#EDEBE4]">
          Example
        </span>
      </div>

      <div className="flex flex-col gap-3 p-5">
        <div className="max-w-[85%] rounded-xl border border-[#2C2C26] bg-[#1E1E1A] px-4 py-3 text-sm leading-relaxed text-[#EDEBE4]">
          Hi, I am GINI — VIDYA&apos;s local AI assistant. Ask me anything.
        </div>
        <div className="ml-auto max-w-[80%] rounded-xl bg-[#4E5E43] px-4 py-3 text-sm text-[#FAFAF8]">
          Calculate (128 * 45) / 12 + 37
        </div>
        <div className="max-w-[85%] rounded-xl border border-[#2C2C26] bg-[#1E1E1A] px-4 py-3 text-sm leading-relaxed text-[#EDEBE4]">
          The result is 517.
          <span className="mt-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#B0ADA3]">
            Example · exact offline arithmetic
          </span>
        </div>
      </div>
    </div>
  );
}
