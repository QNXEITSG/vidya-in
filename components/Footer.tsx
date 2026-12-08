import Link from "next/link";
import FooterYear from "@/components/FooterYear";

/**
 * Footer link configuration — single source.
 * A link with `url: null` is intentionally HIDDEN (never a dead "#").
 * TODO: add the Twitter / X profile URL here once the real account is
 * decided — do not invent one.
 */
type FooterLink = { label: string; url: string };

const COLS: { title: string; links: FooterLink[] }[] = [
  {
    title: "VIDYA",
    links: [
      { label: "HOME", url: "/" },
      { label: "GINI", url: "/gini" },
      { label: "VIDYA × SPACE", url: "/space" },
      { label: "VIDYA LAB", url: "/lab" },
    ],
  },
  {
    title: "Projects",
    links: [
      { label: "TYPE.IN", url: "/projects/type-in" },
      { label: "Sangeet", url: "/projects/sangeet" },
      { label: "BIO FORGE", url: "/projects/bio-forge" },
      { label: "PLANNER", url: "/projects/planner" },
      { label: "CALCULATOR", url: "/projects/calculator" },
    ],
  },
  {
    title: "Build",
    links: [
      { label: "Architecture", url: "/lab#architecture" },
      // TODO: Roadmap and Open Source have no real destination yet —
      // re-add them here only when real pages exist.
    ],
  },
  {
    title: "Connect",
    links: [
      // TODO: add { label: "Twitter / X", url: "https://x.com/…" } when the
      // real account exists — the handle was not found anywhere and was
      // never invented.
      { label: "GitHub", url: "https://github.com/Vidya-Inc/vidya-frontend" },
      { label: "Instagram", url: "https://www.instagram.com/qnxeitsg/" },
      { label: "Contact", url: "mailto:anmolsrivastav93@gmail.com" },
    ],
  },
];

/**
 * Rich footer — deep charcoal in BOTH themes (it is the page anchor).
 */
export default function Footer() {
  return (
    <footer className="bg-[#1C1C18] text-[#EDEBE4]">
      {/* 2px sage accent + thin top border */}
      <div className="h-[2px] w-full bg-sage" aria-hidden />
      <div className="mx-auto max-w-content px-6 py-10 md:px-12 md:py-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {COLS.map((col) =>
            col.links.length > 0 ? (
              <div key={col.title}>
                <h4 className="text-sm font-bold tracking-[0.08em] text-white">
                  {col.title}
                </h4>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((link) => {
                    const external = link.url.startsWith("http");
                    return (
                      <li key={link.label}>
                        {external ? (
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[13px] text-[#8A887E] transition-colors duration-150 hover:text-white"
                          >
                            {link.label}
                          </a>
                        ) : (
                          <Link
                            href={link.url}
                            className="text-[13px] text-[#8A887E] transition-colors duration-150 hover:text-white"
                          >
                            {link.label}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null,
          )}
        </div>
        <div className="mt-10 flex flex-col gap-3 border-t border-[#33332C] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-[#8A887E]">
            © <FooterYear /> VIDYA · Built in India
          </p>
          <p className="text-[13px] font-bold tracking-[0.15em] text-sage">
            VIDYA
          </p>
        </div>
      </div>
    </footer>
  );
}
