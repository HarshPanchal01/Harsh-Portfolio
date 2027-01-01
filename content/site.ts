// Every word on the page, and every link, lives in this file.
// Components only decide where things go, so changing the site's text
// never means touching them. Titles, dates and figures must match the resume.

/** The three kinds of work. Each has one colour, used everywhere it appears. */
export const lines = {
  platform: { name: "Platform", color: "#e0262b" },
  data: { name: "Data", color: "#1670f0" },
  software: { name: "Software", color: "#ffb800" },
} as const;

export type Line = keyof typeof lines;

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
    alt: "Harsh Panchal, platform engineer in Toronto. A train at night on a red, a blue and a yellow line.",
  },
};

const resumeFile = "/Harsh_Panchal_Resume.pdf";

export const topBar = {
  name: "Harsh Panchal",
  menuLabel: "Main",
  // A phone only has room for the links marked onPhone.
  links: [
    { text: "Work", href: "#work", onPhone: false },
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
  work: { text: "See my work", href: "#work" },
  linesHeading: "Three lines of work.",
};

export type Job = {
  /** The lines its station sits on. The first is the train that pulls in. */
  lines: [Line, ...Line[]];
  company: string;
  headline: string;
  text: string;
  title: string;
  dates: string;
};

/** Newest first. The page shows them in this order, each with its own station. */
export const jobs: Job[] = [
  {
    lines: ["platform", "data"],
    company: "Manulife",
    headline: "Monitoring for the whole company.",
    text: "I build the New Relic alerts and dashboards for the team that watches Manulife's applications and servers. I also automate Power BI reporting for executive leadership, and build Copilot Studio bots that help staff understand their alerts.",
    title: "Associate Platform Engineer",
    dates: "July 2026 to now",
  },
  {
    lines: ["platform"],
    company: "Sun Life",
    headline: "2,000+ simulated users.",
    text: "I scripted LoadRunner tests to find performance bottlenecks, and moved manual deployment work into Ansible Tower.",
    title: "Site Reliability Analyst Intern",
    dates: "September to December 2025",
  },
  {
    lines: ["data"],
    company: "Ontario Ministry of Health",
    headline: "At least 50% less manual work.",
    text: "I automated data catalog updates, and built Python and SQL pipelines in Databricks for 10+ large datasets.",
    title: "Data Engineer Intern",
    dates: "May to August 2024",
  },
  {
    lines: ["software", "platform"],
    company: "Manulife, the first time",
    headline: "One status page for 200+ employees.",
    text: "I led its development in Angular and TypeScript, and it's still in use. I also wrote the scripts that shut Kubernetes clusters down overnight.",
    title: "Platform Reliability Engineer Intern",
    dates: "September 2023 to April 2024",
  },
];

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

export const tools: {
  heading: string;
  groups: { line: Line; name: string; items: string[] }[];
  education: string;
} = {
  heading: "Tools I use.",
  groups: [
    {
      line: "platform",
      name: "Platform",
      items: [
        "New Relic",
        "Moogsoft",
        "xMatters",
        "ServiceNow",
        "Azure",
        "Kubernetes",
        "Docker",
        "Ansible Tower",
        "GitHub Actions",
        "Artifactory",
        "LoadRunner",
        "Linux",
        "Windows Server",
        "Bash",
      ],
    },
    {
      line: "data",
      name: "Data",
      items: ["Python", "SQL", "Databricks", "SQL Server", "Power BI"],
    },
    {
      line: "software",
      name: "Software and AI",
      items: [
        "TypeScript",
        "JavaScript",
        "Java",
        "React",
        "Vue",
        "Angular",
        "Electron",
        "Power Apps",
        "Claude Code",
        "Copilot Studio",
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
};
