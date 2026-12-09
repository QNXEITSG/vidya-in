import { APPS } from "./apps";

export type FooterLink = { label: string; url: string };
export type FooterColumn = { title: string; links: FooterLink[] };

export const FOOTER_COLUMNS: FooterColumn[] = [
  {
    title: "VIDYA",
    links: [
      { label: "Home", url: "/" },
      { label: "GINI", url: "/gini" },
      { label: "VIDYA × SPACE", url: "/space" },
      { label: "VIDYA Lab", url: "/lab" },
      { label: "Changelog", url: "/changelog" },
    ],
  },
  {
    title: "Apps",
    links: APPS.filter((a) => a.slug !== "gini" && a.slug !== "space").map(
      (a) => ({ label: a.name, url: a.href }),
    ),
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy", url: "/privacy" },
      { label: "Terms", url: "/terms" },
    ],
  },
  {
    title: "Connect",
    links: [
      { label: "GitHub", url: "https://github.com/Vidya-Inc/vidya-in" },
      { label: "Instagram", url: "https://www.instagram.com/qnxeitsg/" },
      { label: "Contact", url: "/contact" },
    ],
  },
];

export const REPO_URL = "https://github.com/Vidya-Inc/vidya-in";
export const INSTAGRAM_URL = "https://www.instagram.com/qnxeitsg/";
export const BUILD_VERSION = "1.0.0";
export const BUILD_YEAR = "2026";
