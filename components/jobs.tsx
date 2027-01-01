import { Shot } from "@/components/shot";
import { jobs } from "@/content/site";

export function Jobs() {
  return jobs.map((job, i) => (
    // The first one is where the "Work" links land.
    <Shot
      key={`${job.company} ${job.dates}`}
      id={i === 0 ? "work" : undefined}
      layout="side"
    >
      <div className="words">
        <h2>
          <small>{job.company}</small> {job.headline}
        </h2>
        <p>{job.text}</p>
        <p className="meta">
          {job.title}
          <br />
          {job.dates}
        </p>
      </div>
    </Shot>
  ));
}
