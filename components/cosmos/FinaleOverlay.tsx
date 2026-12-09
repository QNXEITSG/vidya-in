"use client";

import { useState } from "react";
import { Award, Check, Download, RotateCcw, Share2 } from "lucide-react";
import { DISCOVERY_CATALOG } from "./badges";
import { COSMIC_QUIZ } from "./quizData";
import styles from "./Cosmos.module.css";

function getPilotRank(score: number, total: number): string {
  if (score === total) return "Grand Interstellar Pathfinder";
  if (score >= total - 1) return "Senior Deep-Space Navigator";
  if (score >= 2) return "Orbital Systems Pilot";
  return "Cosmos Cadet";
}

function drawScoreCardCanvas(
  score: number,
  total: number,
  badgeCount: number,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext("2d")!;

  // Cosmic gradient card background
  const bg = ctx.createLinearGradient(0, 0, 960, 540);
  bg.addColorStop(0, "#050712");
  bg.addColorStop(0.55, "#0d1633");
  bg.addColorStop(1, "#070914");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 960, 540);

  // Subtle decorative stars
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  for (let i = 0; i < 65; i++) {
    const sx = (i * 197 + 41) % 960;
    const sy = (i * 113 + 29) % 540;
    const sr = (i % 3) * 0.6 + 0.6;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Border frame
  ctx.strokeStyle = "rgba(125,211,255,0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 912, 492);

  // Typography
  ctx.fillStyle = "#7dd3ff";
  ctx.font = "600 18px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("VIDYA × SPACE · COSMIC VOYAGE RECORD", 60, 82);

  ctx.fillStyle = "#eef2ff";
  ctx.font = "700 44px system-ui, -apple-system, sans-serif";
  ctx.fillText(getPilotRank(score, total), 60, 158);

  ctx.fillStyle = "#ffb37d";
  ctx.font = "700 72px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(`${score} / ${total}`, 60, 272);

  ctx.fillStyle = "#98a4c7";
  ctx.font = "500 22px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    `Cosmic Quiz Score · ${badgeCount} / ${DISCOVERY_CATALOG.length} Objects Discovered`,
    60,
    328,
  );

  ctx.fillStyle = "rgba(238,242,255,0.72)";
  ctx.font = "500 16px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(
    "Solar System → Black Holes → Galaxies → Missions → Cosmic Web",
    60,
    438,
  );
  ctx.fillStyle = "#7dd3ff";
  ctx.fillText("vidyainc.vercel.app/space", 60, 474);

  return canvas;
}

