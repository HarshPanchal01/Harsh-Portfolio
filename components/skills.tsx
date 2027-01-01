import { ai, lines, tools } from "@/content/site";

export function Skills() {
  return (
    <>
      <section className="plain ai">
        <div>
          <h2>{ai.heading}</h2>
          <p>{ai.text}</p>
        </div>
      </section>

      <section className="plain tools">
        <div>
          <h2>{tools.heading}</h2>
          <dl>
            {tools.groups.map((group) => (
              <div key={group.name}>
                <dt
                  className="stripe"
                  style={
                    { "--line": lines[group.line].color } as React.CSSProperties
                  }
                >
                  {group.name}
                </dt>
                <dd>{group.items.join(", ")}</dd>
              </div>
            ))}
          </dl>
          <p className="meta">{tools.education}</p>
        </div>
      </section>
    </>
  );
}
