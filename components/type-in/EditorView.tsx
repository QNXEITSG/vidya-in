"use client";

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AccessoryToolbar } from "./AccessoryToolbar";
import { SpotlightOverlay } from "./SpotlightOverlay";
import { TypewriterCarriage } from "./TypewriterCarriage";
import { Paper } from "./Paper";
import { ArrowLeftIcon, DownloadIcon, ShareIcon } from "./icons";
import { segmentInkText } from "@/lib/type-in/ink";
import { trackEvent } from "@/lib/observability/analytics";
import {
  CHROME,
  cycleValue,
  FONTS,
  getHintColor,
  getInkHex,
  getPageTextStyle,
  INK_ORDER,
  MAX_CHARS,
  PAGE_PADDING_X,
  PAPER_ORDER,
  resolveCanvasFontFamily,
  TACTILE_EASE,
} from "@/lib/type-in/theme";
import { useSize, useVisualViewport } from "@/lib/type-in/useSize";
import { soundEngine } from "@/lib/type-in/soundEngine";
import type {
  FontStyle,
  InkColor,
  Note,
  PaperTint,
  Settings,
} from "@/lib/type-in/types";

interface EditorViewProps {
  note: Note;
  settings: Settings;
  onChangeNote: (note: Note) => void;
  onSaveNote: (note: Note) => boolean;
  onBackHome: (latestNote: Note) => void;
  onToggleLamp: () => void;
  onUpdateSettings: (patch: Partial<Settings>) => void;
  onResetLook: () => void;
}

const TOP_BAR_HEIGHT = 56;

