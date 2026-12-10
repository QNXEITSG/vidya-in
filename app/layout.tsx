import type { Metadata, Viewport } from "next";
import { Courier_Prime, Dancing_Script, Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/context/ThemeContext";
import SideNav from "@/components/SideNav";
import EchofyPlayerProvider from "@/components/echofy/EchofyPlayerProvider";
import EchofyMiniPlayer from "@/components/echofy/EchofyMiniPlayer";
import OfflineBanner from "@/components/OfflineBanner";
import NavigationFeedback from "@/components/NavigationFeedback";
import WebVitalsReporter from "@/components/WebVitalsReporter";
import ServiceWorkerRegistrar from "@/components/ServiceWorkerRegistrar";
import GlobalErrorListeners from "@/components/GlobalErrorListeners";
import { ToastProvider } from "@/components/ui/Toast";
import { buildPageMetadata } from "@/lib/metadata";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
  adjustFontFallback: true,
  preload: true,
});

const courierPrime = Courier_Prime({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-courier-prime",
  display: "swap",
  adjustFontFallback: true,
  preload: false,
});

const dancingScript = Dancing_Script({
  subsets: ["latin"],
  weight: ["500"],
  variable: "--font-dancing-script",
  display: "swap",
  adjustFontFallback: true,
  preload: false,
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAFAF8" },
    { media: "(prefers-color-scheme: dark)", color: "#141412" },
  ],
};

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "VIDYA — Independent Software & Local AI",
    description:
      "Built in India. An independent software suite spanning GINI local AI, TYPE.IN writing studio, Sangeet music rooms, biology, planning, math & space.",
    path: "/",
    ogImage: "/og/home.png",
    ogAlt: "VIDYA — Everything begins with knowledge, architectural preview card",
  }),
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

// Applies the saved (or system) theme before first paint to avoid a flash.
const themeInit = `(function(){try{var t=localStorage.getItem("vidya-theme");if(t!=="light"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}document.documentElement.dataset.theme=t;}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className={`${inter.variable} ${courierPrime.variable} ${dancingScript.variable} font-sans antialiased`}>
        <ThemeProvider>
          <ToastProvider>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-skip focus:rounded-full focus:bg-charcoal focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-bg focus:shadow-lg"
            >
              Skip to content
            </a>
            {/* ECHOFY: the hidden player lives at the root so music keeps
                playing across every client-side navigation */}
            <EchofyPlayerProvider>
              <NavigationFeedback />
              <WebVitalsReporter />
              <ServiceWorkerRegistrar />
              <GlobalErrorListeners />
              <SideNav />
              <OfflineBanner />
              <main id="main-content" tabIndex={-1} className="outline-none">
                {children}
              </main>
              <EchofyMiniPlayer />
            </EchofyPlayerProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
