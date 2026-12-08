import Link from "next/link";
import FooterYear from "@/components/FooterYear";

type FooterLink = { label: string; url: string };

const COLS: { title: string; links: FooterLink[] }[] = [
  {
    title: "VIDYA",
    links: [
      { label: "Home", url: "/" },
      { label: "GINI", url: "/gini" },
      { label: "VIDYA × SPACE", url: "/space" },
      { label: "VIDYA Lab", url: "/lab" },
    ],
  },
  {
    title: "Apps",
    links: [
      { label: "TYPE.IN", url: "/projects/type-in" },
      { label: "Sangeet", url: "/projects/sangeet" },
      { label: "BIO FORGE", url: "/projects/bio-forge" },
      { label: "PLANNER", url: "/projects/planner" },
      { label: "CALCULATOR", url: "/projects/calculator" },
    ],
  },
  {
    title: "System",
    links: [{ label: "Architecture", url: "/lab#architecture" }],
  },
  {
    title: "Connect",
    links: [
      { label: "GitHub", url: "https://github.com/Vidya-Inc/vidya-in" },
      { label: "Instagram", url: "https://www.instagram.com/qnxeitsg/" },
      { label: "Contact", url: "mailto:anmolsrivastav93@gmail.com" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-brdr bg-[#141412] text-[#EDEBE4]">
      <div className="mx-auto max-w-content px-6 py-12 md:px-12 md:py-14">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {COLS.map((col) =>
            col.links.length > 0 ? (
              <div key={col.title}>
                <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8A887E]">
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
                            className="text-[13px] text-[#CECCC4] transition-colors duration-150 hover:text-white"
                          >
                            {link.label}
                          </a>
                        ) : (
                          <Link
                            href={link.url}
                            className="text-[13px] text-[#CECCC4] transition-colors duration-150 hover:text-white"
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
        <div className="mt-12 flex flex-col gap-3 border-t border-[#282822] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#8A887E]">
            © <FooterYear /> VIDYA · Built in India
          </p>
          <p className="font-mono text-[11px] font-semibold tracking-[0.22em] text-[#8A887E]">
            EVERYTHING BEGINS WITH KNOWLEDGE
          </p>
        </div>
      </div>
    </footer>
  );
}
