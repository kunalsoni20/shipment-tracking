// The public website shown before login: Home, Features, About and Contact.
// All the text comes from content.js, so this file only decides the layout.
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { site } from './content.js';
import './theme.css';
import './site.css';

// Shared frame for every website page: top menu, page content, footer.
export function SiteLayout() {
  const [open, setOpen] = useState(false); // mobile menu open or closed
  const { pathname } = useLocation();

  // When the page changes, close the mobile menu and go back to the top.
  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="site">
      <header className="site-nav">
        <div className="site-wrap site-nav-inner">
          <Link to="/" className="site-logo">
            <span className="site-logo-mark">{site.mark}</span>
            {site.name}
          </Link>
          <button
            className="site-menu-btn"
            aria-label="Open menu"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            ☰
          </button>
          <nav className={open ? 'open' : ''}>
            {site.nav.map((link) => (
              <NavLink key={link.to} to={link.to} end>
                {link.label}
              </NavLink>
            ))}
            <Link to={site.cta.to} className="site-btn primary small">
              {site.cta.label}
            </Link>
          </nav>
        </div>
      </header>

      <main className="site-main">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="site-wrap site-footer-inner">
          <div>
            <strong>{site.name}</strong>
            <p>{site.footer}</p>
          </div>
          <div className="site-footer-links">
            {site.nav.map((link) => (
              <Link key={link.to} to={link.to}>
                {link.label}
              </Link>
            ))}
            <Link to={site.cta.to}>{site.cta.label}</Link>
          </div>
        </div>
        <div className="site-wrap site-copy">
          © {new Date().getFullYear()} {site.name}. A portfolio project by {site.developer.name}.
        </div>
      </footer>
    </div>
  );
}

// Dark title band used at the top of the Features, About and Contact pages.
function PageHead({ title, text }) {
  return (
    <section className="site-pagehead">
      <div className="site-wrap">
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
    </section>
  );
}