export const EditorView: React.FC<EditorViewProps> = ({
  note,
  settings,
  onChangeNote,
  onSaveNote,
  onBackHome,
  onToggleLamp,
  onUpdateSettings,
  onResetLook,
}) => {
  const [frameRef, frameSize] = useSize<HTMLDivElement>();
  const vv = useVisualViewport();

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mirrorRef = useRef<HTMLDivElement>(null);
  const caretMarkerRef = useRef<HTMLSpanElement>(null);
  const noteRef = useRef<Note>(note);
  noteRef.current = note;

  const [selectionIndex, setSelectionIndex] = useState<number>(note.text.length);
  const [caretPos, setCaretPos] = useState<{ left: number; top: number }>({
    left: PAGE_PADDING_X,
    top: 0,
  });
  const [mirrorHeight, setMirrorHeight] = useState<number>(30);
  const [strikeTick, setStrikeTick] = useState<number>(0);
  const [liveBeamX, setLiveBeamX] = useState<number>(PAGE_PADDING_X);
  const [toolbarCollapsed, setToolbarCollapsed] = useState<boolean>(false);
  const [fontTick, setFontTick] = useState<number>(0);
  const [busyExport, setBusyExport] = useState<boolean>(false);
  const [exportPct, setExportPct] = useState<number>(0);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("saved");
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const fontsApi = typeof document !== "undefined" ? document.fonts : undefined;
    if (!fontsApi) return;

    let cancelled = false;
    const bump = () => {
      if (!cancelled) setFontTick((t) => t + 1);
    };

    void fontsApi.ready.then(bump);
    fontsApi.addEventListener?.("loadingdone", bump);
    return () => {
      cancelled = true;
      fontsApi.removeEventListener?.("loadingdone", bump);
    };
  }, []);

  useEffect(() => {
    const fontsApi = typeof document !== "undefined" ? document.fonts : undefined;
    if (!fontsApi) return;
    const spec = FONTS[note.font];
    const resolved = resolveCanvasFontFamily(note.font);
    void fontsApi.load(`${spec.weight} ${spec.sizePx}px ${resolved}`).then(() => {
      setFontTick((t) => t + 1);
    });
  }, [note.font]);

  const measureCaret = useCallback(() => {
    const marker = caretMarkerRef.current;
    const mirror = mirrorRef.current;
    if (!marker || !mirror) return;
    const left = marker.offsetLeft;
    const top = marker.offsetTop;
    const scrollH = mirror.scrollHeight;
    setCaretPos((prev) =>
      prev.left === left && prev.top === top ? prev : { left, top },
    );
    setMirrorHeight(scrollH);
  }, []);

  useLayoutEffect(() => {
    measureCaret();
  }, [
    note.text,
    note.font,
    selectionIndex,
    frameSize.width,
    fontTick,
    measureCaret,
  ]);

  useEffect(() => {
    setSaveState("saving");
    const timer = window.setTimeout(() => {
      const ok = onSaveNote(noteRef.current);
      setSaveState(ok ? "saved" : "error");
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [note.text, note.font, note.paper, note.ink, onSaveNote]);

  useEffect(() => {
    if (saveState !== "error") return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [saveState]);

  useEffect(() => {
    const onShortcut = (e: KeyboardEvent) => {
      if ((e.altKey || e.ctrlKey) && e.key.toLowerCase() === "l") {
        e.preventDefault();
        onToggleLamp();
      }
    };
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, [onToggleLamp]);

  useEffect(() => {
    const handleSaveNow = () => {
      const ok = onSaveNote(noteRef.current);
      setSaveState(ok ? "saved" : "error");
    };
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        handleSaveNow();
      }
    };
    window.addEventListener("pagehide", handleSaveNow);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("pagehide", handleSaveNow);
      document.removeEventListener("visibilitychange", handleVisibility);
      handleSaveNow();
    };
  }, [onSaveNote]);

  const frameW = frameSize.width || 390;
  const effectiveH = vv.keyboardOpen
    ? Math.min(frameSize.height || vv.height, vv.height)
    : frameSize.height || vv.height || 720;

  const toolbarHeight = toolbarCollapsed ? 42 : 44;
  const toolbarBottom = 12;
  const toolbarTop = effectiveH - toolbarHeight - toolbarBottom;

  const railY = vv.keyboardOpen
    ? Math.max(TOP_BAR_HEIGHT + 54, toolbarTop - 38)
    : Math.round(effectiveH * 0.58);

  const strikerLineY = railY - 34;
  const globalTextY = strikerLineY - caretPos.top;
  const scrolledUp = globalTextY <= TOP_BAR_HEIGHT + 10;
  const paperTopY = scrolledUp ? TOP_BAR_HEIGHT : 0;
  const localTextY = globalTextY - paperTopY;

  const lamp = settings.lamp;
  const inkHex = getInkHex(note.ink, lamp, false);
  const hintColor = getHintColor(note.paper, lamp);
  const textStyle = getPageTextStyle(note.font);
  const hasText = note.text.trim().length > 0;
  const isEmpty = note.text.length === 0;
  const segments = segmentInkText(note.text);

  const syncSelection = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    setSelectionIndex(ta.selectionStart ?? note.text.length);
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const raw = e.target.value;
    const nextText = raw.slice(0, MAX_CHARS);
    const prevText = note.text;

    if (nextText.length > prevText.length) {
      const added = nextText.slice(prevText.length);
      if (added.includes("\n")) {
        soundEngine.playReturn();
      } else if (added === " ") {
        soundEngine.playSpace();
      } else {
        soundEngine.playKey();
      }
      setStrikeTick((t) => t + 1);
    } else if (nextText.length < prevText.length) {
      soundEngine.playKey();
      setStrikeTick((t) => t + 1);
    }

    const caret = Math.min(
      nextText.length,
      e.target.selectionStart ?? nextText.length,
    );
    setSelectionIndex(caret);
    onChangeNote({
      ...note,
      text: nextText,
      updatedAt: Date.now(),
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && note.text.length >= MAX_CHARS) {
      e.preventDefault();
    }
  };

  const handleInsertStamp = (emoji: string) => {
    const ta = textareaRef.current;
    const start = ta ? ta.selectionStart : selectionIndex;
    const end = ta ? ta.selectionEnd : selectionIndex;
    const before = note.text.slice(0, start);
    const after = note.text.slice(end);
    const remaining = MAX_CHARS - (before.length + after.length);
    if (remaining <= 0) return;

    const insertion = emoji.slice(0, remaining);
    const nextText = (before + insertion + after).slice(0, MAX_CHARS);
    const nextCaret = before.length + insertion.length;

    soundEngine.playKey();
    setStrikeTick((t) => t + 1);
    setSelectionIndex(nextCaret);

    onChangeNote({
      ...note,
      text: nextText,
      updatedAt: Date.now(),
    });

    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus({ preventScroll: true });
        textareaRef.current.setSelectionRange(nextCaret, nextCaret);
      }
    });
  };

  const handleDownload = async () => {
    if (!hasText || busyExport) return;
    setBusyExport(true);
    setExportPct(10);
    try {
      const { downloadNoteCard } = await import("@/lib/type-in/exportCard");
      await downloadNoteCard(note, settings, setExportPct);
      trackEvent("export", "/type-in", "type-in");
      showToast("Saved 2x JPG");
    } catch {
      trackEvent("error_shown", "/type-in", "type-in");
      showToast("Export failed — please retry");
    } finally {
      setBusyExport(false);
      setExportPct(0);
    }
  };

  const handleShare = async () => {
    if (!hasText || busyExport) return;
    setBusyExport(true);
    setExportPct(10);
    try {
      const { shareNoteCard } = await import("@/lib/type-in/exportCard");
      const outcome = await shareNoteCard(note, settings, setExportPct);
      trackEvent("export", "/type-in", "type-in");
      if (outcome === "downloaded") {
        showToast("Saved 2x JPG");
      }
    } catch {
      trackEvent("error_shown", "/type-in", "type-in");
      showToast("Share failed — downloaded card instead");
    } finally {
      setBusyExport(false);
      setExportPct(0);
    }
  };

  const handleSelectFont = (nextFont: FontStyle) => {
    onChangeNote({ ...note, font: nextFont, updatedAt: Date.now() });
    onUpdateSettings({ defaultFont: nextFont });
  };

  const handleCyclePaper = () => {
    const nextPaper: PaperTint = cycleValue(PAPER_ORDER, note.paper);
    onChangeNote({ ...note, paper: nextPaper, updatedAt: Date.now() });
    onUpdateSettings({ defaultPaper: nextPaper });
  };

  const handleCycleInk = () => {
    const nextInk: InkColor = cycleValue(INK_ORDER, note.ink);
    onChangeNote({ ...note, ink: nextInk, updatedAt: Date.now() });
    onUpdateSettings({ defaultInk: nextInk });
  };

  const handleResetLook = () => {
    onResetLook();
    onChangeNote({
      ...note,
      font: "typewriter",
      paper: "lavender",
      ink: "charcoal",
      updatedAt: Date.now(),
    });
  };

  const focusEditorIfIdle = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (document.activeElement !== ta) {
      ta.focus({ preventScroll: true });
      const end = note.text.length;
      ta.setSelectionRange(end, end);
      setSelectionIndex(end);
    }
  };

  const safeStart = Math.max(0, Math.min(selectionIndex, note.text.length));
  const beforeCaret = note.text.slice(0, safeStart);
  const afterCaret = note.text.slice(safeStart);

  const topChromeColor = lamp || scrolledUp ? "#E8DCEB" : inkHex;

  return (
    <div
      ref={frameRef}
      className="relative flex w-full flex-col overflow-clip"
      style={{
        height: vv.keyboardOpen ? `${vv.height}px` : "100%",
        backgroundColor: lamp || scrolledUp ? CHROME.lampBackdrop : "transparent",
        transition: "background-color 320ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      <header
        className="relative z-40 flex shrink-0 items-center justify-between pl-16 pr-4 md:pl-20 md:pr-6"
        style={{
          height: `${TOP_BAR_HEIGHT}px`,
          color: topChromeColor,
          transition: "color 260ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <button
          type="button"
          onClick={() => {
            onSaveNote(noteRef.current);
            onBackHome(noteRef.current);
          }}
          aria-label="Back to Home"
          className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-black/5 dark:hover:bg-white/10"
        >
          <ArrowLeftIcon size={20} />
        </button>

        <div
          className="flex items-center gap-2 text-[11px] tracking-[0.06em]"
          style={{ color: topChromeColor }}
          aria-live="polite"
        >
          <span>
            {note.text.length.toLocaleString("en-US")} / {MAX_CHARS.toLocaleString("en-US")}
          </span>
          <span aria-hidden>·</span>
          <span>
            {busyExport
              ? `Exporting ${exportPct}%`
              : saveState === "saving"
                ? "Saving…"
                : saveState === "error"
                  ? "Save failed"
                  : "Saved"}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!hasText || busyExport}
            onClick={handleDownload}
            aria-label="Download JPG"
            title="Download 2x JPG"
            className="flex h-11 w-11 items-center justify-center rounded-full transition-opacity hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-white/10"
          >
            <DownloadIcon size={18} />
          </button>

          <button
            type="button"
            disabled={!hasText || busyExport}
            onClick={handleShare}
            aria-label="Share JPG"
            title="Share 2x JPG"
            className="flex h-11 w-11 items-center justify-center rounded-full transition-opacity hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-white/10"
          >
            <ShareIcon size={18} />
          </button>
        </div>
      </header>

      <div
        className="absolute inset-x-0 bottom-0 overflow-clip"
        onScroll={(e) => {
          if (e.currentTarget.scrollTop !== 0) e.currentTarget.scrollTop = 0;
        }}
        style={{
          top: `${paperTopY}px`,
          transition: "top 320ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        onClick={focusEditorIfIdle}
      >
        <Paper
          paper={note.paper}
          lamp={lamp}
          grain={settings.grain}
          scrolledUp={scrolledUp}
          className="h-full w-full"
        >
          <AnimatePresence>
            {isEmpty && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: TACTILE_EASE }}
                className="pointer-events-none absolute inset-0 z-10"
              >
                <p
                  className="absolute inset-x-9 text-[15px]"
                  style={{
                    top: `${Math.max(76, Math.round(effectiveH * 0.28) - paperTopY)}px`,
                    color: hintColor,
                  }}
                >
                  Need a first line?
                </p>
                <p
                  className="absolute inset-x-9"
                  style={{
                    ...textStyle,
                    paddingLeft: 0,
                    paddingRight: 0,
                    top: `${strikerLineY - paperTopY}px`,
                    color: hintColor,
                    opacity: 0.72,
                  }}
                >
                  Begin here.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div
            animate={{ y: localTextY }}
            transition={{ duration: 0.22, ease: TACTILE_EASE }}
            className="absolute inset-x-0 top-0"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none whitespace-pre-wrap break-words"
              style={{
                ...textStyle,
                color: inkHex,
                overflowWrap: "break-word",
                minHeight: `${Math.max(effectiveH, mirrorHeight + 140)}px`,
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
            </div>

            <textarea
              ref={textareaRef}
              value={note.text}
              onChange={handleTextChange}
              onBlur={() => {
                const ok = onSaveNote(noteRef.current);
                setSaveState(ok ? "saved" : "error");
              }}
              onKeyDown={handleKeyDown}
              onSelect={syncSelection}
              onClick={(e) => {
                e.stopPropagation();
                syncSelection();
              }}
              onKeyUp={syncSelection}
              maxLength={MAX_CHARS}
              spellCheck={false}
              autoCapitalize="sentences"
              aria-label="Typewriter page"
              className="absolute inset-0 z-20 w-full resize-none overflow-hidden whitespace-pre-wrap break-words border-0 bg-transparent outline-none"
              style={{
                ...textStyle,
                color: "transparent",
                caretColor: getInkHex(note.ink, lamp, lamp),
                overflowWrap: "break-word",
                height: `${Math.max(effectiveH, mirrorHeight + 140)}px`,
              }}
            />
          </motion.div>

          <SpotlightOverlay
            active={lamp}
            beamX={liveBeamX}
            beamY={railY - paperTopY + 6}
            text={note.text}
            font={note.font}
            ink={note.ink}
            textTranslateY={localTextY}
          />

          <div
            ref={mirrorRef}
            aria-hidden="true"
            className="pointer-events-none invisible absolute inset-x-0 top-0 whitespace-pre-wrap break-words"
            style={{
              ...textStyle,
              overflowWrap: "break-word",
            }}
          >
            <span>{beforeCaret}</span>
            <span ref={caretMarkerRef} className="inline">
              {"\u200B"}
            </span>
            <span>{afterCaret}</span>
          </div>
        </Paper>
      </div>

      <div
        className="pointer-events-none absolute inset-x-0 z-30"
        style={{
          top: `${railY}px`,
          transition: "top 260ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <TypewriterCarriage
          targetX={caretPos.left}
          containerWidth={frameW}
          lamp={lamp}
          strikeTick={strikeTick}
          onLiveXChange={setLiveBeamX}
        />
      </div>

      <div
        className="pointer-events-none absolute inset-x-0 z-40"
        style={{ bottom: `${toolbarBottom}px` }}
      >
        <AccessoryToolbar
          font={note.font}
          paper={note.paper}
          ink={note.ink}
          settings={settings}
          canSave={hasText}
          onSaveToBox={() => {
            onSaveNote(noteRef.current);
            showToast("Saved to box");
          }}
          onInsertStamp={handleInsertStamp}
          onSelectFont={handleSelectFont}
          onCyclePaper={handleCyclePaper}
          onCycleInk={handleCycleInk}
          onToggleLamp={onToggleLamp}
          onUpdateSettings={onUpdateSettings}
          onResetLook={handleResetLook}
          onCollapsedChange={setToolbarCollapsed}
        />
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.22, ease: TACTILE_EASE }}
            className="pointer-events-none absolute left-1/2 top-14 z-50 -translate-x-1/2 whitespace-nowrap rounded-full px-4 py-1.5 text-[12px] font-bold tracking-[0.06em] shadow-lg"
            style={{
              backgroundColor: lamp ? "#FFF6FF" : "#1F1B24",
              color: lamp ? "#0D0B0F" : "#FFFFFF",
            }}
            role="status"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
