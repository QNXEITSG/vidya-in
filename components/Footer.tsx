import Link from "next/link";
import { BUILD_VERSION, BUILD_YEAR, FOOTER_COLUMNS } from "@/data/footer";
import { BADGE_ORDER, BADGES } from "@/data/badges";
import StatusBadge from "@/components/StatusBadge";

export default function Footer() {
  const buildSha = process.env.NEXT_PUBLIC_BUILD_SHA || "local";
  const year = process.env.NEXT_PUBLIC_BUILD_YEAR || BUILD_YEAR;

  return (
    <footer
      data-theme="dark"
      data-no-print="true"
      className="border-t border-brdr bg-[#141412] text-[#EDEBE4]"
    >
      <div className="mx-auto max-w-content px-6 py-12 md:px-12 md:py-14">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B0ADA3]">
                {col.title}
              </p>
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
                          className="inline-block py-0.5 text-sm text-[#D6D3CB] transition-colors duration-fast hover:text-white"
                        >
                          {link.label}
                        </a>
                      ) : (
                        <Link
                          href={link.url}
                          prefetch={false}
                          className="inline-block py-0.5 text-sm text-[#D6D3CB] transition-colors duration-fast hover:text-white"
                        >
                          {link.label}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        {/* Badge legend (A4 / B2) */}
        <div
          aria-label="Status badge legend"
          className="mt-10 rounded-xl border border-[#2C2C26] bg-[#1C1C18] px-4 py-3.5"
        >
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#B0ADA3]">
            Status Legend
          </p>
          <ul className="mt-2.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {BADGE_ORDER.map((key) => (
              <li key={key} className="flex items-center gap-2 text-xs text-[#D6D3CB]">
                <StatusBadge kind={key} />
                <span>{BADGES[key].meaning}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-[#282822] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#B0ADA3]">
            © {year} VIDYA · Built in India · v{BUILD_VERSION} ({buildSha})
          </p>
          <p className="font-mono text-[11px] font-semibold tracking-[0.22em] text-[#B0ADA3]">
            EVERYTHING BEGINS WITH KNOWLEDGE
          </p>
        </div>
      </div>
    </footer>
  );
}
