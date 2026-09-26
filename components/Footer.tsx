import Link from "next/link";

const COLS: { title: string; links: [string, string][] }[] = [
  {
    title: "VIDYA",
    links: [
      ["Home", "/"],
      ["GINI", "/gini"],
      ["VIDYA × SPACE", "/space"],
      ["VIDYA Lab", "/lab"],
    ],
  },
  {
    title: "Projects",
    links: [
      ["ECHOEY", "/projects/echoey"],
      ["BIO FORGE", "/projects/bio-forge"],
      ["PLANNER", "/projects/planner"],
      ["CALCULATOR", "/projects/calculator"],
    ],
  },
  {
    title: "Build",
    links: [
      ["Philosophy", "/lab"],
      ["Architecture", "/lab"],
      ["Roadmap", "/lab"],
      ["Open Source", "/lab"],
    ],
  },
  {
    title: "Connect",
    links: [
      ["Twitter / X", "#"],
      ["GitHub", "#"],
      ["Instagram", "#"],
      ["Contact", "#"],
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
          {COLS.map((col) => (
            <div key={col.title}>
              <h4 className="text-sm font-bold tracking-[0.08em] text-white">
                {col.title}
              </h4>
              <ul className="mt-4 space-y-2.5">
                {col.links.map(([label, href]) => (
                  <li key={label}>
                    <Link
                      href={href}
                      className="text-[13px] text-[#8A887E] transition-colors duration-150 hover:text-white"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-col gap-3 border-t border-[#33332C] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-[#8A887E]">
            © 2025 VIDYA · Built in India
          </p>
          <p className="text-[13px] font-bold tracking-[0.15em] text-sage">
            VIDYA
          </p>
        </div>
      </div>
    </footer>
  );
}
