import { ThemeButton } from "@/components/theme-button";
import { topBar } from "@/content/site";

export function TopBar() {
  return (
    <header className="bar">
      <div>
        <a className="name" href="#top">
          {topBar.name}
        </a>
        <nav aria-label={topBar.menuLabel}>
          {topBar.links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={link.onPhone ? undefined : "not-on-phone"}
            >
              {link.text}
            </a>
          ))}
          <ThemeButton label={topBar.themeButton} />
          <a className="pill" href={topBar.resume.href}>
            {topBar.resume.text}
          </a>
        </nav>
      </div>
    </header>
  );
}
