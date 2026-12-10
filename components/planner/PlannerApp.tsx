"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Calendar,
  Check,
  ClipboardCopy,
  Download,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  annotateMilestones,
  explainPlanValidation,
  fallbackPlan,
  planToIcs,
  planTotalHours,
  type Plan,
  type PlanMilestone,
} from "@/lib/planner/generate";
import {
  readVersionedStorage,
  safeJsonParse,
  safeLocalGet,
  writeVersionedStorage,
} from "@/lib/storage";
import { trackEvent } from "@/lib/observability/analytics";

type SavedPlanEntry = {
  id: string;
  updatedAt: number;
  goal: string;
  deadline: string;
  hoursPerDay: number;
  plan: Plan;
  source: "ai" | "fallback";
  done: Record<string, boolean>;
};

type PlannerStoreV2 = {
  activeId: string | null;
  entries: SavedPlanEntry[];
};

const STORAGE_KEY_V2 = "vidya-planner-v2";
const LEGACY_KEY_V1 = "vidya-planner-v1";

function isoInDays(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

function taskKey(mi: number, ti: number) {
  return `m${mi}:t${ti}`;
}

function toMarkdown(
  plan: Plan,
  source: "ai" | "fallback",
  done: Record<string, boolean>,
): string {
  const lines: string[] = [
    `# Plan: ${plan.goal}`,
    "",
    `- Deadline: ${plan.deadline}`,
    `- Time available: ${plan.hoursPerDay} h/day`,
    `- Total estimated: ${planTotalHours(plan)} h`,
    `- Mode: ${source === "ai" ? "AI plan" : "Offline fallback plan"} (PLANNER by VIDYA)`,
    "",
  ];
  plan.milestones.forEach((m: PlanMilestone, mi) => {
    lines.push(`## ${mi + 1}. ${m.name}`);
    if (m.targetDate) lines.push(`- Target date: ${m.targetDate}`);
    if (m.dependsOn) lines.push(`- Depends on: ${m.dependsOn}`);
    m.tasks.forEach((t, ti) => {
      lines.push(`- [${done[taskKey(mi, ti)] ? "x" : " "}] ${t.title} (${t.hours} h)`);
    });
    lines.push("");
  });
  return lines.join("\n");
}

function safeDownload(filename: string, content: string, mime: string) {
  try {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  } catch {
    // unsupported download environment
  }
}

export default function PlannerApp() {
  const [goal, setGoal] = useState("");
  const [deadline, setDeadline] = useState("");
  const [hoursPerDay, setHoursPerDay] = useState("2");

  const [entries, setEntries] = useState<SavedPlanEntry[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [source, setSource] = useState<"ai" | "fallback">("fallback");
  const [done, setDone] = useState<Record<string, boolean>>({});

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [ready, setReady] = useState(false);

  // Add/edit inline helpers
  const [newTaskDrafts, setNewTaskDrafts] = useState<Record<number, string>>({});
  const [newMilestoneName, setNewMilestoneName] = useState("");
  const [editingTask, setEditingTask] = useState<{ mi: number; ti: number; title: string; hours: string } | null>(null);
  const [dragItem, setDragItem] = useState<{ kind: "milestone"; mi: number } | { kind: "task"; mi: number; ti: number } | null>(null);

  useEffect(() => {
    const store = readVersionedStorage<PlannerStoreV2>({
      key: STORAGE_KEY_V2,
      currentVersion: 2,
      fallback: { activeId: null, entries: [] },
      migrate: (raw) => {
        if (!raw || typeof raw !== "object") return null;
        const obj = raw as Record<string, unknown>;
        if (Array.isArray(obj.entries)) {
          return {
            activeId: typeof obj.activeId === "string" ? obj.activeId : null,
            entries: obj.entries as SavedPlanEntry[],
          };
        }
        return null;
      },
      legacyKeys: [
        () => {
          const obj = safeJsonParse<Record<string, unknown>>(safeLocalGet(LEGACY_KEY_V1));
          const v1Plan = obj?.plan as Plan | undefined;
          if (!v1Plan?.milestones?.length) return null;
          const id = `plan-${Date.now()}`;
          return {
            activeId: id,
            entries: [
              {
                id,
                updatedAt: Date.now(),
                goal: typeof obj?.goal === "string" ? obj.goal : v1Plan.goal,
                deadline: typeof obj?.deadline === "string" ? obj.deadline : v1Plan.deadline,
                hoursPerDay: typeof obj?.hoursPerDay === "number" ? obj.hoursPerDay : v1Plan.hoursPerDay,
                plan: annotateMilestones(v1Plan),
                source: obj?.source === "ai" ? "ai" : "fallback",
                done: (obj?.done as Record<string, boolean>) ?? {},
              },
            ],
          };
        },
      ],
    });

    setEntries(store.entries);
    const active = store.entries.find((e) => e.id === store.activeId) ?? store.entries[0] ?? null;
    if (active) {
      setActiveId(active.id);
      setGoal(active.goal);
      setDeadline(active.deadline >= isoInDays(0) ? active.deadline : isoInDays(14));
      setHoursPerDay(String(active.hoursPerDay));
      setPlan(annotateMilestones(active.plan));
      setSource(active.source);
      setDone(active.done ?? {});
    } else {
      setDeadline(isoInDays(14));
    }
    setReady(true);
  }, []);

  const persistStore = useCallback(
    (nextEntries: SavedPlanEntry[], nextActiveId: string | null) => {
      writeVersionedStorage<PlannerStoreV2>(STORAGE_KEY_V2, 2, {
        activeId: nextActiveId,
        entries: nextEntries.slice(0, 12),
      });
    },
    [],
  );

  const saveCurrentEntry = useCallback(
    (
      nextPlan: Plan,
      nextSource: "ai" | "fallback",
      nextDone: Record<string, boolean>,
      targetId?: string,
    ) => {
      const id = targetId || activeId || `plan-${Date.now()}`;
      const entry: SavedPlanEntry = {
        id,
        updatedAt: Date.now(),
        goal: nextPlan.goal,
        deadline: nextPlan.deadline,
        hoursPerDay: nextPlan.hoursPerDay,
        plan: nextPlan,
        source: nextSource,
        done: nextDone,
      };
      setActiveId(id);
      setEntries((prev) => {
        const rest = prev.filter((e) => e.id !== id);
        const next = [entry, ...rest].slice(0, 12);
        persistStore(next, id);
        return next;
      });
    },
    [activeId, persistStore],
  );

  const inlineError = useMemo(() => {
    if (!goal.trim() && !plan) return null;
    if (!goal.trim()) return null;
    return explainPlanValidation({
      goal,
      deadline,
      hoursPerDay: Number(hoursPerDay),
    });
  }, [goal, deadline, hoursPerDay, plan]);

  async function generate() {
    const validationErr = explainPlanValidation({
      goal,
      deadline,
      hoursPerDay: Number(hoursPerDay),
    });
    if (validationErr) {
      trackEvent("error_shown", "/planner", "planner");
      setError(validationErr);
      return;
    }
    if (loading) return;
    setLoading(true);
    setError(null);

    const input = {
      goal: goal.trim(),
      deadline,
      hoursPerDay: Math.round(Number(hoursPerDay) * 2) / 2,
    };

    try {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        const local = fallbackPlan(input);
        setPlan(local);
        setSource("fallback");
        setDone({});
        saveCurrentEntry(local, "fallback", {}, `plan-${Date.now()}`);
        return;
      }

      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = (await res.json().catch(() => null)) as
        | { plan?: Plan; source?: "ai" | "fallback"; error?: string }
        | null;
      if (res.ok && data?.plan?.milestones?.length) {
        const annotated = annotateMilestones(data.plan);
        const nextSource = data.source ?? "fallback";
        setPlan(annotated);
        setSource(nextSource);
        setDone({});
        saveCurrentEntry(annotated, nextSource, {}, `plan-${Date.now()}`);
        trackEvent("plan_created", "/planner", "planner");
      } else {
        const local = fallbackPlan(input);
        setPlan(local);
        setSource("fallback");
        setDone({});
        saveCurrentEntry(local, "fallback", {}, `plan-${Date.now()}`);
        trackEvent("plan_created", "/planner", "planner");
      }
    } catch {
      const local = fallbackPlan(input);
      setPlan(local);
      setSource("fallback");
      setDone({});
      saveCurrentEntry(local, "fallback", {}, `plan-${Date.now()}`);
      trackEvent("plan_created", "/planner", "planner");
    } finally {
      setLoading(false);
    }
  }

  function loadSavedPlan(entry: SavedPlanEntry) {
    setActiveId(entry.id);
    setGoal(entry.goal);
    setDeadline(entry.deadline);
    setHoursPerDay(String(entry.hoursPerDay));
    const annotated = annotateMilestones(entry.plan);
    setPlan(annotated);
    setSource(entry.source);
    setDone(entry.done ?? {});
    persistStore(entries, entry.id);
    setError(null);
  }

  function deleteSavedPlan(id: string) {
    const next = entries.filter((e) => e.id !== id);
    setEntries(next);
    if (activeId === id) {
      const nextActive = next[0] ?? null;
      if (nextActive) {
        loadSavedPlan(nextActive);
      } else {
        setActiveId(null);
        setPlan(null);
        setDone({});
        persistStore([], null);
      }
    } else {
      persistStore(next, activeId);
    }
  }

  function updatePlanAndDone(nextPlan: Plan, nextDone: Record<string, boolean>) {
    const annotated = annotateMilestones(nextPlan);
    setPlan(annotated);
    setDone(nextDone);
    saveCurrentEntry(annotated, source, nextDone);
  }

  function toggle(mi: number, ti: number) {
    if (!plan) return;
    const key = taskKey(mi, ti);
    const nextDone = { ...done, [key]: !done[key] };
    setDone(nextDone);
    saveCurrentEntry(plan, source, nextDone);
  }

  function moveMilestone(from: number, dir: -1 | 1) {
    if (!plan) return;
    const to = from + dir;
    if (to < 0 || to >= plan.milestones.length) return;
    const nextMilestones = [...plan.milestones];
    const [moved] = nextMilestones.splice(from, 1);
    nextMilestones.splice(to, 0, moved);
    updatePlanAndDone({ ...plan, milestones: nextMilestones }, {});
  }

  function moveTask(mi: number, from: number, dir: -1 | 1) {
    if (!plan) return;
    const m = plan.milestones[mi];
    if (!m) return;
    const to = from + dir;
    if (to < 0 || to >= m.tasks.length) return;
    const nextTasks = [...m.tasks];
    const [moved] = nextTasks.splice(from, 1);
    nextTasks.splice(to, 0, moved);
    const nextMilestones = plan.milestones.map((item, idx) =>
      idx === mi ? { ...item, tasks: nextTasks } : item,
    );
    updatePlanAndDone({ ...plan, milestones: nextMilestones }, done);
  }

  function addTask(mi: number) {
    if (!plan) return;
    const title = (newTaskDrafts[mi] || "").trim();
    if (!title) return;
    const nextMilestones = plan.milestones.map((m, idx) =>
      idx === mi ? { ...m, tasks: [...m.tasks, { title, hours: 1 }] } : m,
    );
    setNewTaskDrafts((prev) => ({ ...prev, [mi]: "" }));
    updatePlanAndDone({ ...plan, milestones: nextMilestones }, done);
  }

  function deleteTask(mi: number, ti: number) {
    if (!plan) return;
    const m = plan.milestones[mi];
    if (!m || m.tasks.length <= 1) return;
    const nextMilestones = plan.milestones.map((item, idx) =>
      idx === mi ? { ...item, tasks: item.tasks.filter((_, i) => i !== ti) } : item,
    );
    updatePlanAndDone({ ...plan, milestones: nextMilestones }, done);
  }

  function saveEditedTask() {
    if (!plan || !editingTask) return;
    const title = editingTask.title.trim();
    const hrs = Math.max(0.5, Math.min(40, Math.round(Number(editingTask.hours) * 2) / 2 || 1));
    if (!title) return;
    const nextMilestones = plan.milestones.map((m, mi) =>
      mi === editingTask.mi
        ? {
            ...m,
            tasks: m.tasks.map((t, ti) =>
              ti === editingTask.ti ? { ...t, title, hours: hrs } : t,
            ),
          }
        : m,
    );
    setEditingTask(null);
    updatePlanAndDone({ ...plan, milestones: nextMilestones }, done);
  }

  function addMilestone() {
    if (!plan) return;
    const name = newMilestoneName.trim();
    if (!name) return;
    const nextMilestones = [
      ...plan.milestones,
      { name, tasks: [{ title: `Complete ${name}`, hours: 2 }] },
    ];
    setNewMilestoneName("");
    updatePlanAndDone({ ...plan, milestones: nextMilestones }, done);
  }

  function reset() {
    setPlan(null);
    setActiveId(null);
    setDone({});
    setGoal("");
    setError(null);
    persistStore(entries, null);
  }

  async function copyText() {
    if (!plan) return;
    try {
      await navigator.clipboard.writeText(toMarkdown(plan, source, done));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable
    }
  }

  function downloadMd() {
    if (!plan) return;
    trackEvent("export", "/planner", "planner");
    safeDownload("plan.md", toMarkdown(plan, source, done), "text/markdown");
  }

  function downloadIcs() {
    if (!plan) return;
    trackEvent("export", "/planner", "planner");
    const tz =
      typeof Intl !== "undefined"
        ? Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata"
        : "Asia/Kolkata";
    safeDownload("plan.ics", planToIcs(plan, tz), "text/calendar;charset=utf-8");
  }

  const progress = useMemo(() => {
    if (!plan) return { done: 0, total: 0, pct: 0 };
    let d = 0;
    let total = 0;
    plan.milestones.forEach((m, mi) =>
      m.tasks.forEach((_, ti) => {
        total += 1;
        if (done[taskKey(mi, ti)]) d += 1;
      }),
    );
    return { done: d, total, pct: total ? Math.round((d / total) * 100) : 0 };
  }, [plan, done]);

  return (
    <section className="px-6 pb-16 pt-20 md:px-12 md:py-20">
      <div className="mx-auto max-w-2xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-text-s">
          Goal Decomposition · Local Storage
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-charcoal md:text-4xl">
          PLANNER
        </h1>
        <div aria-hidden className="mt-3 h-px w-16 bg-saffron" />

        {/* Input form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void generate();
          }}
          noValidate
          className="mt-8 space-y-3"
        >
          <div>
            <label
              htmlFor="planner-goal"
              className="text-xs font-semibold uppercase tracking-[0.12em] text-text-s"
            >
              Your goal
            </label>
            <textarea
              id="planner-goal"
              value={goal}
              onChange={(e) => {
                setGoal(e.target.value);
                setError(null);
              }}
              maxLength={300}
              rows={2}
              placeholder="e.g. Launch my portfolio website"
              aria-describedby={inlineError ? "planner-inline-err" : undefined}
              className="mt-1 w-full resize-none rounded-2xl border border-brdr bg-card px-4 py-3 text-[15px] text-charcoal outline-none transition-colors duration-150 placeholder:text-text-s focus:border-sage"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="planner-deadline"
                className="text-xs font-semibold uppercase tracking-[0.12em] text-text-s"
              >
                Deadline
              </label>
              <input
                id="planner-deadline"
                type="date"
                value={deadline}
                min={isoInDays(0)}
                onChange={(e) => {
                  setDeadline(e.target.value);
                  setError(null);
                }}
                className="mt-1 h-11 w-full rounded-full border border-brdr bg-card px-4 text-[15px] text-charcoal outline-none transition-colors duration-150 focus:border-sage md:h-10"
              />
            </div>
            <div>
              <label
                htmlFor="planner-hours"
                className="text-xs font-semibold uppercase tracking-[0.12em] text-text-s"
              >
                Hours per day (0.5 – 16)
              </label>
              <input
                id="planner-hours"
                type="number"
                min={0.5}
                max={16}
                step={0.5}
                value={hoursPerDay}
                onChange={(e) => {
                  setHoursPerDay(e.target.value);
                  setError(null);
                }}
                className="mt-1 h-11 w-full rounded-full border border-brdr bg-card px-4 text-[15px] text-charcoal outline-none transition-colors duration-150 focus:border-sage md:h-10"
              />
            </div>
          </div>

          {inlineError && (
            <p
              id="planner-inline-err"
              role="alert"
              className="rounded-xl border border-brdr bg-[var(--err-bg)] px-3.5 py-2 text-xs font-medium text-[var(--err-text)]"
            >
              {inlineError}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full sm:w-auto"
          >
            {loading ? "Planning…" : plan ? "Replan" : "Generate plan"}
            <ArrowRight size={15} className="ml-1.5" />
          </button>
        </form>

        {error && !inlineError && (
          <div role="alert" className="step-in mt-6 rounded-2xl border border-brdr bg-[var(--err-bg)] p-5">
            <p className="text-[15px] text-[var(--err-text)]">{error}</p>
          </div>
        )}

        {/* Plan */}
        {plan && (
          <section aria-live="polite" className="step-in mt-10">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-full bg-cream px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-charcoal">
                {source === "ai" ? "AI plan" : "Offline fallback plan"}
              </span>
              <span className="text-[13px] text-text-s">
                {planTotalHours(plan)} h total · deadline {plan.deadline}
              </span>
              <div className="ml-auto flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={copyText}
                  className="flex h-9 items-center gap-1.5 rounded-full border border-brdr px-3 text-[13px] text-charcoal transition-colors duration-150 hover:bg-surf2"
                >
                  <ClipboardCopy size={14} />
                  {copied ? "Copied" : "Copy text"}
                </button>
                <button
                  type="button"
                  onClick={downloadMd}
                  className="flex h-9 items-center gap-1.5 rounded-full border border-brdr px-3 text-[13px] text-charcoal transition-colors duration-150 hover:bg-surf2"
                >
                  <Download size={14} />
                  .md
                </button>
                <button
                  type="button"
                  onClick={downloadIcs}
                  className="flex h-9 items-center gap-1.5 rounded-full border border-brdr px-3 text-[13px] text-charcoal transition-colors duration-150 hover:bg-surf2"
                >
                  <Calendar size={14} />
                  .ics
                </button>
              </div>
            </div>

            {/* Progress */}
            <div className="mt-4">
              <div className="flex items-center justify-between text-[13px] text-text-s">
                <span>
                  {progress.done} of {progress.total} tasks done
                </span>
                <span>{progress.pct}%</span>
              </div>
              <div
                className="mt-1 h-2 overflow-hidden rounded-full bg-surf2"
                role="progressbar"
                aria-valuenow={progress.pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Plan progress"
              >
                <div
                  className="h-full rounded-full bg-sage transition-all duration-300"
                  style={{ width: `${progress.pct}%` }}
                />
              </div>
            </div>

            {/* Milestones */}
            <div className="mt-6 space-y-4">
              {plan.milestones.map((m, mi) => {
                const mHours = m.tasks.reduce((s, t) => s + t.hours, 0);
                return (
                  <div
                    key={`${mi}-${m.name}`}
                    draggable
                    onDragStart={() => setDragItem({ kind: "milestone", mi })}
                    onDragOver={(e) => {
                      if (dragItem?.kind === "milestone" && dragItem.mi !== mi) {
                        e.preventDefault();
                      }
                    }}
                    onDrop={() => {
                      if (dragItem?.kind === "milestone" && dragItem.mi !== mi) {
                        const from = dragItem.mi;
                        const nextMilestones = [...plan.milestones];
                        const [moved] = nextMilestones.splice(from, 1);
                        nextMilestones.splice(mi, 0, moved);
                        updatePlanAndDone({ ...plan, milestones: nextMilestones }, {});
                      }
                      setDragItem(null);
                    }}
                    className="rounded-2xl border border-brdr bg-card p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h2 className="text-[15px] font-bold text-charcoal">
                          {mi + 1}. {m.name}
                        </h2>
                        <p className="mt-0.5 text-xs text-text-s">
                          {mHours} h
                          {m.targetDate ? ` · target ${m.targetDate}` : ""}
                          {m.dependsOn ? ` · depends on ${m.dependsOn}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveMilestone(mi, -1)}
                          disabled={mi === 0}
                          aria-label={`Move milestone ${m.name} up`}
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-brdr text-charcoal hover:bg-surf2 disabled:opacity-35"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveMilestone(mi, 1)}
                          disabled={mi === plan.milestones.length - 1}
                          aria-label={`Move milestone ${m.name} down`}
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-brdr text-charcoal hover:bg-surf2 disabled:opacity-35"
                        >
                          <ArrowDown size={13} />
                        </button>
                      </div>
                    </div>

                    <ul className="mt-3 space-y-2">
                      {m.tasks.map((t, ti) => {
                        const key = taskKey(mi, ti);
                        const checked = !!done[key];
                        const isEditing =
                          editingTask?.mi === mi && editingTask?.ti === ti;

                        if (isEditing && editingTask) {
                          return (
                            <li key={ti} className="flex flex-wrap items-center gap-2 rounded-lg bg-surf2 p-2">
                              <input
                                value={editingTask.title}
                                onChange={(e) =>
                                  setEditingTask({ ...editingTask, title: e.target.value })
                                }
                                aria-label="Edit task title"
                                className="h-9 min-w-0 flex-1 rounded-lg border border-brdr bg-card px-2.5 text-sm text-charcoal"
                              />
                              <input
                                type="number"
                                min={0.5}
                                max={40}
                                step={0.5}
                                value={editingTask.hours}
                                onChange={(e) =>
                                  setEditingTask({ ...editingTask, hours: e.target.value })
                                }
                                aria-label="Edit task hours"
                                className="h-9 w-20 rounded-lg border border-brdr bg-card px-2 text-sm text-charcoal"
                              />
                              <button
                                type="button"
                                onClick={saveEditedTask}
                                className="rounded-lg bg-sage px-2.5 py-1.5 text-xs font-semibold text-white"
                              >
                                <Check size={13} />
                              </button>
                            </li>
                          );
                        }

                        return (
                          <li
                            key={ti}
                            draggable
                            onDragStart={(e) => {
                              e.stopPropagation();
                              setDragItem({ kind: "task", mi, ti });
                            }}
                            onDragOver={(e) => {
                              if (
                                dragItem?.kind === "task" &&
                                dragItem.mi === mi &&
                                dragItem.ti !== ti
                              ) {
                                e.preventDefault();
                                e.stopPropagation();
                              }
                            }}
                            onDrop={(e) => {
                              e.stopPropagation();
                              if (
                                dragItem?.kind === "task" &&
                                dragItem.mi === mi &&
                                dragItem.ti !== ti
                              ) {
                                const nextTasks = [...m.tasks];
                                const [moved] = nextTasks.splice(dragItem.ti, 1);
                                nextTasks.splice(ti, 0, moved);
                                const nextMilestones = plan.milestones.map((item, idx) =>
                                  idx === mi ? { ...item, tasks: nextTasks } : item,
                                );
                                updatePlanAndDone({ ...plan, milestones: nextMilestones }, done);
                              }
                              setDragItem(null);
                            }}
                            className="flex items-start justify-between gap-2 text-[14px] leading-relaxed"
                          >
                            <label className="flex flex-1 cursor-pointer items-start gap-3">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggle(mi, ti)}
                                className="mt-1 h-4 w-4 shrink-0 accent-[var(--sage)]"
                              />
                              <span className={checked ? "text-text-s line-through" : "text-charcoal"}>
                                {t.title}
                                <span className="ml-2 whitespace-nowrap text-[12px] text-text-s">
                                  {t.hours} h
                                </span>
                              </span>
                            </label>
                            <div className="flex shrink-0 items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => moveTask(mi, ti, -1)}
                                disabled={ti === 0}
                                aria-label={`Move task ${t.title} up`}
                                className="rounded p-1 text-text-s hover:bg-surf2 hover:text-charcoal disabled:opacity-30"
                              >
                                <ArrowUp size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveTask(mi, ti, 1)}
                                disabled={ti === m.tasks.length - 1}
                                aria-label={`Move task ${t.title} down`}
                                className="rounded p-1 text-text-s hover:bg-surf2 hover:text-charcoal disabled:opacity-30"
                              >
                                <ArrowDown size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingTask({
                                    mi,
                                    ti,
                                    title: t.title,
                                    hours: String(t.hours),
                                  })
                                }
                                aria-label={`Edit task ${t.title}`}
                                className="rounded p-1 text-text-s hover:bg-surf2 hover:text-charcoal"
                              >
                                <Pencil size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteTask(mi, ti)}
                                disabled={m.tasks.length <= 1}
                                aria-label={`Delete task ${t.title}`}
                                className="rounded p-1 text-text-s hover:bg-surf2 hover:text-danger disabled:opacity-30"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>

                    {/* Inline add task */}
                    <div className="mt-3 flex gap-2 border-t border-brdr pt-3">
                      <input
                        value={newTaskDrafts[mi] || ""}
                        onChange={(e) =>
                          setNewTaskDrafts((prev) => ({ ...prev, [mi]: e.target.value }))
                        }
                        placeholder="Add a task to this milestone…"
                        aria-label={`New task for ${m.name}`}
                        className="h-9 min-w-0 flex-1 rounded-full border border-brdr bg-bg px-3 text-xs text-charcoal placeholder:text-text-s focus:border-sage focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => addTask(mi)}
                        disabled={!(newTaskDrafts[mi] || "").trim()}
                        className="inline-flex h-9 items-center gap-1 rounded-full border border-brdr px-3 text-xs font-semibold text-charcoal hover:bg-surf2 disabled:opacity-40"
                      >
                        <Plus size={12} /> Add task
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Add milestone */}
              <div className="flex gap-2 rounded-2xl border border-dashed border-brdr bg-card p-4">
                <input
                  value={newMilestoneName}
                  onChange={(e) => setNewMilestoneName(e.target.value)}
                  placeholder="Add a milestone…"
                  aria-label="New milestone name"
                  className="h-9 min-w-0 flex-1 rounded-full border border-brdr bg-bg px-3 text-xs text-charcoal placeholder:text-text-s focus:border-sage focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addMilestone}
                  disabled={!newMilestoneName.trim()}
                  className="inline-flex h-9 items-center gap-1 rounded-full border border-brdr px-3 text-xs font-semibold text-charcoal hover:bg-surf2 disabled:opacity-40"
                >
                  <Plus size={12} /> Add milestone
                </button>
              </div>
            </div>

            <div className="mt-6 text-center">
              <button type="button" onClick={reset} className="btn-ghost">
                <RotateCcw size={15} className="mr-1.5" />
                New plan
              </button>
            </div>
          </section>
        )}

        {/* Saved plans */}
        {entries.length > 0 && (
          <section
            aria-label="Saved plans"
            className="mt-10 rounded-2xl border border-brdr bg-card p-5"
          >
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-text-s">
              Saved plans ({entries.length})
            </h2>
            <ul className="mt-3 space-y-2">
              {entries.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brdr bg-bg px-3 py-2 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => loadSavedPlan(entry)}
                    className="min-w-0 flex-1 text-left font-medium text-charcoal hover:text-sage"
                  >
                    <span className="block truncate">{entry.goal}</span>
                    <span className="text-[11px] text-text-s">
                      Deadline {entry.deadline} · {entry.hoursPerDay} h/day
                      {entry.id === activeId ? " · Active" : ""}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSavedPlan(entry.id)}
                    aria-label={`Delete saved plan ${entry.goal}`}
                    className="rounded-full p-1.5 text-text-s hover:bg-surf2 hover:text-danger"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="mt-12 border-t border-brdr pt-6 text-[13px] text-text-s">
          A project by VIDYA. Plans are saved locally in versioned browser storage — no data
          leaves your device unless you request an AI plan.{" "}
          {!ready && <span className="sr-only">loading saved plan</span>}
        </p>
      </div>
    </section>
  );
}
