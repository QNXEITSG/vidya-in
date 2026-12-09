/**
 * PLANNER core — plan types, strict validation, milestone schedule metadata,
 * RFC 5545 ICS calendar export, and deterministic rule-based fallback.
 */

export type PlanTask = { title: string; hours: number; done?: boolean };
export type PlanMilestone = {
  name: string;
  dependsOn?: string | null;
  targetDate?: string;
  tasks: PlanTask[];
};
export type Plan = {
  goal: string;
  deadline: string;
  hoursPerDay: number;
  milestones: PlanMilestone[];
};

export type PlanInput = { goal: string; deadline: string; hoursPerDay: number };

const roundHalf = (n: number) => Math.round(n * 2) / 2;

export function daysUntil(deadline: string): number {
  const end = new Date(`${deadline}T23:59:59`).getTime();
  if (Number.isNaN(end)) return 0;
  return Math.ceil((end - Date.now()) / 86_400_000);
}

/** Human-friendly inline validation message, or null when the schedule is feasible. */
export function explainPlanValidation(raw: {
  goal: string;
  deadline: string;
  hoursPerDay: number;
}): string | null {
  const g = (raw.goal || "").trim();
  if (g.length < 3) return "Describe your goal in at least 3 characters.";
  if (g.length > 300) return "Keep the goal under 300 characters.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw.deadline || "")) {
    return "Pick a valid deadline date (YYYY-MM-DD).";
  }
  const days = daysUntil(raw.deadline);
  if (days < 1) {
    return "Impossible schedule: the deadline is in the past. Choose today or a future date.";
  }
  if (days > 1095) {
    return "Deadlines must be within 3 years (1,095 days) so milestones stay concrete.";
  }
  if (!Number.isFinite(raw.hoursPerDay) || raw.hoursPerDay < 0.5) {
    return "Set at least 0.5 hours per day so tasks can fit real work sessions.";
  }
  if (raw.hoursPerDay > 16) {
    return "Impossible schedule: daily hours cannot exceed 16 hours per day.";
  }
  if (days * raw.hoursPerDay < 1) {
    return "Impossible schedule: fewer than 1 total hour fits before your deadline. Extend the deadline or increase daily hours.";
  }
  return null;
}

