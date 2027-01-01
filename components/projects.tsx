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
        <Pictures project={project} />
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
    <>
      <div className="words">
        <h2>
          <small id={nameId}>{project.name}</small> {project.headline}
        </h2>
        <p>{project.text}</p>
        <CodeLink project={project} nameId={nameId} />
      </div>
      <Pictures project={project} />
    </>
  );
}

/**
 * The screenshots as ordinary pictures, for when there's no 3D to show them in.
 * A laptop has one that matches the theme, and phones have both. "lazy" means
 * that hidden ones are never downloaded.
 */
function Pictures({ project: { pictures, shownOn } }: { project: Project }) {
  const onLaptop = shownOn === "laptop";
  const size = onLaptop ? { width: 1920, height: 1080 } : { width: 780, height: 1480 };
  // The files are already the right size, and a plain-file site has no server
  // to resize them, so next/image would only add code.
  /* eslint-disable @next/next/no-img-element */
  return (
    <div className="app">
      <img className="for-light" src={pictures.light} alt={pictures.alt} loading="lazy" {...size} />
      {/* On phones it's the same picture again, so it isn't read out twice. */}
      <img className="for-dark" src={pictures.dark} alt={onLaptop ? pictures.alt : ""} loading="lazy" {...size} />
    </div>
  );
  /* eslint-enable @next/next/no-img-element */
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
