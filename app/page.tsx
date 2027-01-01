import type { Metadata } from "next";
import { Contact } from "@/components/contact";
import { Film } from "@/components/film";
import { GlidingLinks } from "@/components/gliding-links";
import { Intro } from "@/components/intro";
import { Jobs } from "@/components/jobs";
import { Projects } from "@/components/projects";
import { Skills } from "@/components/skills";
import { TopBar } from "@/components/top-bar";
import { intro, meta } from "@/content/site";

/** The picture and text that show when someone shares the link. */
export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: intro.name,
    title: meta.title,
    description: meta.description,
    locale: "en_CA",
    images: [meta.picture],
  },
  twitter: { card: "summary_large_image" },
};

export default function Home() {
  return (
    <>
      <TopBar />
      <main id="top">
        <Film>
          <Intro />
          <Jobs />
          <Projects />
        </Film>
        <Skills />
      </main>
      <Contact />
      <GlidingLinks />
    </>
  );
}
