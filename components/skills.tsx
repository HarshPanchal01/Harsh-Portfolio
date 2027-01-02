import { Logo } from "@/components/logo";
import { ai, tools } from "@/content/site";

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
                <dt>{group.name}</dt>
                <dd>
                  <ul>
                    {group.items.map(({ name, logo }) => (
                      <li key={name}>
                        {logo && <Logo file={logo} />}
                        {name}
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            ))}
          </dl>
          <p className="meta">{tools.education}</p>
        </div>
      </section>
    </>
  );
}
