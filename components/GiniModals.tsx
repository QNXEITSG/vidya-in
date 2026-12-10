"use client";

import Link from "next/link";
import { Pencil, Trash2, Upload } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { ProgressBar } from "@/components/ui/Feedback";
import { COPY } from "@/data/copy";

export type GiniMemoryFact = { category: string; topic: string; value: string };
export type GiniLocalDoc = { id: string; name: string; bytes: number; text: string };

export default function GiniModals({
  memoryModalOpen,
  setMemoryModalOpen,
  memoryFacts,
  editingIndex,
  setEditingIndex,
  editingValue,
  setEditingValue,
  userId,
  onSaveFacts,
  onDeleteAllMemory,
  docsModalOpen,
  setDocsModalOpen,
  localDocsCount,
  docProgress,
  docError,
  localDocs,
  onUploadDoc,
  onRemoveDoc,
}: {
  memoryModalOpen: boolean;
  setMemoryModalOpen: (open: boolean) => void;
  memoryFacts: GiniMemoryFact[];
  editingIndex: number | null;
  setEditingIndex: (idx: number | null) => void;
  editingValue: string;
  setEditingValue: (val: string) => void;
  userId: string;
  onSaveFacts: (uid: string, nextFacts: GiniMemoryFact[]) => void;
  onDeleteAllMemory: () => void;
  docsModalOpen: boolean;
  setDocsModalOpen: (open: boolean) => void;
  localDocsCount: number;
  docProgress: number | null;
  docError: string | null;
  localDocs: GiniLocalDoc[];
  onUploadDoc: (files: FileList | null) => Promise<void>;
  onRemoveDoc: (id: string) => void;
}) {
  return (
    <>
      <Dialog
        open={memoryModalOpen}
        onClose={() => {
          setEditingIndex(null);
          setMemoryModalOpen(false);
        }}
        title="GINI Memory"
        description={`${COPY.gini.privacyStatement} Edit or remove facts below.`}
      >
        <div className="space-y-4">
          {memoryFacts.length === 0 ? (
            <p className="rounded-lg border border-brdr bg-bg p-4 text-sm text-text-s">
              No saved facts yet. Tell GINI{" "}
              <code className="font-mono text-charcoal">
                remember my favorite editor is Neovim
              </code>{" "}
              during an online session.
            </p>
          ) : (
            <ul className="max-h-72 space-y-2 overflow-y-auto">
              {memoryFacts.map((fact, idx) => (
                <li
                  key={`${fact.category}-${fact.topic}-${idx}`}
                  className="rounded-lg border border-brdr bg-bg p-3 text-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-sage">
                        {fact.category} · {fact.topic}
                      </span>
                      {editingIndex === idx ? (
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            type="text"
                            aria-label={`Edit value for ${fact.topic}`}
                            value={editingValue}
                            onChange={(e) => setEditingValue(e.target.value)}
                            className="h-9 flex-1 rounded-md border border-brdr bg-surf2 px-2.5 text-sm text-charcoal"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const next = memoryFacts.map((f, i) =>
                                i === idx
                                  ? { ...f, value: editingValue.trim() || f.value }
                                  : f,
                              );
                              onSaveFacts(userId, next);
                              setEditingIndex(null);
                            }}
                            className="rounded-full bg-sage px-3 py-1 font-mono text-xs font-semibold text-white"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <p className="mt-1 break-words text-charcoal">{fact.value}</p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Edit ${fact.topic}`}
                        onClick={() => {
                          setEditingIndex(idx);
                          setEditingValue(fact.value);
                        }}
                        className="grid h-8 w-8 place-items-center rounded-full border border-brdr text-text-s hover:text-charcoal"
                      >
                        <Pencil size={12} aria-hidden />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${fact.topic}`}
                        onClick={() => {
                          const next = memoryFacts.filter((_, i) => i !== idx);
                          onSaveFacts(userId, next);
                        }}
                        className="grid h-8 w-8 place-items-center rounded-full border border-brdr text-text-s hover:border-danger hover:text-danger"
                      >
                        <Trash2 size={12} aria-hidden />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-brdr pt-4">
            <Link
              href="/privacy"
              className="text-xs text-text-s underline underline-offset-4 hover:text-charcoal"
            >
              Read Privacy Policy
            </Link>
            <button
              type="button"
              onClick={onDeleteAllMemory}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#A05252] px-4 font-mono text-xs font-semibold text-white hover:opacity-90"
            >
              <Trash2 size={12} aria-hidden />
              <span>Delete all memory</span>
            </button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={docsModalOpen}
        onClose={() => setDocsModalOpen(false)}
        title="GINI Documents"
        description="Attach up to 5 plain-text files (.txt, .md, .csv, .json, max 256 KB each) for this session, or query local server documents."
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-brdr bg-bg p-3 text-xs text-text-s">
            <p>
              <strong className="text-charcoal">Where it is stored:</strong> Session uploads
              stay in browser memory for this tab only and clear when you remove them or close the
              tab. Self-hosted documents on your local backend ({localDocsCount} indexed) stay on
              your machine.{" "}
              <Link href="/privacy" className="underline underline-offset-4">
                Privacy details
              </Link>
              .
            </p>
          </div>

          <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-brdr bg-bg px-4 py-3 text-sm font-medium text-charcoal hover:border-sage">
            <Upload size={15} aria-hidden />
            <span>Upload UTF-8 document (.txt, .md, .csv, .json)</span>
            <input
              type="file"
              accept=".txt,.md,.csv,.json,text/plain,text/markdown,text/csv,application/json"
              className="sr-only"
              onChange={(e) => {
                void onUploadDoc(e.target.files);
                e.target.value = "";
              }}
            />
          </label>

          {docProgress !== null && <ProgressBar value={docProgress} label="Reading document" />}

          {docError && (
            <p role="alert" className="text-xs text-[#E8A9A9]">
              {docError}
            </p>
          )}

          {localDocs.length === 0 ? (
            <p className="text-xs text-text-s">No session documents attached yet.</p>
          ) : (
            <ul className="space-y-2">
              {localDocs.map((doc) => (
                <li
                  key={doc.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-brdr bg-bg px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono font-semibold text-charcoal">{doc.name}</p>
                    <p className="text-text-s">{(doc.bytes / 1024).toFixed(1)} KB</p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${doc.name}`}
                    onClick={() => onRemoveDoc(doc.id)}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-brdr text-text-s hover:border-danger hover:text-danger"
                  >
                    <Trash2 size={12} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Dialog>
    </>
  );
}
