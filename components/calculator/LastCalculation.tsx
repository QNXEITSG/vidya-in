"use client";

import { useEffect, useState } from "react";

type LastCalc = { problem: string; answer: string; at: number };

/**
 * Shows the most recent problem the visitor solved in the CALCULATOR app
 * (stored in their browser). Renders nothing until something was solved.
 */
export default function LastCalculation() {
  const [last, setLast] = useState<LastCalc | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("vidya-calculator-last");
      if (raw) {
        const parsed = JSON.parse(raw) as LastCalc;
        if (parsed?.problem && parsed?.answer) setLast(parsed);
      }
    } catch {
      // no saved calculation or storage unavailable — show nothing
    }
  }, []);

  if (!last) return null;
  const when = new Date(last.at).toLocaleString();

  return (
    <div className="mt-10 rounded-2xl border border-brdr bg-cream p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-text-s">
        Your last calculated answer
      </p>
      <p className="mt-2 break-words font-mono text-[15px] text-charcoal">
        {last.problem} = <span className="font-bold">{last.answer}</span>
      </p>
      <p className="mt-2 text-[12px] text-text-s">from {when} — solved in the CALCULATOR app</p>
    </div>
  );
}
