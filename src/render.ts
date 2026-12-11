// Turns src/content.ts into HTML strings. Runs at build time (see vite.config.ts).
// No DOM APIs here: this file runs in Node, not in the browser.
import {
  about,
  caseFiles,
  contact,
  drawers,
  hackathons,
  identity,
  nav,
  ribbons,
  site,
  type CaseFile,
} from './content.ts';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const pad = (n: number) => String(n).padStart(2, '0');
const total = pad(caseFiles.length);

const ext = (href: string) => (href.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : '');

function sectionLabel(num: string, text: string) {
  return `<p class="label">// ${num} — ${esc(text)}</p>`;
}

export function renderHead(): string {
  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: identity.name,
    jobTitle: identity.roleLine,
    url: site.url,
    email: `mailto:${contact.email}`,
    address: { '@type': 'PostalAddress', addressLocality: 'Bengaluru', addressCountry: 'IN' },
    alumniOf: { '@type': 'CollegeOrUniversity', name: 'Acharya Institute of Technology' },
    knowsLanguage: identity.languages,
    sameAs: [contact.github, contact.linkedin],
  };
  return `
    <title>${esc(site.title)}</title>
    <meta name="description" content="${esc(site.description)}" />
    <link rel="canonical" href="${site.url}" />
    <meta name="theme-color" content="${site.themeColor}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${esc(site.title)}" />
    <meta property="og:description" content="${esc(site.description)}" />
    <meta property="og:url" content="${site.url}" />
    <meta property="og:image" content="${site.ogImage}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(site.title)}" />
    <meta name="twitter:description" content="${esc(site.description)}" />
    <meta name="twitter:image" content="${site.ogImage}" />
    <script type="application/ld+json">${JSON.stringify(person)}</script>
    <script>document.documentElement.classList.add('js');try{if(sessionStorage.getItem('lab-booted'))document.documentElement.classList.add('booted')}catch(e){}</script>`;
}

function renderHeader() {
  const links = nav
    .map(
      (n) =>
        `<li><a href="#${n.id}" data-nav="${n.id}"><span class="nav__num">[${n.num}]</span> ${esc(n.label)}</a></li>`,
    )
    .join('');
  return `
  <header class="topbar">
    <a class="topbar__brand" href="#index">${esc(identity.name.toUpperCase())} — PORTFOLIO</a>
    <nav class="topbar__nav" aria-label="Sections">
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav-list">Menu</button>
      <ul id="nav-list" class="nav-list">${links}</ul>
    </nav>
    <p class="clock" aria-label="Time in Bengaluru"><span class="dot dot--blink" aria-hidden="true"></span><span>BLR</span> <time data-clock>--:--:--</time> <span>IST</span></p>
  </header>`;
}

function renderHero() {
  return `
  <section id="index" class="hero" aria-labelledby="hero-title" data-section="01">
    <div class="hero__giant" aria-hidden="true"><span class="giant giant--outline">${identity.firstName}</span><span class="giant giant--fill">${identity.firstName}</span></div>
    <div class="hero__orb" aria-hidden="true"><div class="orb-fallback"></div></div>
    <div class="container hero__inner">
      <div class="hero__copy">
        <h1 id="hero-title" class="sr-only">${esc(identity.name)}</h1>
        <p class="label">// ${esc(identity.label)}</p>
        <p class="hero__headline">${esc(identity.headline)}</p>
        <div class="hero__actions">
          <a class="btn btn--solid" href="${contact.resume}"${ext(contact.resume)}>View Résumé ↗</a>
          <a class="btn btn--line" href="#case-files">Open Case Files ↓</a>
        </div>
      </div>
      <p class="hero__status label"><span class="dot dot--pulse" aria-hidden="true"></span>Status: ${esc(identity.status)}</p>
    </div>
  </section>`;
}

function ribbon(words: string[], cls: string) {
  const line = words.map((w) => `<span>${esc(w)}</span><span class="ribbon__sep" aria-hidden="true">•</span>`).join('');
  // First track is read by screen readers; the copy is decoration for the loop.
  return `<div class="ribbon ${cls}"><div class="ribbon__track">${line}</div><div class="ribbon__track" aria-hidden="true">${line}</div></div>`;
}

function renderAbout() {
  const facts = about.facts.map((f) => `<li>${esc(f)}</li>`).join('');
  const stats = about.stats
    .map(
      (s) =>
        `<li class="stat"><span class="stat__value" data-count="${s.value}">${s.value}</span><span class="stat__label">${esc(s.label)}${s.extra ? ` <em>(${esc(s.extra)})</em>` : ''}</span></li>`,
    )
    .join('');
  return `
  <section id="about" class="about" aria-labelledby="about-title" data-section="02">
    <div class="ribbons">
      <p class="sr-only">Skills and tools</p>
      ${ribbon(ribbons.a, 'ribbon--a')}
      ${ribbon(ribbons.b, 'ribbon--b')}
      <div class="ribbons__phone" aria-hidden="true"><div class="phone-fallback"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div>
    </div>
    <div class="container about__grid">
      <div class="about__head">
        ${sectionLabel('02', 'About')}
        <h2 id="about-title" class="title">About</h2>
      </div>
      <div class="about__body">
        <p class="about__text">${esc(about.text)}</p>
        <ul class="facts">${facts}</ul>
      </div>
      <ul class="stats">${stats}</ul>
    </div>
  </section>`;
}

