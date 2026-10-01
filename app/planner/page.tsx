import type { Metadata } from "next";
import PlannerApp from "@/components/planner/PlannerApp";

export const metadata: Metadata = {
  title: "PLANNER — Strategic Planning",
  description:
    "Turn a goal, a deadline and your available time into an ordered plan with milestones, tasks and hour estimates — checkable, exportable, saved in your browser.",
};

export default function PlannerPage() {
  return <PlannerApp />;
}
