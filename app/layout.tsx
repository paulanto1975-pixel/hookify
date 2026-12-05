import type { Metadata } from "next";
import { Fraunces, Public_Sans } from "next/font/google";
import { Header } from "./components/header";
import { currentViewer } from "../src/lib/viewer";
import "./globals.css";

const serif = Fraunces({ subsets: ["latin"], variable: "--font-serif" });
const sans = Public_Sans({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Hookify",
  description: "Read a site's product, tactics, and voice, then find other marketing angles.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const viewer = await currentViewer();
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`} data-scroll-behavior="smooth">
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <div className="shell">
          <Header viewer={viewer ? { name: viewer.name, simulated: viewer.simulated } : null} />
          <div id="main">{children}</div>
        </div>
      </body>
    </html>
  );
}