function renderRecord() {
  const items = hackathons
    .map((h) => {
      const win = Boolean(h.tag);
      return `
      <li class="entry${win ? ' entry--win' : ''}">
        <p class="entry__date">${esc(h.date)}</p>
        <div class="entry__body">
          <h3 class="entry__event">${esc(h.event)}${win ? ` <span class="tag tag--accent">${esc(h.tag!)}</span>` : ''}</h3>
          <p class="entry__place">${esc(h.place)}${h.note ? ` · ${esc(h.note)}` : ''}</p>
          ${h.result ? `<p class="entry__result">${esc(h.result)}</p>` : ''}
        </div>
      </li>`;
    })
    .join('');
  return `
  <section id="service-record" class="record" aria-labelledby="record-title" data-section="03">
    <div class="container record__grid">
      <div class="record__head">
        <p class="label">// Service record</p>
        <h2 id="record-title" class="title">Service record <span class="count">[${hackathons.length} entries]</span></h2>
        <p class="record__intro">Hackathons and competitions, newest first.</p>
      </div>
      <div class="timeline">
        <span class="timeline__line" aria-hidden="true"></span>
        <ol class="timeline__list">${items}</ol>
      </div>
    </div>
  </section>`;
}

function linkRow(f: CaseFile, withOpen: boolean) {
  const links = f.links
    .map((l) => `<a class="btn btn--line btn--sm" href="${l.href}"${ext(l.href)}>${esc(l.label)} ↗</a>`)
    .join('');
  const note = f.linksNote ? `<p class="classified">${esc(f.linksNote)}</p>` : '';
  const open = withOpen
    ? `<button class="btn btn--ghost btn--sm" type="button" data-open-file="${f.id}" aria-haspopup="dialog">+ Open file</button>`
    : '';
  return `<div class="file__links">${links}${note}${open}</div>`;
}

function renderCaseFiles() {
  const cards = caseFiles
    .map((f, i) => {
      const n = pad(i + 1);
      return `
      <article class="file" id="file-${f.id}" data-file="${f.id}" aria-labelledby="file-${f.id}-title">
        <div class="file__object" aria-hidden="true"><span class="file__glyph">${n}</span></div>
        <div class="file__card">
          <header class="file__meta">
            <span>File ${n} / ${total}</span>
            ${f.badge ? `<span class="tag${/1st|best/i.test(f.badge) ? ' tag--accent' : ''}">${esc(f.badge)}</span>` : ''}
          </header>
          <h3 class="file__title" id="file-${f.id}-title">${esc(f.title)}</h3>
          <p class="file__summary">${esc(f.summary)}</p>
          ${f.detail ? `<p class="file__detail">${esc(f.detail)}</p>` : ''}
          <p class="file__stack"><span class="file__stack-label">Stack</span> ${f.stack.map(esc).join(' · ')}</p>
          ${linkRow(f, true)}
        </div>
      </article>`;
    })
    .join('');

  const grid = caseFiles
    .map(
      (f, i) => `
      <li class="grid-card">
        <p class="grid-card__meta"><span>File ${pad(i + 1)}</span>${f.badge ? `<span>${esc(f.badge)}</span>` : ''}</p>
        <h3 class="grid-card__title">${esc(f.title)}</h3>
        <p class="grid-card__summary">${esc(f.summary)}</p>
        <p class="file__stack">${f.stack.map(esc).join(' · ')}</p>
        ${linkRow(f, true)}
      </li>`,
    )
    .join('');

  const index = caseFiles
    .map((f, i) => `<li><button type="button" class="files__jump" data-jump="${i}"><span>${pad(i + 1)}</span> ${esc(f.title)}</button></li>`)
    .join('');

  return `
  <section id="case-files" class="files" aria-labelledby="files-title" data-section="04">
    <div class="files__stage">
      <div class="container files__stage-inner">
        <div class="files__side">
          <div class="files__head">
            <div class="files__icon" aria-hidden="true"></div>
            <div>
              ${sectionLabel('03', 'Case files')}
              <h2 id="files-title" class="title">Case Files</h2>
              <p class="label label--muted">// ${caseFiles.length} files on the desk</p>
            </div>
          </div>
          <ol class="files__index" aria-label="Jump to a case file">${index}</ol>
        </div>
        <div class="files__list">${cards}</div>
      </div>
    </div>
    <div class="container">
      <div class="files__more">
        <button class="btn btn--line" type="button" data-grid-toggle aria-expanded="false" aria-controls="files-grid">View all files ↓</button>
      </div>
      <div class="files__grid-wrap" id="files-grid" hidden>
        <ul class="files__grid">${grid}</ul>
      </div>
    </div>
  </section>`;
}

