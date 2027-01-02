import { Logo } from "@/components/logo";
import { Shot } from "@/components/shot";
import { jobId, jobs, line, station } from "@/content/site";

export function Jobs() {
  return jobs.map((job, i) => (
    // The first one is where the "Experience" links land.
    <Shot key={jobId(i)} id={jobId(i)} layout="side" className="job">
      <div className="words">
        <h2>
          <small>
            {job.logo && <Logo file={job.logo} />}
            {job.heading ?? job.company}
          </small>{" "}
          {job.headline}
        </h2>
        <p>{job.text}</p>
        <p className="meta">
          {job.title}
          <br />
          {job.dates}
        </p>
        <p className="near">
          <b aria-hidden="true">{line.number}</b> {station.name(job.stop)}
        </p>
      </div>
      {/* The train's doors, for people who don't use a mouse or a finger.
          scene/play.ts listens to it, so it's only there with the 3D. */}
      {i === 0 && (
        <button type="button" className="hint" aria-pressed="false">
          <span className="for-mouse">{station.hint.mouse}</span>
          <span className="for-touch">{station.hint.touch}</span>
        </button>
      )}
    </Shot>
  ));
}
