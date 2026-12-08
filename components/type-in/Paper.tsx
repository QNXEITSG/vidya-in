"use client";

import React from "react";
import { getPaperBg } from "@/lib/type-in/theme";
import type { PaperTint } from "@/lib/type-in/types";

const GRAIN_SVG_DATA_URI = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180' viewBox='0 0 180 180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E")`;

interface PaperProps {
  paper: PaperTint;
  lamp: boolean;
  grain: boolean;
  scrolledUp?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}

export const Paper: React.FC<PaperProps> = ({
  paper,
  lamp,
  grain,
  scrolledUp = false,
  className = "",
  style,
  children,
}) => {
  const bg = getPaperBg(paper, lamp);

  return (
    <div
      className={`relative overflow-clip ${className}`}
      style={{
        backgroundColor: bg,
        borderTopLeftRadius: scrolledUp ? "28px" : "0px",
        borderTopRightRadius: scrolledUp ? "28px" : "0px",
        transition:
          "background-color 320ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 320ms cubic-bezier(0.22, 1, 0.36, 1)",
        ...style,
      }}
    >
      {children}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-14"
        style={{
          opacity: scrolledUp ? 1 : 0,
          background:
            "linear-gradient(180deg, rgba(13, 11, 15, 0.28) 0%, rgba(13, 11, 15, 0.1) 20px, rgba(13, 11, 15, 0) 56px)",
          transition: "opacity 320ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />

      {grain && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30"
          style={{
            backgroundImage: GRAIN_SVG_DATA_URI,
            backgroundRepeat: "repeat",
            backgroundSize: "180px 180px",
            opacity: 0.06,
          }}
        />
      )}
    </div>
  );
};