function renderStack() {
  const totalTools = drawers.reduce((n, d) => n + d.items.length, 0);
  const rows = drawers
    .map(
      (d, i) => `
      <li class="drawer" data-drawer="${d.id}">
        <h3 class="drawer__label"><span class="drawer__num">${pad(i + 1)}</span> ${esc(d.label)} <span class="count">(${d.items.length})</span></h3>
        <ul class="chips">${d.items.map((it) => `<li class="chip">${esc(it)}</li>`).join('')}</ul>
      </li>`,
    )
    .join('');
  return `
  <section id="stack" class="stack" aria-labelledby="stack-title" data-section="05">
    <div class="container stack__grid">
      <div class="stack__panel">
        <div class="stack__head">
          ${sectionLabel('04', 'Stack')}
          <h2 id="stack-title" class="title">Stack</h2>
        </div>
        <ol class="cabinet">${rows}</ol>
        <p class="label label--muted stack__total">${totalTools} tools · ${drawers.length} drawers</p>
      </div>
    </div>
  </section>`;
}

function renderContact() {
  return `
  <section id="contact" class="contact" aria-labelledby="contact-title" data-section="06">
    <div class="contact__scene" aria-hidden="true"><div class="stars-fallback"></div><div class="terrain-fallback"></div></div>
    <div class="container">
      <div class="contact__card">
        <p class="label label--accent">// ${esc(contact.label)}</p>
        <h2 id="contact-title" class="contact__title">${esc(contact.heading)}</h2>
        <p class="contact__text">${esc(contact.text)}</p>
        <div class="contact__actions">
          <div class="copy">
            <a class="copy__email" href="mailto:${contact.email}">${esc(contact.email)}</a>
            <button class="copy__btn" type="button" data-copy="${contact.email}" aria-label="Copy email address">⧉ <span data-copy-label>Copy</span></button>
          </div>
          <a class="btn btn--line" href="${contact.github}"${ext(contact.github)}>GitHub ↗</a>
          <a class="btn btn--line" href="${contact.linkedin}"${ext(contact.linkedin)}>LinkedIn ↗</a>
          <a class="btn btn--solid" href="${contact.resume}"${ext(contact.resume)}>Résumé ↗</a>
        </div>
        <p class="sr-only" aria-live="polite" data-copy-status></p>
      </div>
    </div>
  </section>`;
}

function renderFooter() {
  return `
  <footer class="footer">
    <div class="container footer__row">
      <p>© 2026 ${esc(identity.name)} · Built with Three.js, GSAP &amp; Lenis</p>
      <p class="clock"><span>BLR</span> <time data-clock>--:--:--</time> <span>IST</span></p>
      <a href="#index" data-top>Back to top ↑</a>
    </div>
  </footer>`;
}

function renderDialog() {
  return `
  <dialog class="dossier" id="file-dialog" aria-labelledby="dossier-title">
    <div class="dossier__inner">
      <header class="dossier__bar">
        <p class="dossier__meta" data-d="meta"></p>
        <button class="btn btn--line btn--sm" type="button" data-close>Close <span aria-hidden="true">✕</span></button>
      </header>
      <h2 class="dossier__title" id="dossier-title" data-d="title"></h2>
      <p class="dossier__badge tag tag--accent" data-d="badge"></p>
      <p class="dossier__summary" data-d="summary"></p>
      <p class="dossier__detail" data-d="detail"></p>
      <p class="label">Stack</p>
      <ul class="chips" data-d="stack"></ul>
      <div class="file__links" data-d="links"></div>
    </div>
  </dialog>`;
}

export function renderPage(): string {
  return `
  <div class="loader" aria-hidden="true">
    <pre class="loader__log" data-loader-log></pre>
    <p class="loader__count"><span data-loader-count>000</span></p>
  </div>
  <a class="skip-link" href="#main">Skip to content</a>
  <div class="progress" aria-hidden="true"><span class="progress__bar"></span></div>
  <div class="gl" id="gl" aria-hidden="true"></div>
  <div class="scrim" aria-hidden="true"></div>
  <div class="grain" aria-hidden="true"></div>
  ${renderHeader()}
  <main id="main" tabindex="-1">
    ${renderHero()}
    ${renderAbout()}
    ${renderRecord()}
    ${renderCaseFiles()}
    ${renderStack()}
    ${renderContact()}
  </main>
  ${renderFooter()}
  <p class="section-counter" aria-hidden="true">[<span data-counter>01</span>/06]</p>
  ${renderDialog()}`;
}
