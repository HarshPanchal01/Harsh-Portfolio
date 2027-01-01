import type { Metadata } from "next";
import { wrongAddress } from "@/content/site";

// GitHub Pages shows this for any address that doesn't exist.
export const metadata: Metadata = { title: wrongAddress.tabTitle };

export default function NotFound() {
  return (
    <main className="lost">
      <h1>{wrongAddress.heading}</h1>
      <p className="sub">{wrongAddress.text}</p>
      <p className="links">
        {/* An ordinary link, so the site loads the same way as on any other visit. */}
        <a className="pill" href={wrongAddress.home.href}>
          {wrongAddress.home.text}
        </a>
        <a href={wrongAddress.resume.href}>{wrongAddress.resume.text}</a>
      </p>
    </main>
  );
}
