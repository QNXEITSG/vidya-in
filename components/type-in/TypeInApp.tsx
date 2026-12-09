"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { EditorView } from "./EditorView";
import { HomeView } from "./HomeView";
import { StudioView } from "./StudioView";
import { CompassIcon, TrayIcon } from "./icons";
import {
  clearAllNotes,
  createNoteId,
  deleteNote,
  loadNotes,
  loadSettings,
  renameNote,
  resetSettings,
  restoreNote,
  saveSettings,
  upsertNote,
} from "@/lib/type-in/storage";
import { useToast } from "@/components/ui/Toast";
import {
  CHROME,
  DEFAULT_SETTINGS,
  TACTILE_EASE,
  getBorderColor,
  getHintColor,
  getInkHex,
  getPaperBg,
} from "@/lib/type-in/theme";
import { soundEngine } from "@/lib/type-in/soundEngine";
import type { Note, Screen, Settings } from "@/lib/type-in/types";

function createFreshNote(settings: Settings): Note {
  const now = Date.now();
  return {
    id: createNoteId(),
    text: "",
    font: settings.defaultFont,
    paper: settings.defaultPaper,
    ink: settings.defaultInk,
    createdAt: now,
    updatedAt: now,
  };
}

export default function TypeInApp() {
  const { showToast } = useToast();
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [notes, setNotes] = useState<Note[]>([]);
  const [screen, setScreen] = useState<Screen>("home");
  const [activeNote, setActiveNote] = useState<Note>(() =>
    createFreshNote(DEFAULT_SETTINGS),
  );

  // Hydrate persisted notes & settings on client mount without SSR mismatch
  useEffect(() => {
    const loadedSettings = loadSettings();
    const loadedNotes = loadNotes();
    setSettings(loadedSettings);
    setNotes(loadedNotes);
    setActiveNote(createFreshNote(loadedSettings));
  }, []);

  useEffect(() => {
    soundEngine.setEnabled(settings.sound);
    soundEngine.setVolume(settings.soundVolume ?? 0.7);
  }, [settings.sound, settings.soundVolume]);

  const handleUpdateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const handleToggleLamp = useCallback(() => {
    soundEngine.playLampToggle();
    setSettings((prev) => {
      const next = { ...prev, lamp: !prev.lamp };
      saveSettings(next);
      return next;
    });
  }, []);

  const handleResetSettings = useCallback(() => {
    const fresh = resetSettings();
    setSettings(fresh);
  }, []);

  const handleNewPage = useCallback(() => {
    setActiveNote(createFreshNote(settings));
    setScreen("editor");
  }, [settings]);

  const handleOpenNote = useCallback((note: Note) => {
    setActiveNote(note);
    setScreen("editor");
  }, []);

  const handleSaveNote = useCallback((note: Note): boolean => {
    const res = upsertNote(note);
    setNotes(res.notes);
    return res.writeResult.ok;
  }, []);

  const handleRenameNote = useCallback((id: string, title: string) => {
    setNotes(renameNote(id, title));
  }, []);

  const handleDeleteNote = useCallback(
    (id: string) => {
      const target = notes.find((n) => n.id === id);
      const nextNotes = deleteNote(id);
      setNotes(nextNotes);
      if (target) {
        showToast({
          message: "Saved page deleted.",
          actionLabel: "Undo",
          onAction: () => {
            setNotes(restoreNote(target));
          },
        });
      }
    },
    [notes, showToast],
  );

  const handleEraseAllNotes = useCallback(() => {
    const nextNotes = clearAllNotes();
    setNotes(nextNotes);
  }, []);

  const lamp = settings.lamp;
  const inkHex = getInkHex(settings.defaultInk, lamp, false);
  const hintColor = getHintColor(settings.defaultPaper, lamp);
  const borderColor = getBorderColor(settings.defaultPaper, lamp);
  const paperBg = getPaperBg(settings.defaultPaper, lamp);

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="h-safe-screen flex w-full items-center justify-center font-typewriter antialiased transition-colors duration-300"
        style={{
          backgroundColor: lamp ? CHROME.lampBackdrop : "#17151A",
        }}
      >
        <div
          className="relative flex h-full w-full max-w-[430px] flex-col overflow-hidden sm:my-4 sm:h-[calc(100dvh-2rem)] sm:max-h-[860px] sm:rounded-[32px] sm:shadow-2xl"
          style={{
            backgroundColor: lamp ? CHROME.lampBackdrop : paperBg,
            border: `1px solid ${lamp ? "rgba(255, 246, 255, 0.08)" : "rgba(255, 255, 255, 0.14)"}`,
          }}
        >
          <div className="relative flex-1 overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              {screen === "home" && (
                <motion.div
                  key="home"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2, ease: TACTILE_EASE }}
                  className="h-full w-full"
                >
                  <HomeView
                    notes={notes}
                    settings={settings}
                    onNewPage={handleNewPage}
                    onOpenNote={handleOpenNote}
                    onRenameNote={handleRenameNote}
                    onDeleteNote={handleDeleteNote}
                  />
                </motion.div>
              )}

              {screen === "studio" && (
                <motion.div
                  key="studio"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2, ease: TACTILE_EASE }}
                  className="h-full w-full"
                >
                  <StudioView
                    settings={settings}
                    noteCount={notes.length}
                    onUpdateSettings={handleUpdateSettings}
                    onToggleLamp={handleToggleLamp}
                    onResetSettings={handleResetSettings}
                    onEraseAllNotes={handleEraseAllNotes}
                  />
                </motion.div>
              )}

              {screen === "editor" && (
                <motion.div
                  key="editor"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 12 }}
                  transition={{ duration: 0.24, ease: TACTILE_EASE }}
                  className="h-full w-full"
                >
                  <EditorView
                    note={activeNote}
                    settings={settings}
                    onChangeNote={setActiveNote}
                    onSaveNote={handleSaveNote}
                    onBackHome={(latest) => {
                      handleSaveNote(latest);
                      setScreen("home");
                    }}
                    onToggleLamp={handleToggleLamp}
                    onUpdateSettings={handleUpdateSettings}
                    onResetLook={handleResetSettings}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {screen !== "editor" && (
            <nav
              aria-label="TYPE.IN navigation"
              className="relative z-20 flex h-[60px] shrink-0 items-center justify-around border-t px-6"
              style={{
                backgroundColor: paperBg,
                borderColor,
                transition:
                  "background-color 320ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              <button
                type="button"
                onClick={() => setScreen("home")}
                aria-current={screen === "home" ? "page" : undefined}
                className="flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 transition-opacity"
                style={{
                  color: inkHex,
                  opacity: screen === "home" ? 1 : 0.8,
                }}
              >
                <TrayIcon size={20} strokeWidth={screen === "home" ? 2 : 1.65} />
                <span className="text-[11px] font-bold uppercase tracking-[0.14em]">
                  Home
                </span>
              </button>

              <button
                type="button"
                onClick={() => setScreen("studio")}
                aria-current={screen === "studio" ? "page" : undefined}
                className="flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 transition-opacity"
                style={{
                  color: inkHex,
                  opacity: screen === "studio" ? 1 : 0.8,
                }}
              >
                <CompassIcon
                  size={20}
                  strokeWidth={screen === "studio" ? 2 : 1.65}
                />
                <span className="text-[11px] font-bold uppercase tracking-[0.14em]">
                  Studio
                </span>
              </button>
            </nav>
          )}
        </div>
      </div>
    </MotionConfig>
  );
}
