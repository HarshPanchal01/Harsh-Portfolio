// Every word on the page, and every link, lives in this file.
// Components only decide where things go, so changing the site's text
// never means touching them. Titles, dates and figures must match the resume.

import { stops, type Stop } from "./line-1";

/** The subway line that every job is on. */
export const line = { name: "Line 1", number: "1", color: "#f8c300" };

/** What browser tabs, search engines and shared links show. */
export const meta = {
  address: "https://harshpanchal.xyz",
  title: "Harsh Panchal, platform engineer",
  description:
    "Harsh Panchal is a platform engineer in Toronto who works on cloud platforms, automation and software.",
  /** A saved picture of the first screen. Take a new one if its words change. */
  picture: {
    url: "/link-preview.png",
    width: 1200,
    height: 630,
    alt: "Harsh Panchal, platform engineer in Toronto. A subway train at night on a yellow line.",
  },
};

const resumeFile = "/Harsh_Panchal_Resume.pdf";

export const topBar = {
  name: "Harsh Panchal",
  menuLabel: "Main",
  // A phone only has room for the links marked onPhone.
  links: [
    { text: "Experience", href: "#experience", onPhone: false },
    { text: "Projects", href: "#projects", onPhone: true },
    { text: "Contact", href: "#contact", onPhone: false },
  ],
  themeButton: "Switch between light and dark",
  resume: { text: "Resume", href: resumeFile },
};

export const intro = {
  name: "Harsh Panchal",
  tagline: "Platform engineer in Toronto.",
  resume: { text: "View resume", href: resumeFile },
  experience: { text: "See my experience", href: "#experience" },
};

export type Job = {
  /** The stop on Line 1 nearest the office. See line-1.ts for the names. */
  stop: Stop;
  company: string;
  /** Shown instead of the company's name, to tell two jobs there apart. */
  heading?: string;
  /** A picture in public/logos of the symbol only, because the name is beside it. */
  logo?: string;
  headline: string;
  text: string;
  title: string;
  dates: string;
};

/**
 * Newest first. The page shows them in this order, and the train goes to each
 * one's station.
 */
export const jobs: Job[] = [
  {
    stop: "Bloor-Yonge",
    company: "Manulife",
    logo: "manulife.svg",
    headline: "Monitoring for the whole company.",
    text: "I build the New Relic alerts and dashboards for the team that watches Manulife's applications and servers. I also automate Power BI reporting for executive leadership, and build Copilot Studio bots that help staff understand their alerts.",
    title: "Associate Platform Engineer",
    dates: "July 2026 to now",
  },
  {
    stop: "Union",
    company: "Sun Life",
    logo: "sun-life.svg",
    headline: "2,000+ simulated users.",
    text: "I scripted LoadRunner tests to find performance bottlenecks, and moved manual deployment work into Ansible Tower.",
    title: "Site Reliability Analyst Intern",
    dates: "September to December 2025",
  },
  {
    stop: "Finch",
    company: "Ontario Ministry of Health",
    logo: "ontario.svg",
    headline: "At least 50% less manual work.",
    text: "I automated data catalog updates, and built Python and SQL pipelines in Databricks for 10+ large datasets.",
    title: "Data Engineer Intern",
    dates: "May to August 2024",
  },
  {
    stop: "Bloor-Yonge",
    company: "Manulife",
    heading: "Manulife, the first time",
    logo: "manulife.svg",
    headline: "One status page for 200+ employees.",
    text: "I led its development in Angular and TypeScript, and it's still in use. I also wrote the scripts that shut Kubernetes clusters down overnight.",
    title: "Platform Reliability Engineer Intern",
    dates: "September 2023 to April 2024",
  },
];

/** What a job's own address ends with, such as #sun-life. */
export const jobId = (i: number) =>
  i === 0
    ? "experience"
    : (jobs[i].heading ?? jobs[i].company).toLowerCase().replace(/[^a-z0-9]+/g, "-");

const inWords = (n: number) =>
  ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"][n] ?? `${n}`;
const count = (n: number, thing: string) => `${inWords(n)} ${thing}${n === 1 ? "" : "s"}.`;
const times = (n: number) => (n === 1 ? "" : n === 2 ? ", twice" : `, ${n} times`);

/** Every stop with a job, in the order the line reaches them. */
const workStops = stops
  .map(({ name }) => {
    const here = jobs.flatMap((job, i) => (job.stop === name ? [{ ...job, i }] : []));
    const companies = [...new Set(here.map((job) => job.company))].map((company) => {
      const theirs = here.filter((job) => job.company === company);
      // The link goes to the newest job there.
      return { text: company + times(theirs.length), logo: theirs[0].logo, href: `#${jobId(theirs[0].i)}` };
    });
    return { name, companies };
  })
  .filter(({ companies }) => companies.length > 0);

/** The map of the whole line. It counts the jobs itself, so it's never out of date. */
export const map = {
  heading: `${count(jobs.length, "job")} ${count(workStops.length, "stop")}`,
  workStops,
  /** The rest of the line's names, which are only shown around the 3D map */
  otherStops: stops.map(({ name }) => name).filter((name) => !workStops.some((stop) => stop.name === name)),
};

/** Under a station's name, and on the first station until someone tries it */
export const station = {
  name: (stop: Stop) => `${stop} station`,
  hint: {
    mouse: "Drag to turn. Click the train to open its doors.",
    touch: "Drag to turn. Tap the train to open its doors.",
  },
};

