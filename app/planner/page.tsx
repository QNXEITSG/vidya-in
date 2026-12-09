import type { Metadata } from "next";
import PlannerApp from "@/components/planner/PlannerApp";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "PLANNER — Structured Goal Roadmaps | VIDYA",
  description:
    "Turn any goal, deadline, and daily hour budget into ordered milestones and checkable tasks saved privately in your browser.",
  path: "/planner",
  ogImage: "/og/planner.png",
  ogAlt: "PLANNER structured goal roadmap preview",
});

export default function PlannerPage() {
  return <PlannerApp />;
}
