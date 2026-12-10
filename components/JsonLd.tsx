/**
 * Renders structured Schema.org JSON-LD inside server-rendered HTML.
 * Note: JSON-LD uses static/trusted application metadata only (never untrusted user input).
 */
export default function JsonLd({ data }: { data: unknown }) {
  const safeJson = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJson }}
    />
  );
}
