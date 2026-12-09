export type ContactPayload = {
  name: string;
  email: string;
  message: string;
  website?: string;
};

export type ContactValidationResult =
  | {
      ok: true;
      honeypotTriggered: boolean;
      data: { name: string; email: string; message: string };
    }
  | {
      ok: false;
      errors: Partial<Record<"name" | "email" | "message" | "form", string>>;
    };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateContactInput(raw: unknown): ContactValidationResult {
  if (!raw || typeof raw !== "object") {
    return { ok: false, errors: { form: "Invalid submission." } };
  }

  const obj = raw as Record<string, unknown>;
  const website = typeof obj.website === "string" ? obj.website.trim() : "";
  if (website.length > 0) {
    return {
      ok: true,
      honeypotTriggered: true,
      data: { name: "", email: "", message: "" },
    };
  }

  const name = typeof obj.name === "string" ? obj.name.trim() : "";
  const email = typeof obj.email === "string" ? obj.email.trim() : "";
  const message = typeof obj.message === "string" ? obj.message.trim() : "";

  const errors: Partial<Record<"name" | "email" | "message", string>> = {};

  if (name.length < 2 || name.length > 80) {
    errors.name = "Please enter your name (2–80 characters).";
  }
  if (!EMAIL_RE.test(email) || email.length > 160) {
    errors.email = "Please enter a valid email address.";
  }
  if (message.length < 10 || message.length > 2000) {
    errors.message = "Please enter a message between 10 and 2,000 characters.";
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    honeypotTriggered: false,
    data: { name, email, message },
  };
}