/** Strict input validation for /api/plan. Returns null on anything invalid. */
export function validatePlanInput(raw: unknown): PlanInput | null {
  if (!raw || typeof raw !== "object") return null;
  const { goal, deadline, hoursPerDay } = raw as Record<string, unknown>;
  if (typeof goal !== "string") return null;
  const g = goal.trim();
  if (g.length < 3 || g.length > 300) return null;
  if (typeof deadline !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return null;
  const days = daysUntil(deadline);
  if (days < 1 || days > 1095) return null;
  if (typeof hoursPerDay !== "number" || !Number.isFinite(hoursPerDay)) return null;
  if (hoursPerDay < 0.5 || hoursPerDay > 16) return null;
  return { goal: g, deadline, hoursPerDay: roundHalf(hoursPerDay) };
}

export function planTotalHours(plan: Plan): number {
  return roundHalf(
    plan.milestones.reduce(
      (sum, m) => sum + m.tasks.reduce((s, t) => s + t.hours, 0),
      0,
    ),
  );
}

/** Populate sequential dependencies and target dates based on milestone share of total hours. */
export function annotateMilestones(plan: Plan): Plan {
  const totalDays = Math.max(1, daysUntil(plan.deadline));
  const totalHours = Math.max(0.5, planTotalHours(plan));
  const nowMs = Date.now();
  let cumulativeHours = 0;

  const milestones = plan.milestones.map((m, idx) => {
    const mHours = m.tasks.reduce((s, t) => s + t.hours, 0);
    cumulativeHours += mHours;
    const ratio = Math.min(1, cumulativeHours / totalHours);
    const dayOffset = Math.max(1, Math.round(totalDays * ratio));
    const computedDate = new Date(nowMs + dayOffset * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const targetDate =
      idx === plan.milestones.length - 1
        ? plan.deadline
        : m.targetDate ?? (computedDate <= plan.deadline ? computedDate : plan.deadline);

    return {
      ...m,
      dependsOn: m.dependsOn !== undefined ? m.dependsOn : idx > 0 ? plan.milestones[idx - 1].name : null,
      targetDate,
    };
  });

  return { ...plan, milestones };
}

/** Strict plan validation — applied to rule-based and LLM responses. */
export function validatePlan(raw: unknown, input: PlanInput): Plan | null {
  if (!raw || typeof raw !== "object") return null;
  const milestonesRaw = (raw as { milestones?: unknown }).milestones;
  if (!Array.isArray(milestonesRaw) || milestonesRaw.length < 1 || milestonesRaw.length > 8) {
    return null;
  }
  const milestones: PlanMilestone[] = [];
  for (const m of milestonesRaw) {
    if (!m || typeof m !== "object") return null;
    const name = (m as { name?: unknown }).name;
    const tasksRaw = (m as { tasks?: unknown }).tasks;
    if (typeof name !== "string" || name.trim().length < 1 || name.trim().length > 80) return null;
    if (!Array.isArray(tasksRaw) || tasksRaw.length < 1 || tasksRaw.length > 10) return null;
    const tasks: PlanTask[] = [];
    for (const t of tasksRaw) {
      if (!t || typeof t !== "object") return null;
      const title = (t as { title?: unknown }).title;
      const hours = (t as { hours?: unknown }).hours;
      if (typeof title !== "string" || title.trim().length < 1 || title.trim().length > 140) return null;
      if (typeof hours !== "number" || !Number.isFinite(hours) || hours < 0.5 || hours > 40) return null;
      tasks.push({ title: title.trim(), hours: roundHalf(hours) });
    }
    milestones.push({ name: name.trim(), tasks });
  }
  return annotateMilestones({
    goal: input.goal,
    deadline: input.deadline,
    hoursPerDay: input.hoursPerDay,
    milestones,
  });
}

/** Rule-based fallback plan scaled to the available budget. */
export function fallbackPlan(input: PlanInput): Plan {
  const days = Math.max(1, daysUntil(input.deadline));
  const budget = roundHalf(days * input.hoursPerDay);

  const phases: { name: string; share: number; tasks: [string, string] }[] = [
    {
      name: "Plan & Scope",
      share: 0.1,
      tasks: [
        `Define what "done" looks like for: ${input.goal}`,
        "Break the goal into concrete outcomes and priorities",
      ],
    },
    {
      name: "Research & Prepare",
      share: 0.2,
      tasks: [
        "Collect references, tools and materials",
        "Draft the first working approach",
      ],
    },
    {
      name: "Build the Core",
      share: 0.4,
      tasks: [
        "Build the main part of the work",
        "Assemble the pieces into a complete first version",
      ],
    },
    {
      name: "Review & Improve",
      share: 0.2,
      tasks: [
        "Test the result against the goal and fix the gaps",
        "Refine quality, details and consistency",
      ],
    },
    {
      name: "Finalize & Deliver",
      share: 0.1,
      tasks: [
        "Final checks and cleanup",
        "Deliver, document and note what to do differently next time",
      ],
    },
  ];

  const milestones: PlanMilestone[] = phases.map((p, idx) => {
    const phaseHours = Math.max(1, roundHalf(budget * p.share));
    const per = Math.max(0.5, roundHalf(phaseHours / p.tasks.length));
    return {
      name: p.name,
      dependsOn: idx > 0 ? phases[idx - 1].name : null,
      tasks: p.tasks.map((title) => ({ title, hours: per })),
    };
  });

  return annotateMilestones({
    goal: input.goal,
    deadline: input.deadline,
    hoursPerDay: input.hoursPerDay,
    milestones,
  });
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function formatIcsLocalDateTime(dateStr: string, hour: number, minute: number): string {
  const clean = dateStr.replace(/-/g, "");
  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  return `${clean}T${hh}${mm}00`;
}

/** Generate a valid RFC 5545 ICS calendar with milestone events in the user's timezone. */
export function planToIcs(plan: Plan, timezone = "Asia/Kolkata"): string {
  const annotated = annotateMilestones(plan);
  const nowUtc = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const tz = /^[A-Za-z_/+0-9-]+$/.test(timezone) ? timezone : "UTC";

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//VIDYA//PLANNER//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(annotated.goal)}`,
    `X-WR-TIMEZONE:${tz}`,
  ];

  annotated.milestones.forEach((m, idx) => {
    const date = m.targetDate || annotated.deadline;
    const mHours = Math.min(8, Math.max(1, m.tasks.reduce((s, t) => s + t.hours, 0)));
    const startHour = 9;
    const totalMinutes = Math.round(mHours * 60);
    const endHour = Math.min(23, startHour + Math.floor(totalMinutes / 60));
    const endMin = endHour === 23 ? 59 : totalMinutes % 60;

    const descParts = [
      `Goal: ${annotated.goal}`,
      ...(m.dependsOn ? [`Depends on: ${m.dependsOn}`] : []),
      "Tasks:",
      ...m.tasks.map((t) => `- ${t.title} (${t.hours} h)`),
    ];

    lines.push("BEGIN:VEVENT");
    lines.push(`UID:vidya-planner-${date}-${idx + 1}@vidya`);
    lines.push(`DTSTAMP:${nowUtc}`);
    lines.push(`DTSTART;TZID=${tz}:${formatIcsLocalDateTime(date, startHour, 0)}`);
    lines.push(`DTEND;TZID=${tz}:${formatIcsLocalDateTime(date, endHour, endMin)}`);
    lines.push(`SUMMARY:${escapeIcsText(`${idx + 1}. ${m.name} — ${annotated.goal}`)}`);
    lines.push(`DESCRIPTION:${escapeIcsText(descParts.join("\n"))}`);
    lines.push("END:VEVENT");
  });

  lines.push("END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
}