/**
 * A project is shown on a laptop, with figures, or on phones, with a paragraph.
 * Its screenshots go in public/screenshots and show made-up data. A laptop needs
 * 1920 by 1080, and phones need about 780 by 1480.
 */
export type Project = {
  name: string;
  code: string;
  /**
   * The laptop follows the page's theme. Phones show both at once. `alt` says
   * what's in the picture, for people who can't see it.
   */
  pictures: { light: string; dark: string; alt: string };
} & (
  | {
      shownOn: "laptop";
      tagline: string;
      facts: { figure: string; text: string }[];
    }
  | { shownOn: "phones"; headline: string; text: string }
);

export const codeLink = "See the code";

export const projects: Project[] = [
  {
    name: "OneFinance",
    code: "https://github.com/HarshPanchal01/OneFinance",
    shownOn: "laptop",
    pictures: {
      light: "/screenshots/onefinance-light.webp",
      dark: "/screenshots/onefinance-dark.webp",
      alt: "The OneFinance dashboard, showing income, expenses, net worth, recent transactions, spending and upcoming bills.",
    },
    tagline: "All your money in one private app.",
    facts: [
      { figure: "50 ms", text: "or less to search 50,000 encrypted transactions" },
      { figure: "380+", text: "automated tests on every change" },
      { figure: "7", text: "releases for Windows and Linux" },
    ],
  },
  {
    name: "OnPace",
    code: "https://github.com/HarshPanchal01/OnPace",
    shownOn: "phones",
    pictures: {
      light: "/screenshots/onpace-light.webp",
      dark: "/screenshots/onpace-dark.webp",
      alt: "OnPace on a phone, showing a calendar of the month and how close the target is.",
    },
    headline: "Know early if you'll miss your target.",
    text: "A habit and attendance tracker that runs on Cloudflare, with sign-in checked twice. A release takes under a minute, and only goes live if 516 tests pass.",
  },
];

export const ai = {
  heading: "I build with AI. Then I make it prove itself.",
  text: "I direct Claude Code from a written spec, and I make the design decisions and keep a log of why. Automated tests check every change. At work, I build Copilot Studio bots for other teams.",
};

/** A name, with a picture in public/logos. */
export type Tool = { name: string; logo?: string };

/**
 * Two have no logo of their own. LoadRunner has its maker's, OpenText, and SQL
 * has a plain database symbol.
 */
export const tools: {
  heading: string;
  groups: { name: string; items: Tool[] }[];
  education: string;
} = {
  heading: "Tools I use.",
  groups: [
    {
      name: "Platform",
      items: [
        { name: "New Relic", logo: "new-relic.svg" },
        { name: "Moogsoft", logo: "moogsoft.webp" },
        { name: "xMatters", logo: "xmatters.webp" },
        { name: "ServiceNow", logo: "servicenow.webp" },
        { name: "Azure", logo: "azure.svg" },
        { name: "Kubernetes", logo: "kubernetes.svg" },
        { name: "Docker", logo: "docker.svg" },
        { name: "Ansible Tower", logo: "ansible.svg" },
        { name: "GitHub Actions", logo: "github-actions.svg" },
        { name: "Artifactory", logo: "artifactory.svg" },
        { name: "LoadRunner", logo: "opentext.webp" },
        { name: "Linux", logo: "linux.webp" },
        { name: "Windows Server", logo: "windows.svg" },
        { name: "Bash", logo: "bash.svg" },
      ],
    },
    {
      name: "Data",
      items: [
        { name: "Python", logo: "python.svg" },
        { name: "SQL", logo: "database.svg" },
        { name: "Databricks", logo: "databricks.svg" },
        { name: "SQL Server", logo: "sql-server.svg" },
        { name: "Power BI", logo: "power-bi.svg" },
      ],
    },
    {
      name: "Software and AI",
      items: [
        { name: "TypeScript", logo: "typescript.svg" },
        { name: "JavaScript", logo: "javascript.svg" },
        { name: "Java", logo: "java.svg" },
        { name: "React", logo: "react.svg" },
        { name: "Vue", logo: "vue.svg" },
        { name: "Angular", logo: "angular.svg" },
        { name: "Electron", logo: "electron.svg" },
        { name: "Power Apps", logo: "power-apps.svg" },
        { name: "Claude Code", logo: "claude.svg" },
        { name: "Copilot Studio", logo: "copilot-studio.svg" },
      ],
    },
  ],
  education:
    "Bachelor of Science in Computer Science, University of Ontario Institute of Technology, 2021 to 2026.",
};

/** The page for a wrong address, such as a mistyped or very old link. */
export const wrongAddress = {
  tabTitle: "Page not found",
  heading: "There's no page here.",
  text: "The address may have a typo, or the page may be gone.",
  home: { text: "Go to the site", href: "/" },
  resume: { text: "View resume", href: resumeFile },
};

export const contact = {
  heading: "Let's talk.",
  email: "harshpanchalv@gmail.com",
  links: [
    { text: "GitHub", href: "https://github.com/HarshPanchal01" },
    { text: "LinkedIn", href: "https://www.linkedin.com/in/HarshPanchal01" },
  ],
  screenshotNote: "The data in the app screenshots is made up.",
  // The map's data is free to use as long as the page says this.
  mapNote: "Contains information licensed under the Open Government Licence – Toronto.",
};
