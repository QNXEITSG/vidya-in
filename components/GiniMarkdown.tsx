"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ClipboardCopy } from "lucide-react";
import {
  type InlineSpan,
  parseSafeMarkdown,
} from "@/lib/gini/safe-markdown";

function CopyCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard blocked
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label={copied ? "Code copied" : "Copy code"}
      className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-brdr bg-bg px-2 py-0.5 font-mono text-[10px] text-text-s transition-colors hover:text-charcoal"
    >
      {copied ? <Check size={11} aria-hidden /> : <ClipboardCopy size={11} aria-hidden />}
      <span>{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}

function renderSpans(spans: InlineSpan[]) {
  return spans.map((span, idx) => {
    if (span.type === "bold") {
      return (
        <strong key={idx} className="font-semibold text-charcoal">
          {span.text}
        </strong>
      );
    }
    if (span.type === "code") {
      return (
        <code
          key={idx}
          className="rounded border border-brdr bg-bg px-1.5 py-0.5 font-mono text-[13px] text-charcoal"
        >
          {span.text}
        </code>
      );
    }
    if (span.type === "link") {
      const isInternal = span.href.startsWith("/");
      return isInternal ? (
        <Link
          key={idx}
          href={span.href}
          className="font-medium text-charcoal underline underline-offset-4 hover:text-sage"
        >
          {span.label}
        </Link>
      ) : (
        <a
          key={idx}
          href={span.href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-charcoal underline underline-offset-4 hover:text-sage"
        >
          {span.label}
        </a>
      );
    }
    return <span key={idx}>{span.text}</span>;
  });
}

export default function GiniMarkdown({ content }: { content: string }) {
  const blocks = parseSafeMarkdown(content);

  return (
    <div className="space-y-2.5 text-[15px] leading-relaxed text-charcoal">
      {blocks.map((block, i) => {
        if (block.type === "code") {
          return (
            <div
              key={i}
              className="overflow-hidden rounded-xl border border-brdr bg-bg"
            >
              <div className="flex items-center justify-between border-b border-brdr bg-cream px-3 py-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-text-s">
                  {block.lang}
                </span>
                <CopyCodeButton code={block.code} />
              </div>
              <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed text-charcoal">
                <code>{block.code}</code>
              </pre>
            </div>
          );
        }

        if (block.type === "list") {
          return (
            <ul key={i} className="list-disc space-y-1 pl-5">
              {block.items.map((spans, liIdx) => (
                <li key={liIdx}>{renderSpans(spans)}</li>
              ))}
            </ul>
          );
        }

        return <p key={i}>{renderSpans(block.spans)}</p>;
      })}
    </div>
  );
}
