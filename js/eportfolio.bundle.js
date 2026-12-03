(() => {
  // js/passion-icons.js
  var S = (body) => `<svg class="pi" viewBox="0 0 96 96" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  var PASSION_ICONS = {
    volleyball: S(`
    <g class="pi-bounce">
      <circle cx="48" cy="40" r="24"/>
      <path d="M48 40Q47 26 58 18"/>
      <path d="M41 39Q42 25 51 16.5"/>
      <path d="M48 40Q35 43 27 55" class="pi-accent"/>
      <path d="M52 46Q40 51 34 61"/>
      <path d="M48 40Q59 46 70 50"/>
      <path d="M44 33Q58 36 71 33"/>
    </g>
    <ellipse class="pi-shadow" cx="48" cy="82" rx="16" ry="3"/>
    <path d="M14 84h68" stroke-dasharray="3 5"/>`),
    music: S(`
    <g class="pi-spin">
      <circle cx="44" cy="50" r="30"/>
      <circle cx="44" cy="50" r="22" stroke-dasharray="2 4"/>
      <circle cx="44" cy="50" r="15" stroke-dasharray="1 5"/>
      <circle cx="44" cy="50" r="7" class="pi-accent"/>
      <path d="M44 36v4"/>
    </g>
    <path d="M84 14v26l-14 14" />
    <rect x="64" y="52" width="8" height="6" rx="1" transform="rotate(45 68 55)"/>`),
    manga: S(`
    <rect x="16" y="12" width="64" height="72" rx="2"/>
    <path d="M16 40h64M48 40v44M16 62h32"/>
    <g class="pi-pop">
      <path d="M26 18h28a6 6 0 0 1 6 6v4a6 6 0 0 1-6 6H38l-6 5v-5h-6a6 6 0 0 1-6-6v-4a6 6 0 0 1 6-6z" class="pi-accent"/>
      <path d="M30 26h18" />
    </g>
    <path d="M56 70l8-14 8 14" />
    <path d="M24 50l6 6 8-10"/>`),
    cards: S(`
    <rect x="18" y="20" width="36" height="52" rx="4" transform="rotate(-10 36 46)"/>
    <g class="pi-tap">
      <rect x="40" y="22" width="36" height="52" rx="4"/>
      <rect x="45" y="27" width="26" height="20" rx="1"/>
      <path d="M58 52l3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1z" class="pi-accent"/>
    </g>`),
    secondhand: S(`
    <path d="M14 46V18a4 4 0 0 1 4-4h28l36 36-32 32z"/>
    <circle cx="28" cy="28" r="5"/>
    <g class="pi-spin pi-loop">
      <path d="M44 50a12 12 0 0 1 20-8" class="pi-accent"/>
      <path d="M64 36v6h-6" class="pi-accent"/>
      <path d="M64 58a12 12 0 0 1-20 8"/>
      <path d="M44 72v-6h6"/>
    </g>`)
  };

  // js/eportfolio.js
  var SHEETS = [
    ["welcome", "Welcome"],
    ["projects", "Projects"],
    ["career", "Career"],
    ["mobility", "Mobility"],
    ["passions", "Passions"],
    ["civic", "Civic Engagement"],
    ["bonus", "Off the record"]
  ];
  var $ = (s, r = document) => r.querySelector(s);
  var $$ = (s, r = document) => [...r.querySelectorAll(s)];
  var esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  var todos = [];
  var currentSheet = "welcome";
  var isTodo = (s) => typeof s === "string" && s.trim().startsWith("TODO");
  var todoBox = (s, inline = false) => {
    todos.push({ sheet: currentSheet, text: s.replace(/^TODO:?\s*/, "") });
    return `<span class="todo${inline ? " inline" : ""}" data-todo>${esc(s.replace(/^TODO:?\s*/, ""))}</span>`;
  };
  function txt(s, inline = false) {
    if (s == null || s === "")
      return "";
    if (isTodo(s))
      return todoBox(s, inline);
    const i = s.indexOf("TODO");
    if (i > 0)
      return esc(s.slice(0, i)) + todoBox(s.slice(i), true);
    return esc(s);
  }
  var link = (url, label, cls = "") => isTodo(url) ? todoBox(url, true) : `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`;
  function photo(src, todo, alt, cls = "", caption = "") {
    if (src)
      return `<figure class="ph ${cls}"><img src="${esc(src)}" alt="${esc(caption || alt)}" loading="lazy">${caption ? `<figcaption>${esc(caption)}</figcaption>` : ""}</figure>`;
    if (!todo)
      return "";
    return `<figure class="ph ph-empty ${cls}"><span class="ph-x" aria-hidden="true"></span>${todoBox(todo)}</figure>`;
  }
  function head(n, id, title, kicker) {
    return `<header class="sheet-head">
    <p class="sheet-no">Sheet ${n}/6 — ${esc(id)}</p>
    <h1>${title}</h1>
    ${kicker ? `<p class="kicker">${kicker}</p>` : ""}
  </header>`;
  }
  function apprenticeBanner(a, compact = false) {
    if (!a)
      return "";
    const side = (o, cls) => `<div class="ap-side ${cls}">
      <div class="ap-logo"><img src="${esc(o.logo)}" alt="${esc(o.name)} logo" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'ap-word',textContent:${esc(JSON.stringify(o.short || o.name))}}))"></div>
      <div class="ap-txt"><b>${esc(o.role)}</b><span>${esc(o.name)} · ${esc(o.full)}</span>${compact ? "" : `<small>${esc(o.detail)}</small>`}</div>
    </div>`;
    return `<section class="apprentice${compact ? " compact" : ""}" aria-label="Apprenticeship">
    ${side(a.school, "school")}
    <div class="ap-link" aria-hidden="true"><svg viewBox="0 0 120 24" preserveAspectRatio="none"><path class="ap-wire" d="M2 12 C 30 2, 50 22, 60 12 S 90 2, 118 12"/></svg><span class="ap-badge">${esc(a.label)}</span></div>
    ${side(a.company, "company")}
    ${compact ? "" : `<p class="ap-sum">${esc(a.summary)}</p>`}
  </section>`;
  }
  function welcome(d) {
    const { person: p, welcome: w } = d;
    return `${head(1, "Welcome", esc(p.name), esc(p.headline))}
  ${apprenticeBanner(d.apprentice)}
  <div class="grid-welcome">
    <aside class="card idcard">
      ${photo(p.photo, p.photoTodo, `Portrait of ${p.name}`, "portrait")}
      <dl class="facts">
        <dt>Based in</dt><dd>${esc(p.location)}</dd>
        <dt>Languages</dt><dd>${txt(p.languages, true)}</dd>
        <dt>Email</dt><dd>${isTodo(p.email) ? txt(p.email, true) : `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`}</dd>
        <dt>LinkedIn</dt><dd>${link(p.linkedin, "linkedin.com/in/jean-alet")}</dd>
        <dt>GitHub</dt><dd>${link(p.github, "GitHub")}</dd>
      </dl>
      <div class="doc-mini">${d.career.documents.slice(0, 2).map(doc).join("")}</div>
    </aside>
    <div class="welcome-main">
      <p class="uvp">${txt(p.uvp)}</p>
      <p class="lead">${txt(w.intro)}</p>
      <div class="npf">
        <article class="card"><h2 class="h-step"><span>01</span>Now</h2><p>${txt(w.now)}</p></article>
        <article class="card"><h2 class="h-step"><span>02</span>Past</h2><p>${txt(w.past)}</p></article>
        <article class="card"><h2 class="h-step"><span>03</span>Future</h2>
          <dl class="future">${w.future.map((f) => `<dt>${esc(f.term)}</dt><dd>${txt(f.text)}</dd>`).join("")}</dl></article>
      </div>
    </div>
  </div>
  <section class="card pitch" aria-labelledby="pitch-h">
    <h2 id="pitch-h" class="h-sec">Elevator pitch</h2>
    <p class="muted">${esc(w.pitch.note)}</p>
    ${video(w.pitch.video)}
    ${w.pitch.footnote ? `<p class="small muted pitch-foot">${esc(w.pitch.footnote)}</p>` : ""}
  </section>`;
  }
  function video(url) {
    if (!url || isTodo(url))
      return `<div class="video video-empty">${todoBox(url || "TODO: add the pitch video link")}</div>`;
    if (/\.(mp4|webm)$/i.test(url))
      return `<div class="video"><video controls preload="metadata" playsinline poster="${esc(url.replace(/\.(mp4|webm)$/i, "-poster.jpg"))}" src="${esc(url)}">Your browser can't play this video. <a href="${esc(url)}">Download it</a>.</video></div>`;
    const m = url.match(/\/d\/([\w-]+)/) || url.match(/[?&]id=([\w-]+)/);
    const src = m ? `https://drive.google.com/file/d/${m[1]}/preview` : url;
    return `<div class="video"><iframe src="${esc(src)}" title="Elevator pitch video" allow="autoplay; fullscreen" allowfullscreen loading="lazy"></iframe></div>
    <p class="small"><a href="${esc(url)}" target="_blank" rel="noopener">Open the video in a new tab ↗</a></p>`;
  }
  function projectBlock(f, id) {
    const steps = [
      ["Context", `<p>${txt(f.context)}</p>`],
      ["The problem", `<p>${txt(f.problem)}</p>`],
      ["What I did", `<ul class="ticks">${f.what.map((w) => `<li>${txt(w)}</li>`).join("")}</ul>`],
      ["Result", `<p>${txt(f.results)}</p>${f.status ? `<p class="small muted">${txt(f.status)}</p>` : ""}${f.next ? `<h4 class="h-sub">Next steps</h4><ul class="ticks">${f.next.map((w) => `<li>${txt(w)}</li>`).join("")}</ul>` : ""}`],
      ["What I learnt", `<p>${txt(f.learnt)}</p>`]
    ];
    return `<article class="project" id="${id}" aria-labelledby="${id}-h">
    <p class="proj-label">${esc(f.label)}</p>
    <h2 id="${id}-h" class="proj-name">${esc(f.name)}</h2>
    <p class="proj-tag">${esc(f.tagline)} <span class="proj-dates">${esc(f.dates || "")}</span></p>
    <div class="pipeline" role="img" aria-label="Steps: ${esc(f.pipeline.join(", then "))}">
      ${f.pipeline.map((x, i) => `<span class="pipe-step" style="--i:${i}">${esc(x)}</span>`).join('<span class="pipe-arrow" aria-hidden="true"></span>')}
    </div>
    <div class="grid-2">
      <ol class="proj-steps">${steps.map(([h, body], i) => `<li class="block"><h3 class="h-sec"><span class="step-no">${i + 1}</span>${h}</h3>${body}</li>`).join("")}</ol>
      <aside class="side">
        <div class="card"><h3 class="h-sec">My role</h3><p>${txt(f.role)}</p>${f.team ? `<p class="small">${txt(f.team, true)}</p>` : ""}</div>
        <div class="card"><h3 class="h-sec">Tools</h3><ul class="chips">${f.stack.map((x) => isTodo(x) ? `<li class="chip-todo">${todoBox(x, true)}</li>` : `<li>${esc(x)}</li>`).join("")}</ul></div>
        ${f.repo ? `<div class="card"><h3 class="h-sec">Code</h3><p>${link(f.repo, "Repository on GitHub ↗")}</p></div>` : ""}
        ${f.images?.length ? `<div class="gallery">${f.images.map((im) => photo(im.src, im.todo, `${f.name} screenshot`, "", im.caption)).join("")}</div>` : ""}
      </aside>
    </div>
  </article>`;
  }
  function projects(d) {
    const P = d.projects;
    return `${head(2, "Projects", "Projects", esc(P.intro))}
  <nav class="proj-jump" aria-label="Projects on this sheet">
    <a href="#projects" data-jump="p-company">1 · ${esc(P.company.name)}</a>
    <a href="#projects" data-jump="p-volley">2 · ${esc(P.featured.name)}</a>
    <a href="#projects" data-jump="p-more">Other projects & internships</a>
  </nav>
  ${projectBlock(P.company, "p-company")}
  ${projectBlock(P.featured, "p-volley")}
  <section class="card spec"><h2 class="h-sec">${esc(P.specialty.title)}</h2><p>${txt(P.specialty.text)}</p></section>
  <section class="block" id="p-more" aria-labelledby="p-more-h"><h2 id="p-more-h" class="h-sec">Other projects & internships</h2>
    <div class="grid-3 exp">${P.experiences.map((x) => `<article class="card"><h3 class="exp-name">${esc(x.name)}</h3><p class="exp-when">${esc(x.when)}</p><p>${txt(x.text)}</p></article>`).join("")}</div>
  </section>`;
  }
  function doc(x) {
    return `<a class="doc" href="${esc(x.file)}" target="_blank" rel="noopener" data-doc="${esc(x.file)}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h7M9 16h7"/></svg>
    <span>${esc(x.label)}</span><small class="doc-state">PDF</small></a>`;
  }
  function career(d) {
    const c = d.career, { apprenticeship: a, jobAd: j } = c;
    return `${head(3, "Career", "Career", "The job I want, the documents I made for it, and the people I asked about it.")}
  ${apprenticeBanner(d.apprentice, true)}
  <section class="card appr">
    <div class="appr-top"><h2 class="h-sec">Now: apprentice at ${esc(a.company)}</h2><span class="tag">${esc(a.period)}</span></div>
    <p><b>${esc(a.role)}.</b> ${txt(a.about)}</p>
    <h3 class="h-sub">My missions</h3>
    <ul class="ticks cols">${a.missions.map((m) => `<li>${txt(m)}</li>`).join("")}</ul>
    <p class="small muted">${txt(a.missionsNote)}</p>
    ${photo(a.photo, a.photoTodo, "At work at AKAWAN", "wide")}
  </section>

  <section class="step" aria-labelledby="c1"><h2 id="c1" class="h-num"><span>1</span>The job ad, my CV and my cover letter</h2>
    <article class="card jobad">
      <p class="eyebrow">Target job ad</p>
      <h3 class="jobad-title">${txt(j.title)}</h3>
      <p class="jobad-meta">${txt(j.company, true)} · ${txt(j.location, true)} · ${txt(j.date, true)}</p>
      <p>${link(j.url, "Read the original ad ↗", "btn-line")}</p>
      <p>${txt(j.why)}</p>
      <div class="scroll"><table class="match"><thead><tr><th scope="col">What the ad asks for</th><th scope="col">What I bring</th></tr></thead>
        <tbody>${j.match.map((m) => `<tr><td>${txt(m.need)}</td><td>${txt(m.me)}</td></tr>`).join("")}</tbody></table></div>
    </article>
    <div class="docs">${c.documents.map(doc).join("")}</div>
  </section>

  <section class="step" aria-labelledby="c2"><h2 id="c2" class="h-num"><span>2</span>LinkedIn</h2>
    <article class="card li">
      <p><a class="btn-solid" href="${esc(c.linkedin.url)}" target="_blank" rel="noopener">linkedin.com/in/jean-alet ↗</a></p>
      <p class="small muted">Checked before upload: ${esc(c.linkedin.check)}</p>
    </article>
  </section>

  <section class="step" aria-labelledby="c3"><h2 id="c3" class="h-num"><span>3</span>Two interviews with professionals</h2>
    ${c.interviewNote ? `<p class="iv-note">${txt(c.interviewNote)}</p>` : ""}
    <div class="grid-2 even">${c.interviews.map((it, i) => `<article class="card iv">
      <p class="eyebrow">Interview ${i + 1}</p>
      <h3>${txt(it.who)}</h3>
      <p class="small">${txt(it.company, true)} · ${txt(it.date, true)}</p>
      ${it.profile ? `<p class="small"><a href="${esc(it.profile)}" target="_blank" rel="noopener">${esc(it.profileLabel || "My Job Glasses profile ↗")}</a></p>` : ""}
      <h4 class="h-sub">Why this person</h4><p>${txt(it.why)}</p>
      <h4 class="h-sub">What I learnt</h4><p>${txt(it.learnt)}</p>
      ${it.answers ? `<details class="iv-answers"><summary>Their answers, summarised</summary><dl>${it.answers.map(([q, a]) => `<dt>${esc(q)}</dt><dd>${esc(a)}</dd>`).join("")}</dl></details>` : ""}</article>`).join("")}</div>
    <details class="guide"><summary>My interview guide (written questions)</summary><ol>${c.interviewGuide.map((q) => `<li>${esc(q)}</li>`).join("")}</ol></details>
  </section>`;
  }
  function mobility(d) {
    const m = d.mobility;
    const stops = m.map((x) => isTodo(x.destination) ? "?" : x.code || x.destination.slice(0, 3).toUpperCase());
    return `${head(4, "Mobility", "Mobility", "Three projects abroad — where, why, and how each one fits with my employer.")}
  <div class="flightplan" role="img" aria-label="Flight plan from Toulouse to ${esc(m.map((x) => isTodo(x.destination) ? "a destination to decide" : x.destination).join(", "))}">
    <span class="fp-stop home"><b>TLS</b><small>Toulouse</small></span>
    ${stops.map((s, i) => `<span class="fp-leg" style="--i:${i}" aria-hidden="true"></span><span class="fp-stop${s === "?" || s === "???" ? " unknown" : ""}" style="--i:${i}"><b>${esc(s === "???" ? "?" : s)}</b><small>Project ${i + 1}</small></span>`).join("")}
  </div>
  <div class="grid-3">${m.map((x, i) => `<article class="card mob">
      <p class="eyebrow">Project ${i + 1}</p>
      <h2 class="mob-dest">${txt(x.destination)}</h2>
      <dl class="mob-dl">
        <dt>Type</dt><dd>${txt(x.type)}</dd>
        <dt>When</dt><dd>${txt(x.period)}</dd>
        <dt>Where</dt><dd>${txt(x.where)}</dd>
        <dt>Why</dt><dd>${txt(x.why)}</dd>
        <dt>With my employer</dt><dd>${txt(x.employer)}</dd>
      </dl></article>`).join("")}</div>
  ${d.mobilityNote ? `<p class="mob-note">${txt(d.mobilityNote)}</p>` : ""}`;
  }
  function passions(d) {
    return `${head(5, "Passions", "Passions", "What I do when I am not coding — and what it says about me.")}
  <div class="grid-3">${d.passions.map((p) => `<article class="card pas">
      ${p.icon && PASSION_ICONS[p.icon] ? `<div class="pas-icon">${PASSION_ICONS[p.icon]}</div>` : ""}
      <h2 class="pas-title">${esc(p.title)}</h2>
      <p>${txt(p.text)}</p>
      ${p.says ? `<p class="says">${txt(p.says)}</p>` : ""}
    </article>`).join("")}</div>`;
  }
  function civic(d) {
    const c = d.civic;
    const done = Number(c.hoursDone), req = Number(c.hoursRequired);
    const meter = Number.isFinite(done) && Number.isFinite(req) && req > 0 ? `<div class="meter" role="img" aria-label="${done} of ${req} hours"><i style="width:${Math.min(100, Math.round(done / req * 100))}%"></i></div><p class="mono">${done} / ${req} h</p>` : c.hoursRequired ? `<p>${txt(c.hoursDone, true)} / ${txt(c.hoursRequired, true)} hours</p>` : `<p class="hours-big"><b>${txt(c.hoursDone, true)}</b> h</p>`;
    return `${head(6, "Civic Engagement", "Civic Engagement", "CAM Semester 5 Module 2 and my civic engagement hours.")}
  <div class="grid-2">
    <div>
      <p class="lead">${txt(c.intro)}</p>
      <div class="scroll"><table class="match"><thead><tr><th scope="col">Activity</th><th scope="col">When</th><th scope="col">Hours</th><th scope="col">My role</th></tr></thead>
        <tbody>${c.activities.map((a) => `<tr><td>${txt(a.what)}</td><td>${txt(a.when, true)}</td><td>${txt(a.hours, true)}</td><td>${txt(a.role)}</td></tr>`).join("")}</tbody></table></div>
      <section class="block"><h2 class="h-sec">What it taught me</h2><p>${txt(c.learnt)}</p></section>
    </div>
    <aside class="side"><div class="card"><h2 class="h-sec">Hours</h2>${meter}</div>${photo(c.photo, c.photoTodo, "Civic engagement", "ph-small", c.photoCaption)}</aside>
  </div>`;
  }
  function bonus() {
    return `<header class="sheet-head"><p class="sheet-no">Sheet 7/6 — off the record</p><h1>Explore the blueprint</h1>
    <p class="kicker">You have reached the end of the six sheets. There is one more, built for fun.</p></header>
  <div class="bonus">
    <p class="lead">The same profile, drawn as an interactive engineering blueprint: drag, throw and stack the pieces, measure them, sketch on the sheet, play the soundtrack, and look for the hidden things.</p>
    <a class="btn-solid big" href="plan/index.html">Open the interactive blueprint →</a>
    <p class="small muted">Works best on a computer. Everything in it is also readable in its “recruiter view”.</p>
  </div>`;
  }
  async function start() {
    let d;
    try {
      d = window.PORTFOLIO;
      if (!d)
        throw new Error("data/portfolio.js not loaded");
    } catch (e) {
      $("#sheets").innerHTML = `<p class="sheet">Could not load data/portfolio.json (${esc(e.message)}). Open the site through a web server.</p>`;
      return;
    }
    const build = { welcome, projects, career, mobility, passions, civic, bonus };
    const html = SHEETS.map(([id], i) => {
      currentSheet = id;
      const next = SHEETS[i + 1], prev = SHEETS[i - 1];
      return `<section class="sheet" id="${id}" aria-labelledby="${id}-h" tabindex="-1">
      ${build[id](d).replace("<h1>", `<h1 id="${id}-h">`)}
      <nav class="pager" aria-label="Sheet navigation">
        ${prev ? `<a href="#${prev[0]}">← ${esc(prev[1])}</a>` : "<span></span>"}
        ${next ? `<a href="#${next[0]}" class="${next[0] === "bonus" ? "pager-bonus" : ""}">${esc(next[1])} →</a>` : ""}
      </nav></section>`;
    }).join("");
    $("#sheets").insertAdjacentHTML("beforeend", html);
    document.body.classList.add("js");
    checkDocs();
    renderDrafts();
    route();
    addEventListener("hashchange", route);
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-jump]");
    if (!a)
      return;
    e.preventDefault();
    document.getElementById(a.dataset.jump)?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
  });
  function route() {
    const id = location.hash.slice(1) || "welcome";
    const target = SHEETS.some(([s]) => s === id) ? id : "welcome";
    $$(".sheet").forEach((s) => s.classList.toggle("on", s.id === target));
    $$(".sheets-nav a").forEach((a) => a.dataset.sheet === target ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    $(`.sheets-nav a[data-sheet="${target}"]`)?.scrollIntoView({ inline: "center", block: "nearest", behavior: "auto" });
    document.title = `${SHEETS.find(([s]) => s === target)[1]} — Jean Alet`;
    if (location.hash) {
      scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" });
      $(`#${target}`).focus({ preventScroll: true });
    }
  }
  async function checkDocs() {
    if (location.protocol === "file:")
      return;
    const files = [...new Set($$("[data-doc]").map((a) => a.dataset.doc))];
    await Promise.all(files.map(async (f) => {
      let ok = false;
      try {
        ok = (await fetch(f, { method: "HEAD", cache: "no-cache" })).ok;
      } catch {
        ok = false;
      }
      if (ok)
        return;
      $$(`[data-doc="${CSS.escape(f)}"]`).forEach((a) => {
        a.classList.add("missing");
        a.querySelector(".doc-state").textContent = "missing";
      });
      todos.push({ sheet: "career", text: `add the file ${f}` });
    }));
    renderDrafts();
  }
  function renderDrafts() {
    const btn = $("#draftBtn"), list = $("#draftList");
    const n = todos.length;
    btn.hidden = n === 0;
    btn.textContent = `Draft: ${n} item${n > 1 ? "s" : ""} to complete`;
    const names = Object.fromEntries(SHEETS);
    list.innerHTML = `<ol>${todos.map((t) => `<li><a href="#${t.sheet}">${esc(names[t.sheet])}</a> — ${esc(t.text)}</li>`).join("")}</ol>`;
    btn.onclick = () => {
      list.hidden = !list.hidden;
      btn.setAttribute("aria-expanded", String(!list.hidden));
    };
  }
  start();
})();
