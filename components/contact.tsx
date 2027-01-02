import { contact } from "@/content/site";

export function Contact() {
  return (
    <footer id="contact">
      <div>
        <h2>{contact.heading}</h2>
        <p>
          <a className="mail" href={`mailto:${contact.email}`}>
            {contact.email}
          </a>
        </p>
        <p className="links">
          {contact.links.map((link) => (
            <a key={link.href} href={link.href}>
              {link.text}
            </a>
          ))}
        </p>
        <small>
          {contact.screenshotNote}
          <br />
          {contact.mapNote}
        </small>
      </div>
    </footer>
  );
}
