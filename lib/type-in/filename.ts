export function sanitizeExportFilename(text: string): string {
  const cleaned = (text || "")
    .trim()
    .split(/\s+/)
    .slice(0, 5)
    .join("-")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `${cleaned || "type-in-note"}.jpg`;
}

export function formatExportFilename(noteText = ""): string {
  return sanitizeExportFilename(noteText);
}