// heroExtra lets a project put something extra in the hero (for example a search box).
export function HomePage({ heroExtra }) {
  return (
    <>
      <section className="site-hero">
        <div className="site-wrap">
          <span className="site-eyebrow">{site.eyebrow}</span>
          <h1>{site.headline}</h1>
          <p>{site.tagline}</p>
          {heroExtra}
          <div className="site-actions">
            <Link to={site.cta.to} className="site-btn primary">
              {site.cta.label}
            </Link>
            <Link to="/features" className="site-btn ghost">
              See all features
            </Link>
          </div>
          <p className="site-hint">{site.demoHint}</p>
        </div>
      </section>

      <section className="site-stats">
        <div className="site-wrap site-stats-grid">
          {site.stats.map((s) => (
            <div key={s.label}>
              <strong>{s.value}</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="site-section">
        <div className="site-wrap">
          <h2>Who is {site.name} for?</h2>
          <p className="site-lead">{site.audienceLead}</p>
          <div className="site-grid">
            {site.audience.map((a) => (
              <article key={a.who} className="site-card">
                <h3>{a.who}</h3>
                <p>{a.text}</p>
              </article>
            ))}
          </div>
          <div className="site-problems">
            <h3>Problems it solves</h3>
            <ul>
              {site.problems.map((p) => (
                <li key={p.problem}>
                  <b>{p.problem}</b> {p.answer}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="site-section soft">
        <div className="site-wrap">
          <h2>What you can do with {site.name}</h2>
          <p className="site-lead">{site.featuresLead}</p>
          <div className="site-grid">
            {site.features.slice(0, 6).map((f) => (
              <article key={f.title} className="site-card">
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="site-section">
        <div className="site-wrap">
          <h2>How it works</h2>
          <div className="site-steps">
            {site.steps.map((step, i) => (
              <div key={step.title} className="site-step">
                <span className="site-step-no">{i + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            ))}
          </div>
          <p className="site-more">
            <Link to="/how-to-use" className="site-btn outline small">
              Read the full step-by-step guide
            </Link>
          </p>
        </div>
      </section>

      <section className="site-section soft">
        <div className="site-wrap">
          <h2>Built with</h2>
          <div className="site-chips">
            {site.stack.map(([label, value]) => (
              <span key={label} className="site-chip">
                <b>{label}</b> {value}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="site-band">
        <div className="site-wrap">
          <h2>{site.bandTitle}</h2>
          <Link to={site.cta.to} className="site-btn primary">
            {site.cta.label}
          </Link>
        </div>
      </section>
    </>
  );
}

export function FeaturesPage() {
  return (
    <>
      <PageHead title="Features" text={site.featuresLead} />
      <section className="site-section">
        <div className="site-wrap site-grid two">
          {site.features.map((f) => (
            <article key={f.title} className="site-card">
              <h3>{f.title}</h3>
              <p>{f.text}</p>
              <ul>
                {f.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

// Step-by-step instructions, one card for each kind of user.
export function HowToUsePage() {
  return (
    <>
      <PageHead title="How to use" text={`Step-by-step instructions for each kind of ${site.name} user.`} />
      <section className="site-section">
        <div className="site-wrap">
          <div className="site-start">
            <h3>Getting started</h3>
            <ol>
              {site.gettingStarted.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
          <div className="site-grid two">
            {site.guide.map((g) => (
              <article key={g.role} className="site-card">
                <h3>{g.role}</h3>
                <p>{g.intro}</p>
                <ol>
                  {g.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="site-band">
        <div className="site-wrap">
          <h2>{site.bandTitle}</h2>
          <Link to={site.cta.to} className="site-btn primary">
            {site.cta.label}
          </Link>
        </div>
      </section>
    </>
  );
}

export function AboutPage() {
  const dev = site.developer;
  return (
    <>
      <PageHead title="About" text={`Why ${site.name} was built and what is inside it.`} />
      <section className="site-section">
        <div className="site-wrap site-grid two">
          <article className="site-card">
            <h3>About the project</h3>
            {site.about.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <h3>Who can use it</h3>
            <ul>
              {site.audience.map((a) => (
                <li key={a.who}>
                  <b>{a.who}:</b> {a.text}
                </li>
              ))}
            </ul>
          </article>
          <article className="site-card">
            <h3>Technology</h3>
            <table className="site-table">
              <tbody>
                {site.stack.map(([label, value]) => (
                  <tr key={label}>
                    <th>{label}</th>
                    <td>{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </article>
        </div>
      </section>
      <section className="site-section soft">
        <div className="site-wrap">
          <article className="site-card site-dev">
            <span className="site-avatar">{dev.name.charAt(0)}</span>
            <div>
              <h3>{dev.name}</h3>
              <p className="site-role">{dev.role}</p>
              <p>{dev.bio}</p>
              <Link to="/contact" className="site-btn outline small">
                Get in touch
              </Link>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}

export function ContactPage() {
  const dev = site.developer;
  const [form, setForm] = useState({ name: '', message: '' });
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  // There is no mail server in this project, so the form opens the visitor's
  // own email app with the message already filled in.
  function send(e) {
    e.preventDefault();
    const subject = encodeURIComponent(`${site.name}: message from ${form.name}`);
    const body = encodeURIComponent(form.message);
    window.location.href = `mailto:${dev.email}?subject=${subject}&body=${body}`;
  }

  const details = [
    ['Email', dev.email, `mailto:${dev.email}`],
    ['GitHub', dev.github.replace('https://', ''), dev.github],
    ['LinkedIn', dev.linkedin.replace('https://', ''), dev.linkedin],
    ['Location', dev.location, null],
  ];

  return (
    <>
      <PageHead title="Contact" text="Questions about this project, or want to talk about a role? Get in touch." />
      <section className="site-section">
        <div className="site-wrap site-grid two">
          <article className="site-card">
            <h3>Contact details</h3>
            <table className="site-table">
              <tbody>
                {details.map(([label, text, href]) => (
                  <tr key={label}>
                    <th>{label}</th>
                    <td>
                      {href ? (
                        <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">
                          {text}
                        </a>
                      ) : (
                        text
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </article>
          <form className="site-card site-form" onSubmit={send}>
            <h3>Send a message</h3>
            <label>
              Your name
              <input value={form.name} onChange={set('name')} required />
            </label>
            <label>
              Message
              <textarea rows={5} value={form.message} onChange={set('message')} required />
            </label>
            <button className="site-btn primary">Open in email app</button>
            <p className="site-note">This opens your email app with the message ready to send.</p>
          </form>
        </div>
      </section>
    </>
  );
}
