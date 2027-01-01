import { Contact } from "@/components/contact";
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
        <Intro />
        <Jobs />
        <Projects />
        <Skills />
      </main>
      <Contact />
    </>
  );
}
