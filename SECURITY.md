# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in **VIDYA** (`https://vidyainc.vercel.app`, repository `Vidya-Inc/vidya-in`), please report it responsibly before disclosing it publicly.

- **Primary Reporting Channel:** Submit a report via our contact endpoint at `https://vidyainc.vercel.app/contact` with `"SECURITY"` in the message subject, or open a private Security Advisory on GitHub (`https://github.com/Vidya-Inc/vidya-in/security/advisories/new`).
- **Response Target:** We aim to acknowledge reports within 48 hours and provide a remediation timeline once reproduced.

> Note: A dedicated `security@` domain email is tracked under Stage 2 Open Questions until custom domain DNS is finalized.

## Scope & Guarantees

- **On-device processing:** TYPE.IN notes, CALCULATOR OCR images, BIO FORGE FASTA sequences, PLANNER goals, and GINI offline memory never leave your browser unless you explicitly query an online AI endpoint or submit `/contact`.
- **Content security & headers:** All public pages enforce strict HSTS, `nosniff`, `frame-ancestors 'none'`, `COOP: same-origin`, scoped `Permissions-Policy` (`camera=(self)` restricted strictly to `/calculator`), and Content Security Policy rules in `vercel.json`.
- **Zero client-side secrets:** API keys (`GROQ_API_KEY`, `CONTACT_WEBHOOK_URL`) remain strictly server-side in Vercel environment variables.
