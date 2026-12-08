"use client";

import React from "react";
import { motion } from "framer-motion";
import { segmentInkText } from "@/lib/type-in/ink";
import {
  TACTILE_EASE,
  getInkHex,
  getPageTextStyle,
} from "@/lib/type-in/theme";
import type { FontStyle, InkColor } from "@/lib/type-in/types";

interface SpotlightOverlayProps {
  active: boolean;
  beamX: number;
  beamY: number;
  text: string;
  font: FontStyle;
  ink: InkColor;
  textTranslateY: number;
}

export const SpotlightOverlay: React.FC<SpotlightOverlayProps> = ({
  active,
  beamX,
  beamY,
  text,
  font,
  ink,
  textTranslateY,
}) => {
  if (!active) return null;

  const textStyle = getPageTextStyle(font);
  const beamInkHex = getInkHex(ink, true, true);
  const segments = segmentInkText(text);

  const coneMask = `conic-gradient(
    from 336deg at ${beamX}px ${beamY}px,
    transparent 0deg,
    rgba(0, 0, 0, 0.25) 9deg,
    rgba(0, 0, 0, 0.96) 24deg,
    rgba(0, 0, 0, 0.25) 39deg,
    transparent 48deg
  )`;

  const glowGradient = `conic-gradient(
    from 336deg at ${beamX}px ${beamY}px,
    transparent 0deg,
    rgba(255, 240, 220, 0.05) 9deg,
    rgba(255, 245, 230, 0.16) 24deg,
    rgba(255, 240, 220, 0.05) 39deg,
    transparent 48deg
  )`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
    >
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at ${beamX}px ${Math.max(80, beamY - 90)}px, rgba(13, 11, 15, 0) 18%, rgba(13, 11, 15, 0.22) 64%, rgba(13, 11, 15, 0.46) 100%)`,
        }}
      />

      <div
        className="absolute inset-0"
        style={{
          background: glowGradient,
          mixBlendMode: "screen",
          filter: "blur(10px)",
        }}
      />

      {text.length > 0 && (
        <div
          className="absolute inset-0"
          style={{
            maskImage: coneMask,
            WebkitMaskImage: coneMask,
          }}
        >
          <motion.div
            animate={{ y: textTranslateY }}
            transition={{ duration: 0.22, ease: TACTILE_EASE }}
            className="whitespace-pre-wrap break-words"
            style={{
              ...textStyle,
              color: beamInkHex,
              overflowWrap: "break-word",
            }}
          >
            {segments.map((seg, idx) =>
              seg.isEmoji ? (
                <span key={idx} className="ink-emoji">
                  {seg.value}
                </span>
              ) : (
                <React.Fragment key={idx}>{seg.value}</React.Fragment>
              ),
            )}
          </motion.div>
        </div>
      )}
    </div>
  );
};
