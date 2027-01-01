import { Shot } from "@/components/shot";
import { intro, lines } from "@/content/site";

export function Intro() {
  return (
    <>
      <Shot layout="center" className="hero">
        <div className="words">
          <h1>{intro.name}</h1>
          <p className="sub">{intro.tagline}</p>
          <p className="links">
            <a className="pill" href={intro.resume.href}>
              {intro.resume.text}
            </a>
            <a href={intro.work.href}>{intro.work.text}</a>
          </p>
        </div>
      </Shot>

      <Shot layout="center">
        <div className="words">
          <h2>{intro.linesHeading}</h2>
          <ul className="lines">
            {Object.values(lines).map((line) => (
              <li
                key={line.name}
                className="stripe"
                style={{ "--line": line.color } as React.CSSProperties}
              >
                {line.name}
              </li>
            ))}
          </ul>
        </div>
      </Shot>
    </>
  );
}