export default function FinaleOverlay({
  discoveredIds,
  onReplay,
}: {
  discoveredIds: string[];
  onReplay: () => void;
}) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [copied, setCopied] = useState(false);

  const answeredCount = Object.keys(answers).length;
  const quizComplete = answeredCount === COSMIC_QUIZ.length;
  const score = COSMIC_QUIZ.reduce(
    (acc, q) => (answers[q.id] === q.answerIdx ? acc + 1 : acc),
    0,
  );

  const handleDownloadCard = () => {
    const canvas = drawScoreCardCanvas(
      score,
      COSMIC_QUIZ.length,
      discoveredIds.length,
    );
    const link = document.createElement("a");
    link.download = `vidya-space-score-${score}-${COSMIC_QUIZ.length}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const handleCopyShare = async () => {
    const text = `I explored VIDYA × SPACE (Solar System -> Black Holes -> Galaxies -> Cosmic Web) — Quiz: ${score}/${COSMIC_QUIZ.length} (${getPilotRank(score, COSMIC_QUIZ.length)}), Discovered ${discoveredIds.length}/${DISCOVERY_CATALOG.length} cosmic objects. https://vidyainc.vercel.app/space`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div
      className={`${styles.interactive} mx-auto flex w-full max-w-4xl flex-col items-center gap-5 pb-16`}
    >
      <div className="text-center">
        <p className={styles.heroKicker}>06 · Large-Scale Cosmic Web</p>
        <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--sp-fg)] sm:text-4xl">
          The Universe Is Connected.
        </h2>
        <p className="mt-1.5 max-w-lg text-[13px] leading-relaxed text-[var(--sp-muted)]">
          Zooming out across billions of light-years reveals galaxies strung
          along vast gravitational filaments.
        </p>
      </div>

      {/* Discovery Badge Summary + Replay */}
      <div
        className={`${styles.glassPanel} flex w-full max-w-3xl flex-wrap items-center justify-between gap-4 rounded-2xl p-5`}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--sp-glass-border)] bg-[var(--sp-pill-active)] text-[var(--sp-accent-2)]">
            <Award size={20} />
          </div>
          <div>
            <div className="text-[14px] font-bold text-[var(--sp-fg)]">
              Discoveries Logged: {discoveredIds.length} /{" "}
              {DISCOVERY_CATALOG.length}
            </div>
            <div className="text-[12px] text-[var(--sp-muted)]">
              Click any planet, black hole, galaxy, or mission to collect every
              badge.
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onReplay}
          className={styles.heroBtn}
        >
          <RotateCcw size={14} />
          <span>Replay journey</span>
        </button>
      </div>

      {/* Short Post-Journey Quiz + Shareable Score Card */}
      <div
        className={`${styles.glassPanel} flex w-full max-w-3xl flex-col gap-4 rounded-2xl p-5 sm:p-6`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className={styles.heroKicker}>Mission Debrief Quiz</p>
            <h3 className="mt-1 text-lg font-bold text-[var(--sp-fg)]">
              Test Your Cosmic Log ({answeredCount}/{COSMIC_QUIZ.length})
            </h3>
          </div>
          {answeredCount > 0 && (
            <button
              type="button"
              onClick={() => setAnswers({})}
              className="rounded-full border border-[var(--sp-glass-border)] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--sp-muted)] hover:text-[var(--sp-fg)]"
            >
              Reset Quiz
            </button>
          )}
        </div>

        <div className="space-y-4">
          {COSMIC_QUIZ.map((q, qi) => {
            const chosen = answers[q.id];
            const isAnswered = chosen !== undefined;
            return (
              <div
                key={q.id}
                className="rounded-xl border border-[var(--sp-glass-border)] p-4"
              >
                <p className="text-[13px] font-semibold text-[var(--sp-fg)]">
                  {qi + 1}. {q.question}
                </p>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {q.options.map((opt, oi) => {
                    const isPicked = chosen === oi;
                    const isRight = q.answerIdx === oi;
                    let pillStyle =
                      "border-[var(--sp-glass-border)] text-[var(--sp-muted)] hover:border-[var(--sp-accent)] hover:text-[var(--sp-fg)]";
                    if (isAnswered) {
                      if (isRight) {
                        pillStyle =
                          "border-[#56c289] bg-[rgba(86,194,137,0.16)] font-semibold text-[var(--sp-fg)]";
                      } else if (isPicked) {
                        pillStyle =
                          "border-[#e66c6c] bg-[rgba(230,108,108,0.16)] text-[var(--sp-fg)]";
                      }
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={isAnswered}
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: oi }))
                        }
                        className={`min-h-[38px] rounded-xl border px-3 py-2 text-left text-[12px] transition-colors ${pillStyle}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {isAnswered && (
                  <p className="mt-2.5 text-[12px] leading-relaxed text-[var(--sp-muted)]">
                    {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Shareable Score Card */}
        {quizComplete && (
          <div className="rounded-2xl border border-[var(--sp-accent)] bg-[var(--sp-pill-active)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className={styles.heroKicker}>
                  Score Card · {getPilotRank(score, COSMIC_QUIZ.length)}
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-[var(--sp-fg)]">
                  {score} / {COSMIC_QUIZ.length} Correct ·{" "}
                  {discoveredIds.length}/{DISCOVERY_CATALOG.length} Badges
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadCard}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--sp-glass-border)] bg-[var(--sp-fg)] px-4 font-mono text-[11px] font-semibold text-[var(--sp-bg)] transition-opacity hover:opacity-90"
                >
                  <Download size={13} />
                  <span>Download Card</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyShare}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--sp-glass-border)] px-4 font-mono text-[11px] text-[var(--sp-fg)] hover:bg-[var(--sp-pill-active)]"
                >
                  {copied ? <Check size={13} /> : <Share2 size={13} />}
                  <span>{copied ? "Copied summary" : "Copy share text"}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
