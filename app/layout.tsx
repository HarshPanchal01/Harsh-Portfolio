import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { meta } from "@/content/site";
import { applySavedTheme } from "@/lib/theme";
import "./globals.css";

// Downloaded when the site is built, so visitors never contact Google.
const inter = Inter({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // The script below may add data-theme before React starts, which is expected.
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: applySavedTheme }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
