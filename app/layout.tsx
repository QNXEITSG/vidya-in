import type { Metadata } from "next";
import Script from "next/script";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/context/ThemeContext";
import SideNav from "@/components/SideNav";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "VIDYA — Independent Intelligence Infrastructure",
    template: "%s — VIDYA",
  },
  description:
    "VIDYA is a long-term, independent intelligence infrastructure project. Meet GINI — VIDYA's intelligence interface. Everything begins with knowledge. Built in India.",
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
      <body className={`${inter.variable} font-sans antialiased`}>
        <Script id="theme-init" strategy="beforeInteractive">
          {themeInit}
        </Script>
        <ThemeProvider>
          <SideNav />
          {/* Side nav is 200px on tablet, 220px on desktop; hidden on mobile */}
          <main className="md:pl-[200px] lg:pl-[220px]">{children}</main>
        </ThemeProvider>
      </body>
    </html>
  );
}
