import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import DeleteGiniDataButton from "@/components/DeleteGiniDataButton";
import { buildBreadcrumbJsonLd } from "@/lib/jsonld";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Policy — Trust & Local Data | VIDYA",
  description:
    "How VIDYA handles data across GINI, CALCULATOR camera OCR, TYPE.IN audio, Sangeet Jam rooms, local browser storage, and deletion controls.",
  path: "/privacy",
  ogImage: "/og/privacy.png",
  ogAlt: "VIDYA Privacy Policy overview",
});

export default function PrivacyPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Privacy Policy", path: "/privacy" },
        ])}
      />
      <section className="px-6 pb-16 pt-20 md:px-12 md:py-20">
        <div className="mx-auto max-w-prose">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-text-s">
            VIDYA Legal · Version 1.0 · Effective December 9, 2026
          </p>
          <h1 className="mt-2 text-3xl font-bold leading-tight tracking-tight text-charcoal md:text-4xl">
            Privacy Policy
          </h1>
          <p className="mt-4 leading-relaxed text-text-s">
            VIDYA builds software designed to keep as much processing on your
            own device as possible. This policy describes what stays in your
            browser, what is sent to a server, and how you can delete your data.
          </p>

          <div className="mt-10 space-y-8 text-[15px] leading-relaxed text-text-s">
            <section>
              <h2 className="text-xl font-semibold text-charcoal">
                1. GINI Assistant &amp; Memory
              </h2>
              <p className="mt-2">
                In your browser, GINI stores a versioned anonymous random identifier (
                <code className="font-mono text-[13px] text-charcoal">
                  vidya-gini-uid-v2
                </code>
                ) and up to 30 facts you save (
                <code className="font-mono text-[13px] text-charcoal">
                  vidya-gini-facts-v2
                </code>
                ) in <code className="font-mono text-[13px] text-charcoal">localStorage</code>{" "}
                (alongside automatic migration from earlier v1 keys), plus an
                ephemeral session token (
                <code className="font-mono text-[13px] text-charcoal">
                  vidya-gini-local-token-v1
                </code>
                ) in <code className="font-mono text-[13px] text-charcoal">sessionStorage</code>{" "}
                when connected to a local GINI backend.
              </p>
              <p className="mt-2">
                When GINI is offline or in fallback mode, starter replies and
                arithmetic stay strictly in your browser. When you send open
                prompts to a live backend, prompts and saved facts are sent to
                the active GINI server (<code className="font-mono text-[13px] text-charcoal">/api/chat</code>{" "}
                or your own local server at{" "}
                <code className="font-mono text-[13px] text-charcoal">127.0.0.1:8000</code>).
                Local document search runs against documents placed in the
                self-hosted GINI directory and is disabled on the public hosted
                site when no local server is connected.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-charcoal">
                2. CALCULATOR Camera Use &amp; OCR
              </h2>
              <p className="mt-2">
                When you open camera capture inside CALCULATOR (
                <code className="font-mono text-[13px] text-charcoal">/calculator</code>
                ), your browser asks permission for rear video only (audio is
                never requested). Captured or uploaded images are cropped and
                read locally on your device using{" "}
                <code className="font-mono text-[13px] text-charcoal">tesseract.js</code>.
                Images are not uploaded to VIDYA servers. Only your recent
                calculation history (last 20 solved expressions) stays in
                browser storage (
                <code className="font-mono text-[13px] text-charcoal">
                  vidya-calculator-history-v2
                </code>
                ).
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-charcoal">
                3. TYPE.IN Audio &amp; Notes
              </h2>
              <p className="mt-2">
                TYPE.IN (<code className="font-mono text-[13px] text-charcoal">/type-in</code>)
                synthesizes mechanical typewriter sounds locally in your browser
                using the Web Audio API (<code className="font-mono text-[13px] text-charcoal">AudioContext</code>).
                It never accesses your microphone or records audio. Your notes
                and visual preferences stay in your browser&apos;s{" "}
                <code className="font-mono text-[13px] text-charcoal">localStorage</code>{" "}
                (<code className="font-mono text-[13px] text-charcoal">type-in:notes:v1</code> and{" "}
                <code className="font-mono text-[13px] text-charcoal">type-in:settings:v1</code>).
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-charcoal">
                4. Sangeet Streaming &amp; Start a Jam
              </h2>
              <p className="mt-2">
                Liked tracks, history, and volume settings stay on your device (
                <code className="font-mono text-[13px] text-charcoal">
                  echofy-liked-v1
                </code>
                ,{" "}
                <code className="font-mono text-[13px] text-charcoal">
                  echofy-history-v1
                </code>
                ,{" "}
                <code className="font-mono text-[13px] text-charcoal">
                  echofy-volume-v1
                </code>
                ). Search and catalog requests pass through VIDYA&apos;s API routes
                to YouTube Music, and audio playback loads YouTube&apos;s IFrame
                Player directly in your browser (subject to Google/YouTube
                terms).
              </p>
              <p className="mt-2">
                When you create or join a 6-digit <strong>Start a Jam</strong>{" "}
                room (up to 4 listeners), the server temporarily holds the room
                code, optional display names you type, active track metadata,
                queue, and playback position in memory to synchronize listeners.
                Inactive listeners expire after 45 seconds and ended rooms are
                cleared after 60 seconds (or sooner on server recycle).
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-charcoal">
                5. What Else Stays on Device vs. Server
              </h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Stays in your browser:</strong> theme choice (
                  <code className="font-mono text-[13px]">vidya-theme</code>),
                  PLANNER goals &amp; checkboxes (
                  <code className="font-mono text-[13px]">vidya-planner-v2</code>),
                  VIDYA × SPACE discovery badges (
                  <code className="font-mono text-[13px]">vidya-space-discoveries-v1</code>
                  ), BIO FORGE sequences in your active Web Worker tab, and
                  optional Web Audio ambient sound.
                </li>
                <li>
                  <strong>Sent to server endpoints when used:</strong> PLANNER
                  goals sent to <code className="font-mono text-[13px]">/api/plan</code>{" "}
                  and BIO FORGE questions sent to{" "}
                  <code className="font-mono text-[13px]">/api/ask-bioforge</code>{" "}
                  may be forwarded to our configured AI inference provider when an
                  API key is active; PLANNER runs locally offline if no key is
                  configured. Contact form submissions (<code className="font-mono text-[13px]">/contact</code>)
                  send your name, email, and message to handle your inquiry.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-charcoal">
                6. Retention &amp; Deletion
              </h2>
              <p className="mt-2">
                Data stored in <code className="font-mono text-[13px] text-charcoal">localStorage</code>{" "}
                persists on your device until you clear it with browser
                controls or the Delete button below. Transient Sangeet Jam room
                entries expire automatically from server memory (45 seconds for
                inactive listeners, 60 seconds after a room ends). Contact form
                submissions are forwarded only to our configured delivery hook
                when enabled, and server logs omit prompt text, email addresses,
                and sequences.
              </p>
              <DeleteGiniDataButton />
            </section>

            <section>
              <h2 className="text-xl font-semibold text-charcoal">
                7. Analytics &amp; Children
              </h2>
              <p className="mt-2">
                VIDYA currently loads no third-party advertising trackers,
                cross-site cookies, or behavioral analytics SDKs. VIDYA is not
                directed at children under 13 (or the applicable age of digital
                consent in your region), and students using VIDYA tools should
                avoid submitting sensitive personal details in prompts or forms.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-charcoal">
                8. Contact
              </h2>
              <p className="mt-2">
                For privacy questions, corrections, or data removal requests,
                please reach us via the{" "}
                <Link
                  href="/contact"
                  className="font-medium text-charcoal underline underline-offset-4 hover:text-sage-dk"
                >
                  VIDYA Contact page
                </Link>
                .
              </p>
            </section>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}
