"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { TypewriterCarriage } from "./TypewriterCarriage";
import { Paper } from "./Paper";
import { CloseIcon, PlusIcon, TrashIcon } from "./icons";
import { segmentInkText } from "@/lib/type-in/ink";
import {
  FONTS,
  TACTILE_EASE,
  getBorderColor,
  getHintColor,
  getInkHex,
  getPaperBg,
} from "@/lib/type-in/theme";
import { useSize } from "@/lib/type-in/useSize";
import type { Note, Settings } from "@/lib/type-in/types";

interface HomeViewProps {
  notes: Note[];
  settings: Settings;
  onNewPage: () => void;
  onOpenNote: (note: Note) => void;
  onRenameNote: (id: string, title: string) => void;
  onDeleteNote: (id: string) => void;
}

function formatNoteDate(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(timestamp));
  } catch {
    return "";
  }
}

export const HomeView: React.FC<HomeViewProps> = ({
  notes,
  settings,
  onNewPage,
  onOpenNote,
  onRenameNote,
  onDeleteNote,
}) => {
  const [containerRef, size] = useSize<HTMLDivElement>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");

  const lamp = settings.lamp;
  const inkHex = getInkHex(settings.defaultInk, lamp, false);
  const hintColor = getHintColor(settings.defaultPaper, lamp);
  const borderColor = getBorderColor(settings.defaultPaper, lamp);
  const width = size.width || 390;
  const latestNote = notes[0] ?? null;

  const handleDeleteTap = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    onDeleteNote(id);
    if (notes.length <= 1) {
      setDrawerOpen(false);
    }
  };

  const handleExportAll = () => {
    if (notes.length === 0) return;
    const content = notes
      .map((n, i) => `# ${n.title || `Page ${i + 1}`}\n\n${n.text}\n`)
      .join("\n---\n\n");
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "type-in-saved-pages.md";
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const renderPreviewText = (note: Note, maxLines = 3) => {
    const fontSpec = FONTS[note.font];
    const noteInk = getInkHex(note.ink, lamp, false);
    const segments = segmentInkText(note.text);
    return (
      <p
        className="overflow-hidden whitespace-pre-wrap break-words text-left"
        style={{
          fontFamily: fontSpec.family,
          fontSize: `${fontSpec.sizePx}px`,
          fontWeight: fontSpec.weight,
          lineHeight: `${fontSpec.lineHeightPx}px`,
          color: noteInk,
          display: "-webkit-box",
          WebkitLineClamp: maxLines,
          WebkitBoxOrient: "vertical",
        }}
      >
        {segments.map((seg, i) =>
          seg.isEmoji ? (
            <span key={i} className="ink-emoji">
              {seg.value}
            </span>
          ) : (
            <React.Fragment key={i}>{seg.value}</React.Fragment>
          ),
        )}
      </p>
    );
  };

  return (
    <div
      ref={containerRef}
      className="relative flex h-full w-full flex-col overflow-hidden"
    >
      <Paper
        paper={settings.defaultPaper}
        lamp={lamp}
        grain={settings.grain}
        className="flex flex-1 flex-col"
      >
        <header className="relative z-10 pl-[72px] pr-6 pt-5 md:pl-20 md:pr-6 md:pt-5">
          <h1
            className="text-[22px] font-bold uppercase tracking-[0.24em]"
            style={{ color: inkHex }}
          >
            TYPE.IN
          </h1>
          <p className="mt-1 text-[13px]" style={{ color: hintColor }}>
            A blank page is waiting.
          </p>
        </header>

        <button
          type="button"
          onClick={onNewPage}
          aria-label="Open a blank page"
          className="relative z-10 flex w-full flex-1 cursor-pointer flex-col items-center justify-center focus-visible:outline-none"
        >
          <div className="mb-2 flex flex-col items-center">
            <span
              className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-black/5 dark:hover:bg-white/5"
              style={{ color: inkHex }}
              aria-hidden="true"
            >
              <PlusIcon size={22} strokeWidth={1.7} />
            </span>
          </div>

          <div className="w-full">
            <TypewriterCarriage
              targetX={width / 2}
              containerWidth={width}
              lamp={lamp}
            />
          </div>
        </button>

        {latestNote ? (
          <div className="relative z-10 px-6 pb-5">
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setDrawerOpen(true);
              }}
              className="group relative mx-auto block min-h-[44px] w-full max-w-[330px] text-left focus-visible:outline-none"
              aria-label={`Open saved pages (${notes.length})`}
            >
              {notes.length > 1 && (
                <div
                  aria-hidden="true"
                  className="ease-tactile absolute inset-0 rounded-2xl transition-transform duration-300 group-hover:-rotate-3"
                  style={{
                    transform: "rotate(-3.2deg) translateY(3px)",
                    backgroundColor: getPaperBg(
                      notes[1]?.paper ?? latestNote.paper,
                      lamp,
                    ),
                    border: `1px solid ${borderColor}`,
                    boxShadow: lamp
                      ? "0 6px 18px rgba(0, 0, 0, 0.5)"
                      : "0 6px 18px rgba(31, 27, 36, 0.1)",
                  }}
                />
              )}

              <motion.div
                whileHover={{ y: -2, rotate: 0.6 }}
                whileTap={{ scale: 0.985 }}
                transition={{ duration: 0.24, ease: TACTILE_EASE }}
                className="relative rounded-2xl p-4"
                style={{
                  transform: "rotate(1.4deg)",
                  backgroundColor: getPaperBg(latestNote.paper, lamp),
                  border: `1px solid ${borderColor}`,
                  boxShadow: lamp
                    ? "0 10px 26px rgba(0, 0, 0, 0.62)"
                    : "0 10px 26px rgba(31, 27, 36, 0.14)",
                }}
              >
                <div
                  className="mb-1.5 flex items-center justify-between text-[11px] uppercase tracking-[0.14em]"
                  style={{ color: hintColor }}
                >
                  <span>Latest Page</span>
                  <span>
                    {notes.length} {notes.length === 1 ? "page" : "pages"}
                  </span>
                </div>
                {renderPreviewText(latestNote, 2)}
              </motion.div>
            </button>
          </div>
        ) : (
          <div className="relative z-10 px-6 pb-5 text-center">
            <p className="text-xs" style={{ color: hintColor }}>
              No saved pages yet — start typing above.
            </p>
          </div>
        )}
      </Paper>

      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => {
              setDrawerOpen(false);
            }}
            className="absolute inset-0 z-40 flex items-end bg-black/45 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.32, ease: TACTILE_EASE }}
              onClick={(e) => {
                e.stopPropagation();
              }}
              className="flex max-h-[78%] w-full flex-col rounded-t-[28px] px-5 pb-5 pt-4 shadow-2xl"
              style={{
                backgroundColor: lamp ? "#1A161D" : "#FAF6FB",
                color: lamp ? "#E8DCEB" : "#1F1B24",
                borderTop: `1px solid ${borderColor}`,
              }}
            >
              <div
                className="mx-auto mb-3 h-1 w-10 rounded-full opacity-25"
                style={{ backgroundColor: "currentColor" }}
              />
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[14px] font-bold uppercase tracking-[0.18em]">
                    Saved Pages
                  </h2>
                  <p className="text-[12px]" style={{ color: hintColor }}>
                    {notes.length} {notes.length === 1 ? "page" : "pages"} in box
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {notes.length > 0 && (
                    <button
                      type="button"
                      onClick={handleExportAll}
                      className="min-h-[36px] rounded-full border px-3 text-[11px] font-bold uppercase tracking-[0.08em]"
                      style={{ borderColor, color: inkHex }}
                    >
                      Export all
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
                    aria-label="Close drawer"
                  >
                    <CloseIcon size={17} />
                  </button>
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto pr-0.5">
                {notes.map((note) => {
                  const cardBg = getPaperBg(note.paper, lamp);
                  const cardHint = getHintColor(note.paper, lamp);
                  const cardBorder = getBorderColor(note.paper, lamp);
                  const isEditing = editingId === note.id;

                  return (
                    <div
                      key={note.id}
                      className="rounded-2xl p-4"
                      style={{
                        backgroundColor: cardBg,
                        border: `1px solid ${cardBorder}`,
                      }}
                    >
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px]" style={{ color: cardHint }}>
                          {note.title ? `${note.title} · ` : ""}
                          {formatNoteDate(note.updatedAt)} ·{" "}
                          {FONTS[note.font].label}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(note.id);
                              setDraftTitle(note.title || "");
                            }}
                            className="min-h-[34px] rounded-full border px-2.5 text-[10px] font-bold uppercase"
                            style={{ borderColor: cardBorder, color: cardHint }}
                          >
                            Rename
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteTap(e, note.id)}
                            aria-label="Delete page"
                            className="flex min-h-[34px] items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em]"
                            style={{
                              backgroundColor: lamp
                                ? "rgba(255, 255, 255, 0.08)"
                                : "rgba(31, 27, 36, 0.07)",
                              color: cardHint,
                            }}
                          >
                            <TrashIcon size={13} />
                          </button>
                        </div>
                      </div>

                      {isEditing ? (
                        <div className="mb-2 flex items-center gap-2">
                          <input
                            type="text"
                            aria-label="Rename page"
                            value={draftTitle}
                            onChange={(e) => setDraftTitle(e.target.value)}
                            placeholder="Page title"
                            className="h-9 flex-1 rounded-lg border px-2.5 text-xs"
                            style={{
                              backgroundColor: lamp ? "#1A161D" : "#FFFFFF",
                              borderColor: cardBorder,
                              color: inkHex,
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              onRenameNote(note.id, draftTitle);
                              setEditingId(null);
                            }}
                            className="min-h-[36px] rounded-full border px-3 text-[11px] font-bold"
                            style={{ borderColor: cardBorder, color: inkHex }}
                          >
                            Save
                          </button>
                        </div>
                      ) : null}

                      <button
                        type="button"
                        onClick={() => {
                          setDrawerOpen(false);
                          onOpenNote(note);
                        }}
                        className="block w-full text-left"
                      >
                        {renderPreviewText(note, 3)}
                      </button>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
