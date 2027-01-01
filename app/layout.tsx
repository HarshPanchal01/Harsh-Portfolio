import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { meta } from "@/content/site";
import { expect3D } from "@/lib/three-d";
import { applySavedTheme } from "@/lib/theme";
import "./globals.css";

// Downloaded when the site is built, so visitors never contact Google.
const inter = Inter({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  // Shared links need full addresses, and this is what they start with.
  metadataBase: new URL(meta.address),
  title: meta.title,
  description: meta.description,
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // The script below may change <html> before React starts, which is expected.
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `${applySavedTheme};${expect3D}` }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
