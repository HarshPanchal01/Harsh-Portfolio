import { Logo } from "@/components/logo";
import { Shot } from "@/components/shot";
import { intro, line, map } from "@/content/site";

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
            <a href={intro.experience.href}>{intro.experience.text}</a>
          </p>
        </div>
      </Shot>

      <Shot layout="center" className="map">
        <div className="words">
          <h2>{map.heading}</h2>
          <p className="line" style={{ "--line": line.color } as React.CSSProperties}>
            {line.name}
          </p>
        </div>
        {/* A plain list without 3D. With it, scene/labels.ts puts each name at
            its stop on the map. */}
        <div className="stops">
          <ul>
            {map.workStops.map((stop) => (
              <li key={stop.name} data-stop={stop.name}>
                <small>{stop.name}</small>
                {stop.companies.map(({ text, logo, href }) => (
                  <a key={text} href={href}>
                    {logo && <Logo file={logo} />}
                    {text}
                  </a>
                ))}
              </li>
            ))}
          </ul>
          <div aria-hidden="true">
            {map.otherStops.map((name) => (
              <span key={name} data-stop={name}>
                {name}
              </span>
            ))}
          </div>
        </div>
      </Shot>
    </>
  );
}
