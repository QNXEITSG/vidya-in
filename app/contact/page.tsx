import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import ContactForm from "@/components/ContactForm";
import { buildBreadcrumbJsonLd } from "@/lib/jsonld";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact — Send Feedback or Questions | VIDYA",
  description:
    "Reach the VIDYA team with feedback, bug reports, security notes, or privacy requests using our validated contact form.",
  path: "/contact",
  ogImage: "/og/contact.png",
  ogAlt: "Contact VIDYA preview",
});

export default function ContactPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Contact", path: "/contact" },
        ])}
      />
      <section className="px-6 pb-16 pt-20 md:px-12 md:py-20">
        <div className="mx-auto max-w-prose">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-text-s">
            VIDYA · Direct Inquiries
          </p>
          <h1 className="mt-2 text-3xl font-bold leading-tight tracking-tight text-charcoal md:text-4xl">
            Contact VIDYA
          </h1>
          <p className="mt-4 leading-relaxed text-text-s">
            Send bug reports, product feedback, or privacy requests using the
            form below. For privacy and data-handling details, read our{" "}
            <Link
              href="/privacy"
              className="font-medium text-charcoal underline underline-offset-4 hover:text-sage-dk"
            >
              Privacy Policy
            </Link>
            .
          </p>

          <ContactForm />
        </div>
      </section>
      <Footer />
    </>
  );
}
