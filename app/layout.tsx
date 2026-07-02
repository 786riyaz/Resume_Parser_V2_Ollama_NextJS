import type { Metadata } from "next";
import "./globals.css";

// Deliberately not using next/font/google: the SRS requires this app to work
// fully offline (Section 6, Availability), and next/font fetches font files
// at build time. These stacks lean on fonts already present on most desktop
// OSes and fall back cleanly to system-ui everywhere else — no network
// dependency at build or run time.

export const metadata: Metadata = {
  title: "Resume Parser — Local AI Extraction",
  description: "Offline AI resume parsing powered by Ollama + Qwen3.5",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="font-body bg-ink-950 text-ink-100 antialiased">
        {children}
      </body>
    </html>
  );
}
