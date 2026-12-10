"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: "24px",
          backgroundColor: "#FAFAF8",
          color: "#1C1C18",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <main
          style={{
            maxWidth: "560px",
            width: "100%",
            border: "1px solid #DDD8CE",
            borderRadius: "12px",
            backgroundColor: "#FFFFFF",
            padding: "28px",
          }}
        >
          <p
            style={{
              fontFamily: "ui-monospace, Consolas, monospace",
              fontSize: "11px",
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "#B87F3D",
              margin: 0,
            }}
          >
            VIDYA · Server or Application Error
          </p>
          <h1
            style={{
              marginTop: "10px",
              marginBottom: "10px",
              fontSize: "24px",
              lineHeight: 1.2,
            }}
          >
            VIDYA could not load right now.
          </h1>
          <p style={{ margin: 0, fontSize: "15px", lineHeight: 1.6, color: "#5B5850" }}>
            An unexpected application error occurred. Reload to try again, or
            return to the home page.
          </p>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "20px" }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                padding: "10px 18px",
                borderRadius: "999px",
                border: "none",
                backgroundColor: "#1C1C18",
                color: "#FAFAF8",
                fontWeight: 600,
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              Reload
            </button>
            {/* global-error renders outside the RootLayout router when the shell crashes */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              style={{
                padding: "10px 18px",
                borderRadius: "999px",
                border: "1px solid #DDD8CE",
                backgroundColor: "#FFFFFF",
                color: "#1C1C18",
                fontWeight: 600,
                fontSize: "13px",
                textDecoration: "none",
              }}
            >
              Home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
