import { Contact } from "@/components/contact";
import { Film } from "@/components/film";
import { GlidingLinks } from "@/components/gliding-links";
import { Intro } from "@/components/intro";
import { Jobs } from "@/components/jobs";
import { Projects } from "@/components/projects";
import { Skills } from "@/components/skills";
import { TopBar } from "@/components/top-bar";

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
