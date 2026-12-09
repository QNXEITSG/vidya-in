"use client";

import { useRef, useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { validateContactInput } from "@/lib/contact-validation";

type FieldErrors = Partial<Record<"name" | "email" | "message" | "form", string>>;

export default function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot field
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState<string>("");
  const summaryRef = useRef<HTMLDivElement>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (status === "submitting") return;

    const check = validateContactInput({ name, email, message, website });
    if (!check.ok) {
      setErrors(check.errors);
      setStatus("error");
      setFeedback("Please fix the highlighted fields below before submitting.");
      window.setTimeout(() => summaryRef.current?.focus(), 0);
      return;
    }

    setErrors({});
    setStatus("submitting");
    setFeedback("");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message, website }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
        error?: string;
        errors?: FieldErrors;
      } | null;

      if (res.ok && data?.ok) {
        setStatus("success");
        setFeedback(
          data.message || "Thank you — your message has been submitted.",
        );
        setName("");
        setEmail("");
        setMessage("");
        setWebsite("");
      } else {
        setStatus("error");
        if (data?.errors) setErrors(data.errors);
        setFeedback(
          data?.error || "Could not send your message right now. Please try again.",
        );
      }
    } catch {
      setStatus("error");
      setFeedback("Network error while sending. Please check your connection and try again.");
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      noValidate
      className="mt-8 space-y-5 rounded-xl border border-brdr bg-card p-6 md:p-8"
    >
      {/* Hidden honeypot field (never visible to real users) */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="contact-website">Leave this field empty</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div>
        <label
          htmlFor="contact-name"
          className="block font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-text-s"
        >
          Name
        </label>
        <input
          id="contact-name"
          name="name"
          type="text"
          autoComplete="name"
          required
          maxLength={80}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
          }}
          placeholder="Your full name"
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "contact-name-error" : undefined}
          className="mt-2 h-11 w-full rounded-lg border border-brdr bg-bg px-3.5 text-[14px] text-charcoal outline-none transition-colors focus:border-sage"
        />
        {errors.name && (
          <p id="contact-name-error" className="mt-1.5 text-[12px] text-[var(--err-text)]">
            {errors.name}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="contact-email"
          className="block font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-text-s"
        >
          Email
        </label>
        <input
          id="contact-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={160}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
          }}
          placeholder="you@example.com"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "contact-email-error" : undefined}
          className="mt-2 h-11 w-full rounded-lg border border-brdr bg-bg px-3.5 text-[14px] text-charcoal outline-none transition-colors focus:border-sage"
        />
        {errors.email && (
          <p id="contact-email-error" className="mt-1.5 text-[12px] text-[var(--err-text)]">
            {errors.email}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="block font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-text-s"
        >
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={5}
          maxLength={2000}
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
          }}
          placeholder="Feedback, bug report, privacy request, or question..."
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? "contact-message-error" : undefined}
          className="mt-2 w-full rounded-lg border border-brdr bg-bg p-3.5 text-[14px] leading-relaxed text-charcoal outline-none transition-colors focus:border-sage"
        />
        {errors.message && (
          <p id="contact-message-error" className="mt-1.5 text-[12px] text-[var(--err-text)]">
            {errors.message}
          </p>
        )}
      </div>

      {status === "success" && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-sage/50 bg-cream p-3.5 text-[13px] text-charcoal"
        >
          <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-sage-dk" aria-hidden />
          <span>{feedback}</span>
        </div>
      )}

      {status === "error" && feedback && (
        <div
          ref={summaryRef}
          tabIndex={-1}
          role="alert"
          className="rounded-lg border border-danger bg-[var(--err-bg)] p-3.5 text-[13px] text-[var(--err-text)]"
        >
          <p className="font-semibold">{feedback}</p>
          {(errors.name || errors.email || errors.message) && (
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs">
              {errors.name && (
                <li>
                  <a href="#contact-name" className="underline">
                    Name: {errors.name}
                  </a>
                </li>
              )}
              {errors.email && (
                <li>
                  <a href="#contact-email" className="underline">
                    Email: {errors.email}
                  </a>
                </li>
              )}
              {errors.message && (
                <li>
                  <a href="#contact-message" className="underline">
                    Message: {errors.message}
                  </a>
                </li>
              )}
            </ul>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-4 pt-1">
        <p className="font-mono text-[11px] text-text-s">
          Validated &amp; rate-limited form.
        </p>
        <button
          type="submit"
          disabled={status === "submitting"}
          className="btn-primary gap-2"
        >
          {status === "submitting" ? (
            <>
              <Loader2 size={14} className="animate-spin" aria-hidden />
              <span>Sending…</span>
            </>
          ) : (
            <>
              <Send size={14} aria-hidden />
              <span>Send message</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
