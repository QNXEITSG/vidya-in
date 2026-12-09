"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";

export default function DeleteGiniDataButton() {
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);

  function wipeGiniData() {
    try {
      window.localStorage.removeItem("vidya-gini-uid-v1");
      window.localStorage.removeItem("vidya-gini-uid-v2");
      window.localStorage.removeItem("vidya-gini-facts-v1");
      window.localStorage.removeItem("vidya-gini-facts-v2");
      window.sessionStorage.removeItem("vidya-gini-local-token-v1");
    } catch {
      // ignore unavailable storage
    }
    setConfirming(false);
    setDone(true);
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      {!confirming ? (
        <button
          type="button"
          onClick={() => {
            setDone(false);
            setConfirming(true);
          }}
          className="btn-secondary gap-2"
        >
          <Trash2 size={14} aria-hidden />
          <span>Delete my GINI local data</span>
        </button>
      ) : (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-saffron/60 bg-cream px-3.5 py-2 text-[13px]">
          <span className="text-charcoal">
            Delete GINI saved memory facts and reset local user ID?
          </span>
          <button
            type="button"
            onClick={wipeGiniData}
            className="rounded-full bg-[#A05252] px-3 py-1 text-[12px] font-semibold text-white hover:opacity-90"
          >
            Confirm delete
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="rounded-full border border-brdr px-3 py-1 text-[12px] text-text-s hover:text-charcoal"
          >
            Cancel
          </button>
        </div>
      )}
      {done && (
        <span role="status" className="font-mono text-[12px] text-sage-dk">
          GINI local memory and session ID removed from this browser.
        </span>
      )}
    </div>
  );
}
