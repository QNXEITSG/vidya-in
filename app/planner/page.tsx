import type { Metadata } from "next";
import PlannerApp from "@/components/planner/PlannerApp";
import JsonLd from "@/components/JsonLd";
import { buildBreadcrumbJsonLd, buildWebAppJsonLd } from "@/lib/jsonld";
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
  return (
    <>
      <JsonLd
        data={[
          buildWebAppJsonLd({
            name: "PLANNER",
            description:
              "Goal breakdown planner with milestones, local persistence, Markdown export, and RFC 5545 ICS calendar export.",
            path: "/planner",
            applicationCategory: "ProductivityApplication",
          }),
          buildBreadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "PLANNER", path: "/planner" },
          ]),
        ]}
      />
      <PlannerApp />
    </>
  );
}
