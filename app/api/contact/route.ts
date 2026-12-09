import { NextResponse } from "next/server";
import { clientIp, createRateLimiter, isAllowedOrigin } from "@/lib/api-guard";
import { validateContactInput } from "@/lib/contact-validation";

export const dynamic = "force-dynamic";

const isRateLimited = createRateLimiter(5, 60_000);

/**
 * Contact submission handler.
 * Supports origin checking, per-IP rate limiting, honeypot trap, and validation.
 *
 * TODO (Stage 1 OPEN QUESTION): Set server-side CONTACT_WEBHOOK_URL (or email
 * delivery provider credentials) in Vercel environment variables and confirm the
 * branded VIDYA contact inbox address.
 */
export async function POST(req: Request) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json(
      { error: "Contact submissions must originate from vidyainc.vercel.app." },
      { status: 403 },
    );
  }

  if (isRateLimited(clientIp(req))) {
    return NextResponse.json(
      { error: "Too many messages sent from this connection. Please wait a minute and try again." },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const parsed = validateContactInput(body);
  if (!parsed.ok) {
    return NextResponse.json(
      {
        error: "Please fix the highlighted fields before sending.",
        errors: parsed.errors,
      },
      { status: 400 },
    );
  }

  if (parsed.honeypotTriggered) {
    return NextResponse.json(
      { ok: true, message: "Thank you — your message was received." },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const webhookUrl = process.env.CONTACT_WEBHOOK_URL?.trim();
  if (webhookUrl) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10_000);
      try {
        const res = await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            source: "vidyainc.vercel.app/contact",
            receivedAt: new Date().toISOString(),
            name: parsed.data.name,
            email: parsed.data.email,
            message: parsed.data.message,
          }),
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`Webhook status ${res.status}`);
        }
      } finally {
        clearTimeout(timer);
      }
    } catch {
      return NextResponse.json(
        {
          error:
            "We could not deliver your message right now. Please try again in a moment.",
        },
        { status: 502 },
      );
    }
  } else {
    // TODO: Wire CONTACT_WEBHOOK_URL or an email relay once destination inbox is confirmed.
    console.info("[contact] accepted submission", {
      nameLength: parsed.data.name.length,
      messageLength: parsed.data.message.length,
      timestamp: new Date().toISOString(),
    });
  }

  return NextResponse.json(
    {
      ok: true,
      delivered: Boolean(webhookUrl),
      message: "Message sent. Thank you for reaching out to VIDYA.",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

const methodNotAllowed = () =>
  NextResponse.json({ error: "Method not allowed." }, { status: 405 });

export async function GET() {
  return methodNotAllowed();
}
export async function PUT() {
  return methodNotAllowed();
}
export async function PATCH() {
  return methodNotAllowed();
}
export async function DELETE() {
  return methodNotAllowed();
}
