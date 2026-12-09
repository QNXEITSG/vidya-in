/**
 * Centralized user-facing messages and disclaimers (Stage 2 · J5).
 */
export const COPY = {
  brand: {
    name: "VIDYA",
    tagline: "Everything begins with knowledge.",
    originNote: "Built in India. Built to last.",
  },
  gini: {
    welcome: "Hi, I am GINI — VIDYA's local AI assistant. Ask me anything.",
    disclaimer:
      "AI outputs can be wrong. Verify important facts and do not share sensitive personal data.",
    offlineHeadline: "GINI’s full local AI assistant is offline",
    offlineWhatWorks:
      "Exact offline arithmetic and the four starter overview questions still work locally in your browser.",
    offlineInputNotice:
      "Full chat requires a connected backend; you can still run arithmetic or starter prompts offline.",
    privacyStatement:
      "Memory facts stay in browser localStorage unless sent with a live prompt; local documents only read from your self-hosted backend.",
  },
  bioforge: {
    disclaimer:
      "Learning only — not medical, clinical, diagnostic, or laboratory advice.",
  },
  sangeet: {
    sourceNotice:
      "Audio streams play through YouTube’s official IFrame Player API using public catalog metadata; playback requires an active internet connection.",
    jamPrivacyNotice:
      "Jam rooms hold only the 6-digit code, optional display names, track queue, and timestamp in temporary server memory (cleared automatically when idle).",
  },
  calculator: {
    cameraNotice:
      "Camera capture stays strictly on your device using browser OCR — photos are never uploaded to VIDYA servers.",
  },
  errors: {
    genericRoute:
      "This page hit an unexpected error. Your local browser data remains safe on your device.",
    offlineNotice:
      "You are offline — on-device tools keep working, while server requests wait until your connection returns.",
  },
} as const;
