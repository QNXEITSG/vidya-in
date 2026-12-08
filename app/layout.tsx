import type { Metadata } from "next";
import Script from "next/script";
import { Courier_Prime, Dancing_Script, Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/context/ThemeContext";
import SideNav from "@/components/SideNav";
import EchofyPlayerProvider from "@/components/echofy/EchofyPlayerProvider";
import EchofyMiniPlayer from "@/components/echofy/EchofyMiniPlayer";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const courierPrime = Courier_Prime({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-courier-prime",
  display: "swap",
});

const dancingScript = Dancing_Script({
  subsets: ["latin"],
  weight: ["500"],
  variable: "--font-dancing-script",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "VIDYA — Built in India. Built to last.",
    template: "%s — VIDYA",
  },
  description:
    "VIDYA is an Indian technology company building independent intelligence — from its AI assistant GINI to standalone projects like TYPE.IN, Sangeet, BIO FORGE, PLANNER and CALCULATOR. Made in India, made affordable, made to last.",
  openGraph: {
    title: "VIDYA — Built in India. Built to last.",
    description:
      "VIDYA is an Indian technology company building independent intelligence — from its AI assistant GINI to standalone projects like TYPE.IN, Sangeet, BIO FORGE, PLANNER and CALCULATOR.",
    type: "website",
    locale: "en_IN",
    siteName: "VIDYA",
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
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${courierPrime.variable} ${dancingScript.variable} font-sans antialiased`}>
        <Script id="theme-init" strategy="beforeInteractive">
          {themeInit}
        </Script>
        <ThemeProvider>
          {/* ECHOFY: the hidden player lives at the root so music keeps
              playing across every client-side navigation */}
          <EchofyPlayerProvider>
            <SideNav />
            {/* Side nav is 200px on tablet, 220px on desktop; hidden on mobile */}
            <main className="md:pl-[200px] lg:pl-[220px]">{children}</main>
            <EchofyMiniPlayer />
          </EchofyPlayerProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
