import { describe, expect, it } from "vitest";
import {
  annotateMilestones,
  daysUntil,
  explainPlanValidation,
  fallbackPlan,
  planToIcs,
  planTotalHours,
  validatePlan,
  validatePlanInput,
} from "./generate";

const futureDate = (days: number) => {
  const d = new Date(Date.now() + days * 86_400_000);
  return d.toISOString().slice(0, 10);
};

const goodInput = { goal: "Launch my portfolio website", deadline: futureDate(21), hoursPerDay: 2 };

describe("validatePlanInput", () => {
  it("accepts a valid input", () => {
    expect(validatePlanInput(goodInput)).toEqual(goodInput);
  });

  it("rounds hoursPerDay to halves", () => {
    expect(validatePlanInput({ ...goodInput, hoursPerDay: 2.3 })?.hoursPerDay).toBe(2.5);
  });

  it("rejects goals that are too short or too long", () => {
    expect(validatePlanInput({ ...goodInput, goal: "ab" })).toBeNull();
    expect(validatePlanInput({ ...goodInput, goal: "x".repeat(301) })).toBeNull();
  });

  it("rejects past deadlines and dates beyond 3 years", () => {
    expect(validatePlanInput({ ...goodInput, deadline: futureDate(-1) })).toBeNull();
    expect(validatePlanInput({ ...goodInput, deadline: futureDate(1200) })).toBeNull();
  });

  it("rejects malformed dates and hour values", () => {
    expect(validatePlanInput({ ...goodInput, deadline: "21/07/2026" })).toBeNull();
    expect(validatePlanInput({ ...goodInput, hoursPerDay: 0 })).toBeNull();
    expect(validatePlanInput({ ...goodInput, hoursPerDay: 20 })).toBeNull();
    expect(validatePlanInput({ ...goodInput, hoursPerDay: "2" })).toBeNull();
  });

  it("rejects non-objects", () => {
    expect(validatePlanInput(null)).toBeNull();
    expect(validatePlanInput("goal")).toBeNull();
  });
});

describe("fallbackPlan", () => {
  it("produces five milestones with two tasks each", () => {
    const plan = fallbackPlan(goodInput);
    expect(plan.milestones).toHaveLength(5);
    for (const m of plan.milestones) expect(m.tasks).toHaveLength(2);
  });

  it("mentions the goal in the first task", () => {
    const plan = fallbackPlan(goodInput);
    expect(plan.milestones[0].tasks[0].title).toContain("Launch my portfolio website");
  });

  it("stays within a reasonable share of the available budget", () => {
    const plan = fallbackPlan(goodInput); // 21 days × 2h = 42h budget
    const total = planTotalHours(plan);
    expect(total).toBeGreaterThan(0);
    expect(total).toBeLessThanOrEqual(42 + 5); // small rounding slack per phase
  });

  it("uses at least one day when the deadline is tomorrow", () => {
    const plan = fallbackPlan({ ...goodInput, deadline: futureDate(1) });
    const total = planTotalHours(plan);
    expect(total).toBeGreaterThanOrEqual(5); // 5 phases × ≥1h
  });

  it("passes its own validation", () => {
    expect(validatePlan(fallbackPlan(goodInput), goodInput)).not.toBeNull();
  });
});

describe("validatePlan", () => {
  const okPlan = {
    milestones: [
      {
        name: "Phase 1",
        tasks: [
          { title: "Task A", hours: 3 },
          { title: "Task B", hours: 2.5 },
        ],
      },
    ],
  };

  it("accepts a well-formed plan and binds it to the input", () => {
    const plan = validatePlan(okPlan, goodInput);
    expect(plan?.goal).toBe(goodInput.goal);
    expect(plan?.milestones[0].tasks[1].hours).toBe(2.5);
  });

  it("rejects structural violations", () => {
    expect(validatePlan({}, goodInput)).toBeNull();
    expect(validatePlan({ milestones: [] }, goodInput)).toBeNull();
    expect(validatePlan({ milestones: new Array(9).fill(okPlan.milestones[0]) }, goodInput)).toBeNull();
    expect(validatePlan({ milestones: [{ name: "", tasks: [{ title: "t", hours: 1 }] }] }, goodInput)).toBeNull();
    expect(validatePlan({ milestones: [{ name: "M", tasks: [] }] }, goodInput)).toBeNull();
    expect(validatePlan({ milestones: [{ name: "M", tasks: [{ title: "t", hours: 100 }] }] }, goodInput)).toBeNull();
    expect(validatePlan({ milestones: [{ name: "M", tasks: [{ title: "t", hours: "3" }] }] }, goodInput)).toBeNull();
  });
});

describe("daysUntil", () => {
  it("counts days until a future date (deadline is end-of-day)", () => {
    expect(daysUntil(futureDate(10))).toBeGreaterThanOrEqual(10);
    expect(daysUntil(futureDate(10))).toBeLessThanOrEqual(11);
  });

  it("returns 0 for malformed dates", () => {
    expect(daysUntil("not-a-date")).toBe(0);
  });
});

describe("explainPlanValidation & planToIcs", () => {
  it("explains impossible schedules cleanly", () => {
    expect(
      explainPlanValidation({ goal: "Ship site", deadline: futureDate(-2), hoursPerDay: 2 }),
    ).toMatch(/past/i);
    expect(
      explainPlanValidation({ goal: "Ship site", deadline: futureDate(0), hoursPerDay: 0.5 }),
    ).toMatch(/fewer than 1 total hour/i);
    expect(explainPlanValidation(goodInput)).toBeNull();
  });

  it("annotates dependencies and target dates and generates valid RFC5545 ICS", () => {
    const plan = annotateMilestones(fallbackPlan(goodInput));
    expect(plan.milestones[0].dependsOn).toBeNull();
    expect(plan.milestones[1].dependsOn).toBe(plan.milestones[0].name);
    expect(plan.milestones[4].targetDate).toBe(goodInput.deadline);

    const ics = planToIcs(plan, "Asia/Kolkata");
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("X-WR-TIMEZONE:Asia/Kolkata");
    expect(ics).toContain("DTSTART;TZID=Asia/Kolkata:");
    expect((ics.match(/BEGIN:VEVENT/g) || []).length).toBe(5);
    expect((ics.match(/END:VEVENT/g) || []).length).toBe(5);
  });
});
