import { Shot } from "@/components/shot";
import { codeLink, projects, type Project } from "@/content/site";

export function Projects() {
  return projects.map((project, i) => (
    // The first one is where the "Projects" link lands.
    <Shot
      key={project.name}
      id={i === 0 ? "projects" : undefined}
      layout={project.shownOn === "laptop" ? "center" : "side"}
      className={project.shownOn}
    >
      <Words project={project} />
    </Shot>
  ));
}

function Words({ project }: { project: Project }) {
  const nameId = `${project.name}-name`;

  if (project.shownOn === "laptop") {
    return (
      <>
        <div className="words">
          <h2 id={nameId}>{project.name}</h2>
          <p className="sub">{project.tagline}</p>
        </div>
        <div className="words">
          <ul className="facts">
            {project.facts.map((fact) => (
              <li key={fact.text}>
                <b>{fact.figure}</b> {fact.text}
              </li>
            ))}
          </ul>
          <CodeLink project={project} nameId={nameId} />
        </div>
      </>
    );
  }

  return (
    <div className="words">
      <h2>
        <small id={nameId}>{project.name}</small> {project.headline}
      </h2>
      <p>{project.text}</p>
      <CodeLink project={project} nameId={nameId} />
    </div>
  );
}

/** A screen reader says "See the code OneFinance", so the links can be told apart. */
function CodeLink({ project, nameId }: { project: Project; nameId: string }) {
  const id = `${project.name}-code`;
  return (
    <p className="links">
      <a id={id} href={project.code} aria-labelledby={`${id} ${nameId}`}>
        {codeLink}
      </a>
    </p>
  );
}
