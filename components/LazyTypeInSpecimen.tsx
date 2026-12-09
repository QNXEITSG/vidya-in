"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/Feedback";

const DynamicSpecimen = dynamic(() => import("./TypeInLaunchBanner"), {
  loading: () => (
    <section
      aria-label="Loading TYPE.IN specimen"
      className="border-t border-brdr px-6 py-14 md:px-12 md:py-16"
    >
      <div className="mx-auto max-w-content rounded-xl border border-brdr bg-cream p-6 md:p-8">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="mt-4 h-10 w-2/3" />
        <Skeleton className="mt-3 h-24 w-full" />
      </div>
    </section>
  ),
});

export default function LazyTypeInSpecimen() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={hostRef} className="min-h-[380px]">
      {visible ? (
        <DynamicSpecimen />
      ) : (
        <section
          aria-label="TYPE.IN preview placeholder"
          className="border-t border-brdr px-6 py-14 md:px-12 md:py-16"
        >
          <div className="mx-auto max-w-content rounded-xl border border-brdr bg-cream p-6 md:p-8">
            <Skeleton className="h-6 w-28" />
            <Skeleton className="mt-4 h-10 w-3/5" />
            <Skeleton className="mt-4 h-44 w-full" />
          </div>
        </section>
      )}
    </div>
  );
}
