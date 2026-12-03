(() => {
  // plan/js/util.js
  var $ = (sel, root = document) => root.querySelector(sel);
  var $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  var esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  var easeInOut = (t) => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  var rm = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reducedMotion = () => rm.matches;
  var store = {
    get(k, d) {
      try {
        const v = localStorage.getItem(k);
        return v === null ? d : JSON.parse(v);
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch {}
    }
  };
  var norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  var monthNum = (ym) => {
    const [y, m] = String(ym).split("-").map(Number);
    return y * 12 + (m || 1) - 1;
  };

  // plan/js/store.js
  var state = {
    lang: "fr",
    tool: "select",
    tracing: false,
    sound: false,
    music: false,
    gameUnlocked: false,
    gravity: false,
    archive: false,
    tidy: false,
    revision: 0,
    bom: null,
    layers: { projects: true, identity: true, timeline: true, bom: true, contact: true, game: true, notes: true, dims: true, grid: true },
    data: null
  };
  var bus = new EventTarget;
  var emit = (name, detail) => bus.dispatchEvent(new CustomEvent(name, { detail }));
  var on = (name, fn) => bus.addEventListener(name, (e) => fn(e.detail));
  function loadPrefs() {
    const p = store.get("jalet-prefs", {});
    if (p.lang === "fr" || p.lang === "en")
      state.lang = p.lang;
    if (typeof p.sound === "boolean")
      state.sound = p.sound;
    if (typeof p.music === "boolean")
      state.music = p.music;
  }
  function savePrefs() {
    store.set("jalet-prefs", { lang: state.lang, sound: state.sound, music: state.music });
  }

  // plan/js/data.js
  async function loadData() {
    const D = window.PLAN_DATA || {};
    if (!D.profile || !D.projects || !D.i18n)
      throw new Error("data/*.js not loaded");
    return { profile: D.profile, projects: D.projects, i18n: D.i18n };
  }

  // plan/js/i18n.js
  function t(key, vars) {
    const d = state.data.i18n[state.lang] || state.data.i18n.fr;
    let s = d[key] ?? state.data.i18n.fr[key] ?? key;
    if (vars && typeof s === "string")
      for (const [k, v] of Object.entries(vars))
        s = s.replaceAll(`{${k}}`, v);
    return s;
  }
  var L = (o) => o == null ? "" : typeof o === "string" ? o : o[state.lang] ?? o.fr ?? "";

  // plan/js/layout.js
  var SIZES = {
    note: { w: 300, h: 210 },
    photo: { w: 220, h: 310 },
    school: { w: 330, h: 170 },
    badge: { w: 230, h: 220 },
    sticker: { w: 160, h: 160 },
    tape: { w: 300, h: 250 },
    fiche: { w: 300, h: 450 }
  };
  var COLS = 5;
  var GAP_X = 40;
  var GAP_Y = 60;
  function computeLayout(projects) {
    const L = { zones: {}, objects: {} };
    L.zones.identity = { x: 60, y: 90, w: 1740, h: 680 };
    L.title = { x: 90, y: 140 };
    const o = L.objects;
    o.photo = { x: 1000, y: 120, r: 4, ...SIZES.photo };
    o.note = { x: 1260, y: 150, r: -3, ...SIZES.note };
    o.sticker = { x: 1610, y: 150, r: 0, ...SIZES.sticker };
    o.school = { x: 1000, y: 465, r: -2, ...SIZES.school };
    o.badge = { x: 1400, y: 410, r: 5, ...SIZES.badge };
    o.tape = { x: 90, y: 500, r: -2, ...SIZES.tape };
    const rows = Math.max(1, Math.ceil(projects.length / COLS));
    const py = 860;
    L.zones.projects = { x: 60, y: py, w: 1740, h: 70 + rows * (SIZES.fiche.h + GAP_Y) };
    projects.forEach((p, i) => {
      const c = i % COLS, r = Math.floor(i / COLS);
      const rot = [3, -4, 2, -2, 5, -3][i % 6];
      o[p.id] = { x: 90 + c * (SIZES.fiche.w + GAP_X), y: py + 70 + r * (SIZES.fiche.h + GAP_Y), r: rot, ...SIZES.fiche, project: true };
    });
    L.zones.game = { x: 60, y: L.zones.projects.y + L.zones.projects.h + 90, w: 900, h: 520 };
    o.game = { x: 60, y: L.zones.game.y, r: 0, w: 900, h: 520, panel: true };
    const rx = 1960, rw = 1000;
    L.zones.timeline = { x: rx, y: 90, w: rw, h: 680 };
    const skillCount = new Set([...projects.flatMap((p) => p.stack)]).size;
    const bomH = 150 + Math.max(skillCount, 4) * 41;
    L.zones.bom = { x: rx, y: 860, w: rw, h: bomH };
    L.zones.contact = { x: rx, y: 860 + bomH + 70, w: rw, h: 640 };
    o.bom = { x: rx, y: L.zones.bom.y, r: 0, w: rw, h: bomH, panel: true };
    o.contact = { x: rx, y: L.zones.contact.y, r: 0, w: rw, h: 640, panel: true };
    const bottom = Math.max(L.zones.game.y + L.zones.game.h, L.zones.contact.y + L.zones.contact.h);
    L.world = { w: rx + rw + 80, h: bottom + 300 };
    L.cartouche = { x: L.world.w - 560, y: L.world.h - 290, w: 500, h: 250 };
    for (const v of Object.values(o)) {
      v.home = { x: v.x, y: v.y, r: v.r };
      v.tidy = { x: Math.round(v.x / 20) * 20, y: Math.round(v.y / 20) * 20, r: 0 };
    }
    return L;
  }
  function homeRect(L) {
    const z = L.zones;
    if (window.innerWidth < 760)
      return { x: L.title.x - 20, y: L.title.y - 20, w: 900, h: 460 };
    return { x: z.identity.x - 20, y: z.identity.y - 20, w: z.identity.w + 40, h: z.projects.y + 70 + SIZES.fiche.h - z.identity.y + 60 };
  }

  // plan/js/project-icons.js
  var ICONS = ["stack", "vision", "radar", "database", "chat"];
  function projectIcon(p) {
    const kind = ICONS.includes(p.icon) ? p.icon : "stack";
    return { kind, html: BUILD[kind](p) };
  }
  var BUILD = {
    stack(p) {
      const slabs = p.layers.map((_, j) => `<div class="slab" style="--j:${p.layers.length - 1 - j}"></div>`).join("");
      return `<div class="stack" aria-hidden="true">${slabs}</div>`;
    },
    vision() {
      const path = "M14 92 Q38 8 60 52 Q80 92 106 30";
      const motion = reducedMotion() ? "" : `<animateMotion dur="2.4s" repeatCount="indefinite" path="${path}" keyPoints="0;1;0" keyTimes="0;.5;1" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1"/>`;
      return `<svg class="pi pi-vision" viewBox="0 0 120 120" aria-hidden="true">
      <path class="pi-dash" d="${path}"/>
      <path d="M6 104h108"/><path class="pi-net" d="M60 104V62"/><path d="M52 62h16"/>
      <g class="pi-track" ${reducedMotion() ? 'transform="translate(60 52)"' : ""}>${motion}
        <circle r="7"/><path class="pi-seam" d="M-7 0q7 -4 14 0M0 -7q-4 7 0 14"/>
        <rect class="pi-box" x="-14" y="-14" width="28" height="28"/>
        <text class="pi-score" x="-14" y="-18">ball .97</text>
      </g>
      <path class="pi-corner" d="M4 18V4h14M102 4h14v14M116 102v14h-14M18 116H4v-14"/>
    </svg>`;
    },
    radar() {
      const blips = [[84, 34, 0.35], [36, 46, 1.3], [78, 84, 2.1], [42, 82, 2.7]];
      return `<svg class="pi pi-radar" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="50"/><circle cx="60" cy="60" r="34" class="pi-thin"/><circle cx="60" cy="60" r="18" class="pi-thin"/>
      <path class="pi-thin" d="M60 8v104M8 60h104"/>
      <path class="pi-link" d="M84 34L36 46L42 82L78 84z"/>
      <g class="pi-sweep"><path class="pi-wedge" d="M60 60L60 10A50 50 0 0 1 95.4 24.6z"/><path class="pi-beam" d="M60 60L60 10"/></g>
      ${blips.map(([x, y, d]) => `<circle class="pi-blip" cx="${x}" cy="${y}" r="4" style="animation-delay:${d}s"/>`).join("")}
      <circle cx="60" cy="60" r="3" class="pi-fill"/>
    </svg>`;
    },
    database() {
      const disk = (y, i) => `<g class="pi-disk" style="--k:${i}">
        <path class="pi-side" d="M28 ${y}v18a32 9 0 0 0 64 0v-18"/>
        <ellipse class="pi-top" cx="60" cy="${y}" rx="32" ry="9" style="animation-delay:${[0.25, 0.55, 0.85][i]}s"/>
      </g>`;
      return `<svg class="pi pi-db" viewBox="0 0 120 120" aria-hidden="true">
      ${disk(78, 2)}${disk(54, 1)}${disk(30, 0)}
      <path class="pi-query" d="M104 10v86"/>
      <circle class="pi-drop" cx="104" cy="10" r="4"/>
      <text class="pi-sql" x="6" y="114">SELECT *</text>
    </svg>`;
    },
    chat() {
      return `<svg class="pi pi-chat" viewBox="0 0 120 120" aria-hidden="true">
      <path d="M12 14h96v58H46l-18 16v-16H12z"/>
      <path class="pi-line" d="M24 30h62" pathLength="1" style="animation-delay:0s"/>
      <path class="pi-line" d="M24 44h72" pathLength="1" style="animation-delay:.5s"/>
      <path class="pi-line" d="M24 58h40" pathLength="1" style="animation-delay:1s"/>
      <rect class="pi-caret" x="68" y="53" width="3" height="10"/>
      ${[0, 1, 2, 3, 4].map((i) => `<rect class="pi-bar" x="${62 + i * 10}" y="88" width="5" height="22" style="animation-delay:${i * 0.13}s"/>`).join("")}
    </svg>`;
    }
  };

  // plan/js/plan.js
  var objects = new Map;
  var layoutRef = null;
  function renderWorld(world, layout) {
    layoutRef = layout;
    const { profile, projects } = state.data;
    const W = layout.world.w, H = layout.world.h, z = layout.zones;
    world.style.width = W + "px";
    world.style.height = H + "px";
    const zone = (key, cls, label) => {
      const r = z[key];
      return `<div class="zone-box ${cls}" style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px" aria-hidden="true"></div>
      <h2 class="zone-label ${cls}" id="zl-${key}" style="left:${r.x}px;top:${r.y - 40}px">${esc(label)}</h2>`;
    };
    world.innerHTML = `
    <svg class="sheet-frame" width="${W}" height="${H}" aria-hidden="true"><rect x="12" y="12" width="${W - 24}" height="${H - 24}" pathLength="1"></rect></svg>
    <i class="cline h layer-notes" style="top:${z.projects.y - 30}px;width:${W}px" aria-hidden="true"></i>
    <i class="cline v layer-notes" style="left:${z.timeline.x - 80}px;height:${H}px" aria-hidden="true"></i>
    <i class="cline h layer-notes" style="top:${z.bom.y - 30}px;left:${z.timeline.x - 80}px;width:${W}px;animation-delay:.5s" aria-hidden="true"></i>

    ${zone("identity", "layer-identity", t("zoneId"))}
    ${zone("projects", "layer-projects", t("zoneProjects"))}
    ${zone("timeline", "layer-timeline", t("zoneTimeline"))}
    ${zone("bom", "layer-bom", t("zoneBom"))}
    ${zone("contact", "layer-contact", t("zoneContact"))}
    ${zone("game", "layer-game", t("zoneGame"))}
    <div class="zone-locked" style="left:${z.game.x}px;top:${z.game.y - 40}px;width:${z.game.w}px;height:${z.game.h + 40}px" aria-hidden="true">
      <p class="zone-label">${esc(t("zoneLocked"))} <span class="redact">████████</span></p>
      <div class="locked-box"><span class="locked-stamp cond">${esc(t("lockedStamp"))}</span><p class="hand mute">${esc(t("lockedNote"))}</p></div>
    </div>

    <div class="title-block layer-identity" style="left:${layout.title.x}px;top:${layout.title.y}px">
      <p class="sheet-no">${esc(t("sheet"))}</p>
      <h1 class="big-name" aria-label="${esc(profile.name)}">
        <span class="outline" aria-hidden="true" data-decode="${esc(profile.name.toUpperCase())}">${esc(profile.name.toUpperCase())}</span>
        <span class="fill" aria-hidden="true">${esc(profile.name.toUpperCase())}</span>
      </h1>
      <p class="hand role-line">${esc(L(profile.role))} · ENSEEIHT · ${esc(profile.company.name)}</p>
      <p class="tagline">${esc(L(profile.intro))}</p>
    </div>

    ${objectsHTML(profile, projects)}

    <div id="z-timeline" class="zone-body layer-timeline" style="${box(z.timeline)}"></div>
    ${panelHTML("bom", "layer-bom", z.bom.w)}
    ${panelHTML("contact", "layer-contact", z.contact.w)}
    ${panelHTML("game", "layer-game", z.game.w)}
    <aside id="cartouche" class="cartouche" style="${box(layout.cartouche)}" aria-label="Cartouche"></aside>

    <div class="tracing-sheet" aria-hidden="true"></div>
    <div class="tracing-notes">${tracingHTML(profile, projects, layout)}</div>

    <svg id="ink" class="ink" width="${W}" height="${H}" aria-hidden="true">
    </svg>
    <div id="guides" class="guides" aria-hidden="true"></div>
    <div id="ghost" class="ghost" aria-hidden="true"></div>
    <div id="ripples" aria-hidden="true"></div>
  `;
    const prev = new Map(objects);
    objects.clear();
    for (const [id, spec] of Object.entries(layout.objects)) {
      const el = world.querySelector(`[data-id="${CSS.escape(id)}"]`);
      if (!el)
        continue;
      const old = prev.get(id);
      const o = { el, w: spec.w, h: spec.h, home: spec.home, tidy: spec.tidy, project: !!spec.project, panel: !!spec.panel, x: old ? old.x : spec.x, y: old ? old.y : spec.y, r: old ? old.r : spec.r };
      objects.set(id, o);
      place(o);
    }
  }
  var box = (r) => `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`;
  function place(o) {
    o.el.style.left = o.x + "px";
    o.el.style.top = o.y + "px";
    o.el.style.setProperty("--r", o.r + "deg");
  }
  var getLayout = () => layoutRef;
  function liveRect(o) {
    const w = o.el.offsetWidth || o.w, h = o.el.offsetHeight || o.h;
    o.w = w;
    o.h = h;
    return { x: o.x, y: o.y, w, h };
  }
  function measureObjects() {
    for (const o of objects.values()) {
      if (o.el.offsetHeight) {
        o.w = o.el.offsetWidth;
        o.h = o.el.offsetHeight;
      }
    }
    const name = document.querySelector(".big-name");
    if (name) {
      name.style.fontSize = "";
      let size = parseFloat(getComputedStyle(name).fontSize);
      const max = name.parentElement.clientWidth;
      while (name.scrollWidth > max && size > 60) {
        size -= 6;
        name.style.fontSize = size + "px";
      }
    }
  }
  function panelHTML(key, layer, w) {
    const letter = { bom: "D", contact: "E", game: "F" }[key];
    return `<div class="obj panel ${layer}" data-id="${key}" style="--i:${12 + ["bom", "contact", "game"].indexOf(key)};width:${w}px">
      <svg class="outline-draw" aria-hidden="true"><rect x="0" y="0" width="100%" height="100%" pathLength="1"></rect></svg>
      ${dims(w)}
      <div class="obj-content">
        <div class="frame panel-frame">
          <div class="fiche-head" aria-hidden="true"><span>${esc(t("fig"))} ${letter}</span><span class="mute">${esc(t("drag").toUpperCase())}</span></div>
          <div id="z-${key}" class="panel-body"></div>
        </div>
      </div></div>`;
  }
  function areaRect(key) {
    const o = objects.get(key);
    if (o)
      return liveRect(o);
    if (key === "cartouche")
      return layoutRef.cartouche;
    return layoutRef.zones[key];
  }
  function dims(w) {
    return `<div class="cote layer-dims" aria-hidden="true"><i></i><b></b><span>${w} mm</span><b></b><i></i></div>`;
  }
  function objectsHTML(profile, projects) {
    const { school: s, company: c } = profile;
    let i = 0;
    const wrap = (id, layer, inner, w, label) => `<div class="obj ${layer}" data-id="${id}" style="--i:${i++}" ${label ? `aria-label="${esc(label)}" role="group"` : ""}>
      <svg class="outline-draw" aria-hidden="true"><rect x="0" y="0" width="100%" height="100%" pathLength="1"></rect></svg>
      ${dims(w)}<div class="obj-content">${inner}</div></div>`;
    let html = "";
    html += wrap("note", "layer-identity layer-notes", `
    <div class="frame note hand">
      <p class="note-title">${esc(t("noteTitle"))}</p>
      <p class="note-text">${esc(L(profile.tagline))}</p>
      <p class="mono small mute">${esc(t("noteHint"))}</p>
    </div>`, 300);
    html += wrap("photo", "layer-identity", `
    <figure class="frame photo">
      <div class="ph-wrap"><img class="portrait" src="assets/photos/portrait.jpg" alt="Jean Alet" width="200" height="257" draggable="false"></div>
      <span class="scotch l" aria-hidden="true"></span><span class="scotch r" aria-hidden="true"></span>
      <figcaption class="hand">${esc(t("photoCaption"))}</figcaption>
    </figure>`, 220);
    html += wrap("school", "layer-identity", `
    <div class="frame school">
      <span class="eyebrow">${esc(t("training"))}</span>
      <span class="cond big">${esc(s.name)}</span>
      <span class="small">${esc(L(s.program))} — ${esc(s.period)}</span>
      <span class="small soft sep">${esc(L(s.previous))}</span>
    </div>`, 330);
    html += wrap("badge", "layer-identity", `
    <div class="frame badge">
      <span class="slot"></span>
      <span class="eyebrow">${esc(c.name)}</span>
      <span class="cond big">${esc(L(c.role))}</span>
      <span class="small">${esc(L(c.desc))}</span>
      <span class="tag">${esc(c.period)}</span>
    </div>`, 230);
    html += wrap("sticker", "layer-identity layer-contact", `
    <div class="sticker">
      <span class="sticker-disc" aria-hidden="true"></span>
      <span class="ping"></span><span class="ping" style="animation-delay:.9s"></span>
      <a href="#contact" class="sticker-link" data-fly="contact">${esc(L(profile.available))} →</a>
    </div>`, 160);
    html += wrap("tape", "layer-identity", `
    <div class="frame tape">
      <div class="tape-top"><span class="eyebrow">${esc(t("tapeSide"))}</span><span class="tape-state mono small"></span></div>
      <svg class="cassette" viewBox="0 0 260 128" aria-hidden="true">
        <rect x="3" y="3" width="254" height="122" rx="9"/>
        <rect x="20" y="13" width="220" height="38" rx="3" class="c-label"/>
        <text x="30" y="38" class="c-title">${esc(t("tapeLabel"))}</text>
        <path d="M24 60h212" class="c-thin"/>
        <rect x="64" y="66" width="132" height="36" rx="18" class="c-window"/>
        <path d="M98 102 Q130 112 162 102" class="c-tape"/>
        <g class="reel"><circle cx="98" cy="84" r="15"/><circle cx="98" cy="84" r="5"/><path d="M98 69v8M85 91.5l7-4M111 91.5l-7-4"/></g>
        <g class="reel"><circle cx="162" cy="84" r="15"/><circle cx="162" cy="84" r="5"/><path d="M162 69v8M149 91.5l7-4M175 91.5l-7-4"/></g>
        <path d="M58 125l10-16h124l10 16" class="c-thin"/>
        <circle cx="14" cy="14" r="2.5" class="c-screw"/><circle cx="246" cy="14" r="2.5" class="c-screw"/><circle cx="14" cy="114" r="2.5" class="c-screw"/><circle cx="246" cy="114" r="2.5" class="c-screw"/>
      </svg>
      <div class="tape-foot">
        <button type="button" class="tape-btn" data-music aria-pressed="false"></button>
        <span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
      </div>
      <p class="hand small mute tape-hint">${esc(t("tapeHint"))}</p>
    </div>`, 300, t("music"));
    projects.forEach((p, k) => {
      const n = String(k + 1).padStart(2, "0");
      const icon = projectIcon(p);
      const labels = p.layers.map((ly) => `<li><b>${esc(L(ly.name))}</b> ${esc(ly.tech)}</li>`).join("");
      html += wrap(p.id, "layer-projects", `
      <article class="frame fiche" aria-labelledby="fn-${p.id}">
        <div class="fiche-head"><span>${esc(t("fig"))} ${n}</span><span class="mute">${esc(L(p.kind).toUpperCase())} · ${esc(p.date.slice(0, 4))}</span></div>
        <div class="explode icon-${icon.kind}" title="${esc(t("explodeHint"))}">
          <div class="icon-box">${icon.html}</div>
          <ol class="slab-labels">${labels}</ol>
          <span class="explode-hint mono small mute" aria-hidden="true">${esc(t("explodeHint"))}</span>
        </div>
        <div class="fiche-body">
          <h3 id="fn-${p.id}" class="cond fiche-name">${esc(p.name)}</h3>
          <p class="fiche-pitch">${esc(L(p.pitch))}</p>
          <p class="hand yellow">↳ ${esc(p.stack.join(", "))}</p>
          <button type="button" class="open-detail" data-open="${p.id}">${esc(t("openDetail"))} →</button>
        </div>
        <p class="future-tag mono small" aria-hidden="true">${esc(t("future"))}</p>
      </article>`, 300, p.name);
    });
    return html;
  }
  function tracingHTML(profile, projects, layout) {
    const notes = profile.tracingNotes.map((n) => `<p class="tnote hand" style="left:${n.x}px;top:${n.y}px">${esc(L(n.text))}</p>`);
    const zg = layout.zones.game;
    notes.push(`<p class="tnote hand tnote-egg" style="left:${zg.x + 40}px;top:${zg.y + zg.h - 120}px;width:520px">${esc(t("eggHint"))}</p>`);
    projects.forEach((p) => {
      const o = layout.objects[p.id];
      if (p.secret)
        notes.push(`<p class="tnote hand" style="left:${o.x}px;top:${o.y + o.h + 8}px;width:${o.w}px">✎ ${esc(L(p.secret))}</p>`);
    });
    return notes.join("");
  }

  // plan/js/camera.js
  var cam = { x: 0, y: 0, s: 1 };
  var MIN_S = 0.18;
  var MAX_S = 2.5;
  var viewport;
  var world;
  var anim = null;
  function initCamera(vp, w) {
    viewport = vp;
    world = w;
    apply();
  }
  var vpSize = () => ({ w: viewport.clientWidth, h: viewport.clientHeight });
  function apply() {
    world.style.transform = `translate(${cam.x}px, ${cam.y}px) scale(${cam.s})`;
    const a = 100 * cam.s, b = 20 * cam.s;
    viewport.style.backgroundSize = `${a}px ${a}px, ${a}px ${a}px, ${b}px ${b}px, ${b}px ${b}px`;
    const p = `${cam.x}px ${cam.y}px`;
    viewport.style.backgroundPosition = `${p}, ${p}, ${p}, ${p}`;
    emit("camera", cam);
  }
  function toWorld(sx, sy) {
    return { x: (sx - cam.x) / cam.s, y: (sy - cam.y) / cam.s };
  }
  function local(e) {
    const r = viewport.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function stop() {
    if (anim) {
      cancelAnimationFrame(anim);
      anim = null;
    }
  }
  function panBy(dx, dy) {
    stop();
    cam.x += dx;
    cam.y += dy;
    apply();
  }
  function zoomAt(sx, sy, factor) {
    stop();
    const ns = clamp(cam.s * factor, MIN_S, MAX_S);
    const k = ns / cam.s;
    cam.x = sx - (sx - cam.x) * k;
    cam.y = sy - (sy - cam.y) * k;
    cam.s = ns;
    apply();
  }
  function zoomCenter(factor) {
    const { w, h } = vpSize();
    zoomAt(w / 2, h / 2, factor);
  }
  function freeArea() {
    const { w, h } = vpSize();
    const m = w < 760 ? { l: 0, t: 60, r: 0, b: 60 } : { l: 20, t: 60, r: 20, b: 60 };
    return { x: m.l, y: m.t, w: w - m.l - m.r, h: h - m.t - m.b };
  }
  function flyTo(rect, { pad = 60, maxScale = 1.1, duration = 750 } = {}) {
    stop();
    const { w, h } = vpSize();
    const A = freeArea();
    const s = clamp(Math.min((A.w - pad * 2) / rect.w, (A.h - pad * 2) / rect.h, maxScale), MIN_S, MAX_S);
    const tx = A.x + A.w / 2 - (rect.x + rect.w / 2) * s;
    const ty = A.y + A.h / 2 - (rect.y + rect.h / 2) * s;
    emit("flight", null);
    if (reducedMotion() || duration === 0) {
      Object.assign(cam, { x: tx, y: ty, s });
      apply();
      return Promise.resolve();
    }
    const from = { ...cam }, t0 = performance.now();
    const ax = A.x + A.w / 2, ay = A.y + A.h / 2;
    const c0 = { x: (ax - from.x) / from.s, y: (ay - from.y) / from.s };
    const c1 = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
    return new Promise((resolve) => {
      const step = (now) => {
        const k = easeInOut(Math.min(1, (now - t0) / duration));
        const dist = Math.hypot(c1.x - c0.x, c1.y - c0.y);
        const dip = Math.min(0.35, dist / 6000) * Math.sin(Math.PI * k);
        const sc = Math.exp(Math.log(from.s) + (Math.log(s) - Math.log(from.s)) * k) * (1 - dip);
        const cx = c0.x + (c1.x - c0.x) * k, cy = c0.y + (c1.y - c0.y) * k;
        cam.s = sc;
        cam.x = ax - cx * sc;
        cam.y = ay - cy * sc;
        apply();
        if (k < 1)
          anim = requestAnimationFrame(step);
        else {
          anim = null;
          resolve();
        }
      };
      anim = requestAnimationFrame(step);
    });
  }
  function scaleLabel() {
    const s = cam.s;
    return s < 1 ? `1:${(1 / s).toFixed(1).replace(".0", "")}` : `${s.toFixed(1).replace(".0", "")}:1`;
  }

  // plan/js/sound.js
  var ctx = null;
  var noiseBuf = null;
  var lastScratch = 0;
  function ready() {
    if (!state.sound)
      return null;
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext);
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0;i < d.length; i++)
          d[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === "suspended")
        ctx.resume();
      return ctx;
    } catch {
      return null;
    }
  }
  function noise(dur, freq, q, gain, type = "bandpass") {
    const c = ready();
    if (!c)
      return;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    const t = c.currentTime;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(c.destination);
    src.start(t, Math.random() * 0.5, dur + 0.05);
    return { f, t };
  }
  function click(pitch = 1) {
    const c = ready();
    if (!c)
      return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = "square";
    o.frequency.setValueAtTime(1800 * pitch, t);
    o.frequency.exponentialRampToValueAtTime(600 * pitch, t + 0.03);
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + 0.06);
  }
  function scratch() {
    const now = performance.now();
    if (now - lastScratch < 60)
      return;
    lastScratch = now;
    noise(0.07, 3200 + Math.random() * 1500, 2.5, 0.05);
  }
  function whoosh() {
    const n = noise(0.5, 400, 0.8, 0.05);
    if (!n)
      return;
    n.f.frequency.setValueAtTime(300, n.t);
    n.f.frequency.exponentialRampToValueAtTime(1400, n.t + 0.45);
  }
  function stamp() {
    noise(0.15, 180, 0.7, 0.25, "lowpass");
    click(0.5);
  }

  // plan/js/tools.js
  var NS = "http://www.w3.org/2000/svg";
  var mk = (tag, attrs) => {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs))
      el.setAttribute(k, v);
    return el;
  };
  function startMeasure(p0) {
    clearMeasure();
    const ink = $("#ink");
    const g = mk("g", { id: "measure", class: "measure" });
    const line = mk("line", { x1: p0.x, y1: p0.y, x2: p0.x, y2: p0.y });
    const t0 = mk("circle", { cx: p0.x, cy: p0.y, r: 5 });
    const t1 = mk("circle", { cx: p0.x, cy: p0.y, r: 5 });
    const label = mk("text", { x: p0.x, y: p0.y });
    const note = mk("text", { x: p0.x, y: p0.y, class: "note" });
    g.append(line, t0, t1, label, note);
    ink.append(g);
    return {
      move(p) {
        line.setAttribute("x2", p.x);
        line.setAttribute("y2", p.y);
        t1.setAttribute("cx", p.x);
        t1.setAttribute("cy", p.y);
        const d = Math.round(Math.hypot(p.x - p0.x, p.y - p0.y));
        const mx = (p0.x + p.x) / 2, my = (p0.y + p.y) / 2;
        label.setAttribute("x", mx + 10);
        label.setAttribute("y", my - 12);
        label.textContent = `${d} mm`;
        note.setAttribute("x", mx + 10);
        note.setAttribute("y", my + 14);
        const notes = t("measureNotes");
        const per = [80, 19, 33, 0][Math.floor(d / 150) % 4];
        note.textContent = d > 40 ? notes[Math.floor(d / 150) % 4].replace("{n}", per ? Math.max(1, Math.round(d / per)) : "") : "";
      },
      end() {
        click(1.2);
        if (Number(label.textContent.split(" ")[0]) > 20)
          emit("achieve", "measure");
      }
    };
  }
  function clearMeasure() {
    $("#measure")?.remove();
  }
  var rand = (a, b) => a + Math.random() * (b - a);
  var smooth = (pts) => {
    let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 1;i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2;
      d += ` Q${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
    }
    if (pts.length > 1) {
      const l = pts[pts.length - 1];
      d += ` L${l.x.toFixed(1)} ${l.y.toFixed(1)}`;
    }
    return d;
  };
  function grain(density) {
    const parts = [];
    for (let i = 0;i < 24; i++)
      parts.push(rand(4, 60 * density).toFixed(1), rand(0.4, 3.5 / density).toFixed(1));
    return parts.join(" ");
  }
  function startStroke(p0) {
    const g = mk("g", { class: "sketch" });
    $("#ink").append(g);
    let seg = null;
    const newSeg = (from) => {
      const main = mk("path", {
        class: "stroke",
        "stroke-opacity": rand(0.5, 1).toFixed(2),
        "stroke-width": rand(2.4, 4.6).toFixed(1),
        "stroke-dasharray": grain(rand(0.6, 1.4)),
        "stroke-dashoffset": rand(0, 40).toFixed(1)
      });
      const ghost = mk("path", {
        class: "stroke ghost",
        "stroke-opacity": rand(0.18, 0.5).toFixed(2),
        "stroke-width": rand(0.8, 2).toFixed(1),
        "stroke-dasharray": grain(rand(0.4, 1)),
        "stroke-dashoffset": rand(0, 40).toFixed(1),
        transform: `translate(${rand(-2.5, 2.5).toFixed(1)} ${rand(-2.5, 2.5).toFixed(1)})`
      });
      g.append(ghost, main);
      seg = { main, ghost, pts: from ? [from] : [], max: Math.round(rand(6, 24)) };
    };
    newSeg(null);
    seg.pts.push(p0);
    return {
      move(p) {
        const last = seg.pts[seg.pts.length - 1];
        if (Math.hypot(p.x - last.x, p.y - last.y) < 2.5)
          return;
        const jit = rand(0.3, 1.1);
        const q = { x: p.x + rand(-jit, jit), y: p.y + rand(-jit, jit) };
        seg.pts.push(q);
        const d = smooth(seg.pts);
        seg.main.setAttribute("d", d);
        seg.ghost.setAttribute("d", d);
        if (seg.pts.length >= seg.max)
          newSeg(q);
        scratch();
      },
      end() {
        emit("ink", null);
        if (g.querySelectorAll("path").length > 2 || seg.pts.length > 4)
          emit("achieve", "pencil");
      }
    };
  }
  function clearInk() {
    $("#ink").querySelectorAll(".sketch, .stroke").forEach((p) => p.remove());
    clearMeasure();
    emit("ink", null);
  }
  function setTool(tool) {
    if (state.tool === tool)
      return;
    state.tool = tool;
    $("#app").dataset.tool = tool;
    if (tool !== "measure")
      clearMeasure();
    emit("tool", tool);
  }
  function setTracing(onOff) {
    state.tracing = onOff;
    $("#app").classList.toggle("tracing", onOff);
    emit("tracing", onOff);
  }

  // plan/js/interact.js
  var vp;
  var topZ = 50;
  var spaceHeld = false;
  var pointers = new Map;
  var gesture = null;
  var flying = new Map;
  var loopOn = false;
  function initInteract(viewport) {
    vp = viewport;
    vp.addEventListener("pointerdown", onDown);
    vp.addEventListener("pointermove", onMove);
    vp.addEventListener("pointerup", onUp);
    vp.addEventListener("pointercancel", onUp);
    vp.addEventListener("pointerleave", () => crosshair(null));
    vp.addEventListener("wheel", onWheel, { passive: false });
    vp.addEventListener("keydown", onKey);
    window.addEventListener("keydown", (e) => {
      if (e.code === "Space" && !typing(e)) {
        if (!spaceHeld) {
          spaceHeld = true;
          vp.classList.add("space");
        }
        if (e.target === vp || vp.contains(e.target))
          e.preventDefault();
      }
    });
    window.addEventListener("keyup", (e) => {
      if (e.code === "Space") {
        spaceHeld = false;
        vp.classList.remove("space");
      }
    });
    vp.addEventListener("focusin", (e) => {
      if (e.target === vp || !e.target.matches(":focus-visible"))
        return;
      const host = e.target.closest(".obj, .zone-body, .cartouche, .title-block");
      if (host)
        ensureVisible(rectOf(host));
    });
  }
  var typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
  function rectOf(el) {
    const o = el.dataset.id && objects.get(el.dataset.id);
    if (o)
      return liveRect(o);
    return { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
  }
  function ensureVisible(r) {
    const s = cam.s, W = vp.clientWidth, H = vp.clientHeight;
    const sx = r.x * s + cam.x, sy = r.y * s + cam.y;
    const inside = sx >= 0 && sy >= 0 && sx + r.w * s <= W && sy + r.h * s <= H && s >= 0.55;
    if (!inside)
      flyTo(r, { pad: 80, maxScale: 1 });
  }
  function onDown(e) {
    if (e.button === 2)
      return;
    stop();
    pointers.set(e.pointerId, local(e));
    if (pointers.size === 2) {
      endGesture(true);
      const [a, b] = [...pointers.values()];
      gesture = { type: "pinch", d: Math.hypot(a.x - b.x, a.y - b.y), m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
      return;
    }
    if (pointers.size > 2)
      return;
    const p = local(e);
    const panMode = e.button === 1 || spaceHeld || state.tool === "hand";
    if (panMode)
      return beginPan(e, p, false);
    if (state.tool === "measure") {
      gesture = { type: "tool", h: startMeasure(toWorld(p.x, p.y)) };
      return capture(e);
    }
    if (state.tool === "pencil") {
      gesture = { type: "tool", h: startStroke(toWorld(p.x, p.y)) };
      return capture(e);
    }
    if (e.target.closest("a, button, input, select, textarea, label, [data-nodrag], .gear"))
      return;
    const objEl = e.target.closest(".obj");
    if (objEl)
      return beginDrag(e, p, objEl);
    if (e.target.closest(".zone-body, .cartouche, dialog"))
      return beginPan(e, p, false);
    beginPan(e, p, true);
  }
  function capture(e) {
    try {
      vp.setPointerCapture(e.pointerId);
    } catch {}
  }
  function beginPan(e, p, compass) {
    gesture = { type: "pan", last: p, start: p, moved: false, compass };
    vp.classList.add("panning");
    capture(e);
  }
  function beginDrag(e, p, el) {
    const id = el.dataset.id, o = objects.get(id);
    flying.delete(id);
    gv.delete(id);
    const w = toWorld(p.x, p.y);
    o.el.style.zIndex = ++topZ;
    o.el.classList.remove("settle");
    o.el.classList.add("dragging");
    o.el.style.setProperty("--tilt", "0deg");
    gesture = { type: "drag", id, o, off: { x: w.x - o.x, y: w.y - o.y }, origin: { x: o.x, y: o.y }, last: { ...w, t: performance.now() }, v: { x: 0, y: 0 } };
    capture(e);
  }
  function onMove(e) {
    const p = local(e);
    if (e.pointerType === "mouse")
      crosshair(p);
    if (!pointers.has(e.pointerId))
      return;
    pointers.set(e.pointerId, p);
    if (!gesture)
      return;
    if (gesture.type === "pinch" && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      panBy(m.x - gesture.m.x, m.y - gesture.m.y);
      zoomAt(m.x, m.y, d / gesture.d);
      gesture.d = d;
      gesture.m = m;
      return;
    }
    if (gesture.type === "pan") {
      if (Math.hypot(p.x - gesture.start.x, p.y - gesture.start.y) > 4)
        gesture.moved = true;
      panBy(p.x - gesture.last.x, p.y - gesture.last.y);
      gesture.last = p;
      return;
    }
    if (gesture.type === "tool") {
      gesture.h.move(toWorld(p.x, p.y));
      return;
    }
    if (gesture.type === "drag")
      dragMove(p);
  }
  function onUp(e) {
    pointers.delete(e.pointerId);
    if (!gesture)
      return;
    if (gesture.type === "pinch") {
      if (pointers.size < 2)
        gesture = null;
      return;
    }
    endGesture(false, e);
  }
  function endGesture(cancel, e) {
    const g = gesture;
    gesture = null;
    vp.classList.remove("panning");
    if (!g)
      return;
    if (g.type === "pan" && !cancel && !g.moved && g.compass && e)
      compass(local(e));
    if (g.type === "tool")
      g.h.end();
    if (g.type === "drag")
      dragEnd(g, cancel);
  }
  function onWheel(e) {
    if (e.target.closest("dialog"))
      return;
    e.preventDefault();
    stop();
    const p = local(e);
    if (e.shiftKey) {
      panBy(-e.deltaY, 0);
      return;
    }
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    zoomAt(p.x, p.y, Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0015)));
  }
  function onKey(e) {
    if (e.target !== vp)
      return;
    const step = 80;
    const k = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (k) {
      e.preventDefault();
      panBy(k[0], k[1]);
      return;
    }
    if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      zoomCenter(1.2);
    }
    if (e.key === "-") {
      e.preventDefault();
      zoomCenter(1 / 1.2);
    }
  }
  function dragMove(p) {
    const g = gesture, o = g.o, w = toWorld(p.x, p.y), now = performance.now();
    const dt = Math.max(now - g.last.t, 1);
    g.v = { x: (w.x - g.last.x) / dt * 16, y: (w.y - g.last.y) / dt * 16 };
    g.last = { ...w, t: now };
    let nx = w.x - g.off.x, ny = w.y - g.off.y;
    const m = magnet(g.id, nx, ny, o.w, o.h);
    o.x = m.x;
    o.y = m.y;
    place(o);
    o.el.style.setProperty("--tilt", (reducedMotion() ? 0 : clamp(g.v.x * 0.9, -14, 14) * Math.min(1, 320 / o.w)) + "deg");
    drawGhost(g);
    emit("dragrect", { x: o.x, y: o.y, w: o.w, h: o.h });
  }
  function dragEnd(g, cancel) {
    const o = g.o;
    o.el.classList.remove("dragging");
    clearGhost();
    emit("dragrect", null);
    $("#guides").innerHTML = "";
    const stale = performance.now() - g.last.t > 90;
    const v = stale || cancel ? { x: 0, y: 0 } : g.v;
    const thrown = Math.hypot(v.x, v.y) > 2.5;
    if (thrown)
      emit("achieve", "throw");
    if (state.gravity) {
      gv.set(g.id, { vx: clamp(v.x, -40, 40), vy: clamp(v.y, -40, 40) });
    } else if (!reducedMotion() && thrown) {
      flying.set(g.id, { vx: clamp(v.x, -70, 70), vy: clamp(v.y, -70, 70) });
      o.el.classList.add("flying");
      startLoop();
    } else
      settle(g.id);
    emit("objects", null);
  }
  function settle(id) {
    const o = objects.get(id);
    o.el.classList.remove("flying");
    o.el.classList.add("settle");
    const W = getLayout().world, r = liveRect(o);
    o.x = Math.max(20, Math.min(W.w - r.w - 20, Math.round(o.x / 20) * 20));
    o.y = Math.max(20, Math.min(W.h - r.h - 20, Math.round(o.y / 20) * 20));
    o.el.style.setProperty("--tilt", "0deg");
    place(o);
    click();
    emit("objects", null);
  }
  function startLoop() {
    if (loopOn)
      return;
    loopOn = true;
    const W = getLayout().world;
    const tick = () => {
      for (const [id, v] of flying) {
        const o = objects.get(id);
        o.x += v.vx;
        o.y += v.vy;
        v.vx *= 0.94;
        v.vy *= 0.94;
        if (!o.panel)
          o.r = clamp(o.r + v.vx * 0.1, -14, 14);
        if (o.x < 20) {
          o.x = 20;
          v.vx = -v.vx * 0.6;
          click(1.3);
        }
        if (o.y < 20) {
          o.y = 20;
          v.vy = -v.vy * 0.6;
          click(1.3);
        }
        if (o.x > W.w - o.w - 20) {
          o.x = W.w - o.w - 20;
          v.vx = -v.vx * 0.6;
          click(1.3);
        }
        if (o.y > W.h - o.h - 20) {
          o.y = W.h - o.h - 20;
          v.vy = -v.vy * 0.6;
          click(1.3);
        }
        place(o);
        if (Math.hypot(v.vx, v.vy) < 0.4) {
          flying.delete(id);
          settle(id);
        }
      }
      emit("objects", null);
      if (flying.size)
        requestAnimationFrame(tick);
      else
        loopOn = false;
    };
    requestAnimationFrame(tick);
  }
  function magnet(id, x, y, w, h) {
    const th = 10 / cam.s;
    let best = { dx: th, dy: th, gx: null, gy: null };
    const me = { xs: [x, x + w / 2, x + w], ys: [y, y + h / 2, y + h] };
    for (const [oid, o] of objects) {
      if (oid === id || !o.el.offsetParent)
        continue;
      const xs = [o.x, o.x + o.w / 2, o.x + o.w], ys = [o.y, o.y + o.h / 2, o.y + o.h];
      me.xs.forEach((a, i) => xs.forEach((b) => {
        const d = Math.abs(a - b);
        if (d < best.dx)
          best = { ...best, dx: d, sx: b - a, gx: { x: b, y1: Math.min(y, o.y), y2: Math.max(y + h, o.y + o.h) } };
      }));
      me.ys.forEach((a, i) => ys.forEach((b) => {
        const d = Math.abs(a - b);
        if (d < best.dy)
          best = { ...best, dy: d, sy: b - a, gy: { y: b, x1: Math.min(x, o.x), x2: Math.max(x + w, o.x + o.w) } };
      }));
    }
    const g = $("#guides");
    let html = "";
    if (best.gx) {
      x += best.sx;
      html += `<i class="guide v" style="left:${best.gx.x}px;top:${best.gx.y1}px;height:${best.gx.y2 - best.gx.y1}px"></i>`;
    }
    if (best.gy) {
      y += best.sy;
      html += `<i class="guide h" style="top:${best.gy.y}px;left:${best.gy.x1}px;width:${best.gy.x2 - best.gy.x1}px"></i>`;
    }
    g.innerHTML = html;
    return { x, y };
  }
  function drawGhost(g) {
    const o = g.o, el = $("#ghost");
    const dx = Math.round(o.x - g.origin.x), dy = Math.round(o.y - g.origin.y);
    if (Math.abs(dx) + Math.abs(dy) < 8) {
      el.innerHTML = "";
      return;
    }
    const x1 = g.origin.x + o.w / 2, y1 = g.origin.y + o.h / 2, x2 = o.x + o.w / 2, y2 = o.y + o.h / 2;
    const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1);
    const sg = (n) => (n >= 0 ? "+" : "") + n;
    el.innerHTML = `<i class="ghost-box" style="left:${g.origin.x}px;top:${g.origin.y}px;width:${o.w}px;height:${o.h}px"></i>
    <i class="ghost-line" style="left:${x1}px;top:${y1}px;width:${L}px;transform:rotate(${a}rad)"></i>
    <span class="ghost-label" style="left:${(x1 + x2) / 2 + 12}px;top:${(y1 + y2) / 2 - 14}px">${t("move")} Δx ${sg(dx)} Δy ${sg(dy)}</span>`;
  }
  function clearGhost() {
    $("#ghost").innerHTML = "";
  }
  function setTidy(tidy) {
    if (state.gravity)
      setGravity(false);
    state.tidy = tidy;
    flying.clear();
    let i = 0;
    for (const o of objects.values()) {
      const target = tidy ? o.tidy : o.home;
      o.el.classList.add("settle");
      o.el.style.transitionDelay = reducedMotion() ? "0s" : i++ * 0.04 + "s";
      Object.assign(o, target);
      place(o);
      setTimeout(() => {
        o.el.style.transitionDelay = "";
      }, 900);
    }
    click(0.8);
    emit("objects", null);
    emit("tidy", tidy);
  }
  function compass(p) {
    if (reducedMotion())
      return;
    const w = toWorld(p.x, p.y);
    const el = document.createElement("div");
    el.className = "ripple";
    el.style.left = w.x - 75 + "px";
    el.style.top = w.y - 75 + "px";
    el.innerHTML = `<svg width="150" height="150" viewBox="0 0 150 150"><circle cx="75" cy="75" r="64" pathLength="1"></circle><path d="M69 75h12M75 69v12"></path><path class="rad" d="M75 75L120 30"></path></svg><span>R 64</span>`;
    $("#ripples").appendChild(el);
    click(0.7);
    setTimeout(() => el.remove(), 1200);
  }
  var chTarget = null;
  var chPos = null;
  var chRaf = null;
  function crosshair(p) {
    const ch = $("#crosshair");
    if (!p || state.tool === "hand") {
      ch.classList.remove("on");
      chTarget = null;
      emit("cursor", null);
      return;
    }
    ch.classList.add("on");
    chTarget = p;
    if (!chPos || reducedMotion())
      chPos = { ...p };
    if (!chRaf)
      chRaf = requestAnimationFrame(chStep);
  }
  function chStep() {
    chRaf = null;
    if (!chTarget)
      return;
    chPos.x += (chTarget.x - chPos.x) * 0.35;
    chPos.y += (chTarget.y - chPos.y) * 0.35;
    const ch = $("#crosshair"), w = toWorld(chPos.x, chPos.y);
    ch.style.setProperty("--cx", chPos.x + "px");
    ch.style.setProperty("--cy", chPos.y + "px");
    emit("cursor", { x: chPos.x, y: chPos.y });
    ch.querySelector(".ch-label").textContent = `X ${String(Math.max(0, Math.round(w.x))).padStart(4, "0")} · Y ${String(Math.max(0, Math.round(w.y))).padStart(4, "0")}`;
    if (Math.abs(chTarget.x - chPos.x) > 0.3 || Math.abs(chTarget.y - chPos.y) > 0.3)
      chRaf = requestAnimationFrame(chStep);
  }
  on("tool", () => crosshair(null));
  var gv = new Map;
  var gLoop = false;
  function setGravity(on) {
    if (on && reducedMotion()) {
      emit("gravity", false);
      return false;
    }
    state.gravity = on;
    gv.clear();
    if (on) {
      for (const [id, o] of objects) {
        if (!o.el.offsetParent)
          continue;
        flying.delete(id);
        o.el.classList.remove("settle", "flying");
        gv.set(id, { vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 6 });
      }
      if (!gLoop) {
        gLoop = true;
        requestAnimationFrame(gravTick);
      }
    }
    emit("gravity", on);
    return on;
  }
  function shakeAll(force = 25) {
    for (const v of gv.values()) {
      v.vx += (Math.random() - 0.5) * force;
      v.vy -= Math.random() * force;
    }
  }
  function gravTick() {
    if (!state.gravity) {
      gLoop = false;
      return;
    }
    const W = getLayout().world;
    const L = getLayout();
    const solids = [...objects.values()].filter((o) => o.el.offsetParent).concat(L.cartouche ? [L.cartouche] : []);
    const order = [...gv.keys()].sort((a, b) => {
      const A = objects.get(a), B = objects.get(b);
      return (B ? B.y + B.h : 0) - (A ? A.y + A.h : 0);
    });
    for (const id of order) {
      const v = gv.get(id), o = objects.get(id);
      if (!o || !o.el.offsetParent)
        continue;
      v.vy = Math.min(v.vy + 0.9, 40);
      v.vx *= 0.985;
      const prevBottom = o.y + o.h;
      o.x += v.vx;
      o.y += v.vy;
      if (o.x < 20) {
        o.x = 20;
        v.vx = -v.vx * 0.5;
      }
      if (o.x > W.w - o.w - 20) {
        o.x = W.w - o.w - 20;
        v.vx = -v.vx * 0.5;
      }
      if (o.y < 20) {
        o.y = 20;
        v.vy = 0;
      }
      let floor = W.h - 20;
      if (v.vy >= 0)
        for (const b of solids) {
          if (b === o || o.x + o.w <= b.x + 6 || o.x >= b.x + b.w - 6)
            continue;
          if (prevBottom <= b.y + 24 && b.y < floor)
            floor = b.y;
        }
      if (o.y + o.h > floor) {
        o.y = floor - o.h;
        if (v.vy > 4) {
          v.vy = -v.vy * 0.32;
          click(1.5);
        } else
          v.vy = 0;
        v.vx *= 0.82;
      }
      place(o);
    }
    emit("objects", null);
    requestAnimationFrame(gravTick);
  }

  // plan/js/icons.js
  var p = {
    select: '<path d="M5 3l14 8-6 1.5L10 19z"/>',
    hand: '<path d="M8 12V5.5a1.5 1.5 0 013 0V11m0-6.5a1.5 1.5 0 013 0V11m0-4.5a1.5 1.5 0 013 0V14a6 6 0 01-6 6h-1a6 6 0 01-5-2.7L3.5 14a1.5 1.5 0 012.4-1.8L8 14"/>',
    measure: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
    pencil: '<path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M14 6l4 4"/>',
    tracing: '<path d="M5 3h10l4 4v14H5z"/><path d="M15 3v4h4"/><path d="M8 12h8M8 16h5" stroke-dasharray="2 2"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
    soundOn: '<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16 9a4 4 0 010 6M18.5 6.5a7.5 7.5 0 010 11"/>',
    soundOff: '<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M17 10l4 4M21 10l-4 4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    fit: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
    tidy: '<rect x="4" y="4" width="7" height="7"/><rect x="13" y="4" width="7" height="7"/><rect x="4" y="13" width="7" height="7"/><rect x="13" y="13" width="7" height="7"/>',
    doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h7M9 8h3"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    erase: '<path d="M4 16l8-8 6 6-5 5H8z"/><path d="M13 19h7"/>',
    arrowL: '<path d="M15 5l-7 7 7 7"/>',
    arrowR: '<path d="M9 5l7 7-7 7"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    musicOff: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/><path d="M3 3l18 18"/>',
    gravity: '<path d="M12 3v11M7.5 9.5L12 14l4.5-4.5"/><circle cx="12" cy="18.5" r="2.5"/><path d="M4 21.5h16"/>',
    visa: '<rect x="4" y="4" width="16" height="16"/><path d="M8 12l3 3 5-6"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 015 0c0 1.7-2.5 2-2.5 4"/><path d="M12 17h.01"/>'
  };
  var icon = (name, size = 20) => `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p[name] || ""}</svg>`;

  // plan/js/toolbar.js
  var LAYERS = [
    ["projects", "layerProjects"],
    ["identity", "layerIdentity"],
    ["timeline", "layerTimeline"],
    ["bom", "layerBom"],
    ["contact", "layerContact"],
    ["game", "layerGame"],
    ["notes", "layerNotes"],
    ["dims", "layerDims"],
    ["grid", "layerGrid"]
  ];
  function renderToolbar() {
    renderTitleblock();
    renderDock();
    renderLayers();
    renderStatus();
    renderHelp();
  }
  function renderTitleblock() {
    const p = state.data.profile;
    $("#titleblock").innerHTML = `
    <button type="button" class="tb-cell tb-title" data-act="home" title="${esc(t("homeHint"))}"><span class="tb-name">${esc(p.name)}<span class="caret">_</span></span></button>
    <span class="tb-cell seg" role="group" aria-label="${esc(t("langCell"))}">
      <button type="button" data-act="lang" data-lang="fr" aria-pressed="${state.lang === "fr"}" lang="fr">FR</button><button type="button" data-act="lang" data-lang="en" aria-pressed="${state.lang === "en"}" lang="en">EN</button>
    </span>
    <a class="tb-cell tb-back" href="../index.html" title="e-Portfolio">← e-Portfolio</a>
    <a class="tb-cell tb-read" href="#recruteur">${esc(t("recruiter"))} →</a>
    <a class="tb-cell tb-cv" href="${esc(p.links.cv)}" target="_blank" rel="noopener" aria-label="${esc(t("cv"))}">${icon("download", 16)} CV</a>`;
  }
  function renderDock() {
    const b = (attrs, ic, label, key, cls = "") => `<button type="button" class="dk ${cls}" ${attrs} ${key ? `aria-keyshortcuts="${key}"` : ""}>${icon(ic, 18)}<span class="dk-tip">${esc(label)}${key ? ` <kbd>${key.replace("Control+", "Ctrl ")}</kbd>` : ""}</span></button>`;
    const tool = (id, ic, key) => b(`data-tool="${id}" aria-pressed="${state.tool === id}" aria-label="${esc(t(id))}"`, ic, t(id), key);
    const dock = $("#dock");
    dock.setAttribute("aria-label", t("tools"));
    dock.innerHTML = `
    <div class="dk-group" role="group" aria-label="${esc(t("tools"))}">
      ${tool("select", "select", "V")}${tool("hand", "hand", "H")}${tool("measure", "measure", "M")}${tool("pencil", "pencil", "P")}
      ${b(`data-act="erase" aria-label="${esc(t("clear"))}" hidden`, "erase", t("clear"), "", "dk-erase")}
    </div>
    <div class="dk-group">
      ${b(`data-act="tracing" aria-pressed="${state.tracing}" aria-label="${esc(t("tracing"))}"`, "tracing", t("tracing"), "T")}
      ${b(`data-act="layers" aria-expanded="false" aria-controls="layersPanel" aria-label="${esc(t("layers"))}"`, "layers", t("layers"))}
      ${b(`data-act="palette" aria-label="${esc(t("search"))}"`, "search", t("search"), "Control+K")}
    </div>
    <div class="dk-group">
      ${b(`data-act="sound" aria-pressed="${state.sound}" aria-label="${esc(t("sound"))}"`, state.sound ? "soundOn" : "soundOff", state.sound ? t("soundOn") : t("soundOff"))}
      ${b(`data-act="gravity" aria-pressed="${state.gravity}" aria-label="${esc(t("gravity"))}"`, "gravity", state.gravity ? t("gravityOff") : t("gravity"))}
      ${b(`data-act="tidy" aria-pressed="${state.tidy}" aria-label="${esc(state.tidy ? t("untidy") : t("tidy"))}"`, "tidy", state.tidy ? t("untidy") : t("tidy"))}
      ${b(`data-act="help" aria-expanded="false" aria-controls="help" aria-label="${esc(t("help"))}"`, "help", t("help"), "?")}
    </div>
    <div class="dk-group dk-zoom" role="group" aria-label="Zoom">
      ${b(`data-act="zoomOut" aria-label="${esc(t("zoomOut"))}"`, "minus", t("zoomOut"), "-")}
      <div class="sb-bar" aria-hidden="true"><div class="sb-segs"><i></i><i></i><i></i><i></i></div><span class="sb-max"></span></div>
      <output class="sb-label"></output>
      ${b(`data-act="zoomIn" aria-label="${esc(t("zoomIn"))}"`, "plus", t("zoomIn"), "+")}
      ${b(`data-act="fit" aria-label="${esc(t("fit"))}"`, "fit", t("fit"), "0")}
    </div>`;
    updateErase();
    updateScalebar();
  }
  function renderLayers() {
    const pnl = $("#layersPanel");
    pnl.setAttribute("role", "group");
    pnl.setAttribute("aria-label", t("layers"));
    pnl.innerHTML = `<p class="pop-title">${esc(t("layers"))}</p>` + LAYERS.filter(([k]) => k !== "game" || state.gameUnlocked).map(([k, label]) => `<label class="check"><input type="checkbox" data-layer="${k}" ${state.layers[k] ? "checked" : ""}><span class="box" aria-hidden="true"></span>${esc(t(label))}</label>`).join("");
  }
  function renderStatus() {
    $("#shortcuts").textContent = t("shortcuts");
    updateScalebar();
  }
  function updateScalebar() {
    const nice = [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
    let v = nice[0];
    for (const n of nice)
      if (n * cam.s <= 90)
        v = n;
    const segs = $(".sb-segs");
    if (!segs)
      return;
    segs.style.width = Math.round(v * cam.s) + "px";
    $(".sb-max").textContent = v >= 1000 ? `${v / 1000} m` : `${v} mm`;
    $(".sb-label").textContent = scaleLabel();
  }
  function renderHelp() {
    const rows = [["Ctrl K", t("search")], ["V", t("select")], ["H " + t("spaceDrag"), t("hand")], ["M", t("measure")], ["P", t("pencil")], ["T", t("tracing")], ["+ / −", t("zoomIn") + " / " + t("zoomOut")], ["0", t("fit")], ["← ↑ → ↓", t("panKeys")], ["Échap / Esc", t("close")]];
    $("#help").setAttribute("aria-label", t("help"));
    $("#help").innerHTML = `
    <div class="help-head"><h2 class="cond">${esc(t("help"))}</h2><button type="button" class="sb-btn" data-act="help" aria-label="${esc(t("close"))}">${icon("close", 18)}</button></div>
    <p>${esc(t("hint"))}</p>
    <p><button type="button" class="btn-line" data-act="visa">${icon("visa", 16)} ${esc(t("carnetTitle"))}</button></p>
    <dl>${rows.map(([k, v]) => `<dt><kbd>${esc(k)}</kbd></dt><dd>${esc(v)}</dd>`).join("")}</dl>`;
  }
  function applyLayers() {
    const app = $("#app");
    for (const [k] of LAYERS)
      app.classList.toggle(`hide-${k}`, !state.layers[k]);
    emit("layers", state.layers);
  }
  var toastTimer;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("on"), 2600);
  }
  function fitAll() {
    const w = getLayout().world;
    flyTo({ x: 0, y: 0, w: w.w, h: w.h }, { pad: 10 });
    whoosh();
  }
  function goHome() {
    flyTo(homeRect(getLayout()), { pad: 10, maxScale: 1 });
    whoosh();
  }
  function togglePopover(btn, panel, force) {
    const open = force ?? panel.hidden;
    panel.hidden = !open;
    btn?.setAttribute("aria-expanded", String(open));
    if (open && btn) {
      const r = btn.getBoundingClientRect();
      if (panel.id === "layersPanel") {
        panel.style.left = Math.max(8, Math.min(r.left - 100, window.innerWidth - 280)) + "px";
        panel.style.top = "auto";
        panel.style.bottom = window.innerHeight - r.top + 12 + "px";
        panel.querySelector("input")?.focus();
      }
    }
  }
  var layersBtn = () => $('#dock [data-act="layers"]');
  var helpBtn = () => $('#dock [data-act="help"]');
  function initToolbar(actions) {
    const onClick = async (e) => {
      const b = e.target.closest("button");
      if (!b)
        return;
      if (b.dataset.tool) {
        setTool(b.dataset.tool);
        return;
      }
      switch (b.dataset.act) {
        case "home":
          goHome();
          break;
        case "tracing":
          setTracing(!state.tracing);
          toast(state.tracing ? t("tracingHint") : t("tracing"));
          break;
        case "sound":
          state.sound = !state.sound;
          savePrefs();
          renderDock();
          toast(state.sound ? t("soundOn") : t("soundOff"));
          click();
          break;
        case "erase":
          clearInk();
          break;
        case "layers":
          togglePopover(layersBtn(), $("#layersPanel"));
          break;
        case "help":
          togglePopover(helpBtn(), $("#help"));
          if (!$("#help").hidden)
            $("#help button").focus();
          else
            helpBtn()?.focus();
          break;
        case "palette":
          actions.openPalette();
          break;
        case "zoomIn":
          zoomCenter(1.25);
          break;
        case "zoomOut":
          zoomCenter(1 / 1.25);
          break;
        case "fit":
          fitAll();
          break;
        case "tidy":
          setTidy(!state.tidy);
          break;
        case "gravity": {
          const want = !state.gravity, ok = setGravity(want);
          if (want && ok) {
            fitAll();
            toast(t("gravityOn"));
          } else if (want)
            toast(t("gravityReduced"));
          break;
        }
        case "lang":
          if (b.dataset.lang !== state.lang)
            actions.setLang(b.dataset.lang);
          break;
      }
    };
    for (const id of ["#dock", "#titleblock", "#help"])
      $(id).addEventListener("click", onClick);
    $("#layersPanel").addEventListener("change", (e) => {
      const k = e.target.dataset.layer;
      if (!k)
        return;
      state.layers[k] = e.target.checked;
      applyLayers();
    });
    document.addEventListener("pointerdown", (e) => {
      const pnl = $("#layersPanel");
      if (!pnl.hidden && !pnl.contains(e.target) && !e.target.closest('[data-act="layers"]'))
        togglePopover(layersBtn(), pnl, false);
    });
    window.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        actions.openPalette();
        return;
      }
      if (e.key === "Escape" && !$("#layersPanel").hidden) {
        togglePopover(layersBtn(), $("#layersPanel"), false);
        layersBtn()?.focus();
        return;
      }
      if (e.key === "Escape" && !$("#help").hidden) {
        togglePopover(helpBtn(), $("#help"), false);
        helpBtn()?.focus();
        return;
      }
      const field = /^(TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.tagName === "INPUT" && e.target.type !== "checkbox";
      if (field || document.querySelector("dialog[open]") || state.recruiter)
        return;
      if (e.ctrlKey || e.metaKey || e.altKey)
        return;
      if (e.key === "Escape") {
        setTool("select");
        return;
      }
      const map = { v: "select", h: "hand", m: "measure", p: "pencil" };
      const k = e.key.toLowerCase();
      if (map[k]) {
        setTool(map[k]);
        return;
      }
      if (k === "t") {
        setTracing(!state.tracing);
        toast(state.tracing ? t("tracingHint") : t("tracing"));
      }
      if (e.key === "?") {
        togglePopover(helpBtn(), $("#help"));
      }
      if (e.key === "0")
        fitAll();
    });
    on("tool", (tool) => {
      $$("#dock [data-tool]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tool === tool)));
      if (tool === "measure")
        toast(t("measureHint"));
      if (tool === "pencil")
        toast(t("pencilHint"));
      updateErase();
    });
    on("tracing", (v) => $('#dock [data-act="tracing"]')?.setAttribute("aria-pressed", String(v)));
    on("ink", updateErase);
    on("tidy", () => renderDock());
    on("gravity", () => renderDock());
    on("camera", updateScalebar);
  }
  function updateErase() {
    const b = $("#dock .dk-erase");
    if (!b)
      return;
    b.hidden = !(state.tool === "pencil" || $("#ink .stroke") || $("#measure"));
  }

  // plan/js/minimap.js
  var MW = 180;
  var k = 1;
  var svg;
  var view;
  var objG;
  function renderMinimap() {
    const L = getLayout(), box = $("#minimap");
    k = MW / L.world.w;
    const H = Math.round(L.world.h * k);
    box.setAttribute("aria-hidden", "true");
    const zones = Object.entries(L.zones).filter(([k]) => k !== "game" || state.gameUnlocked).map(([, z]) => z).map((z) => `<rect class="mm-zone" x="${z.x * k}" y="${z.y * k}" width="${z.w * k}" height="${z.h * k}"/>`).join("");
    box.innerHTML = `<svg width="${MW}" height="${H}" viewBox="0 0 ${MW} ${H}">
    <rect class="mm-sheet" x="0.5" y="0.5" width="${MW - 1}" height="${H - 1}"/>${zones}<g class="mm-objs"></g><rect class="mm-view"/></svg>`;
    svg = box.querySelector("svg");
    view = box.querySelector(".mm-view");
    objG = box.querySelector(".mm-objs");
    drawObjects();
    drawView();
    let dragging = false;
    const go = (e) => {
      const r = svg.getBoundingClientRect();
      const wx = (e.clientX - r.left) / k, wy = (e.clientY - r.top) / k;
      const { w, h } = vpSize();
      cam.x = w / 2 - wx * cam.s;
      cam.y = h / 2 - wy * cam.s;
      apply();
    };
    svg.addEventListener("pointerdown", (e) => {
      dragging = true;
      svg.setPointerCapture(e.pointerId);
      go(e);
    });
    svg.addEventListener("pointermove", (e) => {
      if (dragging)
        go(e);
    });
    svg.addEventListener("pointerup", () => {
      dragging = false;
    });
  }
  function drawObjects() {
    if (!objG)
      return;
    objG.innerHTML = [...objects.values()].filter((o) => o.el.offsetParent).map((o) => `<rect class="${o.project ? "mm-proj" : "mm-obj"}${o.el.classList.contains("hl") ? " hl" : ""}" x="${o.x * k}" y="${o.y * k}" width="${o.w * k}" height="${o.h * k}"/>`).join("");
  }
  function drawView() {
    if (!view)
      return;
    const { w, h } = vpSize();
    view.setAttribute("x", -cam.x / cam.s * k);
    view.setAttribute("y", -cam.y / cam.s * k);
    view.setAttribute("width", w / cam.s * k);
    view.setAttribute("height", h / cam.s * k);
  }
  on("camera", drawView);
  on("objects", drawObjects);
  on("highlight", drawObjects);

  // plan/js/timeline.js
  var STEP_DEG = 90;
  var drag = null;
  var extra = 0;
  function defaultRevision() {
    const tl = state.data.profile.timeline;
    let i = tl.length - 1;
    while (i > 0 && tl[i].planned)
      i--;
    return i;
  }
  function renderTimeline() {
    const tl = state.data.profile.timeline;
    $("#z-timeline").innerHTML = `
    <div class="tl-head">
      <h3 class="cond tl-title">${esc(t("timelineTitle"))}</h3>
      <p class="hand mute">${esc(t("gearHint"))}</p>
    </div>
    <div class="tl-main">
      <div class="gears">
        <svg class="gear" width="300" height="230" viewBox="0 0 300 230" role="slider" tabindex="0"
             aria-label="${esc(t("gearLabel"))}" aria-valuemin="0" aria-valuemax="${tl.length - 1}">
          <g class="g-big"><g class="g-spin"><circle cx="100" cy="115" r="70" class="teeth" stroke-dasharray="10.996 10.996"/><circle cx="100" cy="115" r="52" class="rim"/><circle cx="100" cy="115" r="12" class="rim"/>
            <path d="M100 63v104M48 115h104" class="spoke"/><path d="M63 78l74 74M137 78l-74 74" class="spoke thin"/></g></g>
          <g class="g-small"><g class="g-spin rev"><circle cx="208.5" cy="115" r="46" class="g-hit"/><circle cx="208.5" cy="115" r="38.5" class="teeth y" stroke-dasharray="10.996 10.996"/><circle cx="208.5" cy="115" r="24" class="rim y"/><circle cx="208.5" cy="115" r="7" class="rim y"/></g></g>
          <text x="100" y="121" class="gear-rev" text-anchor="middle"></text>
        </svg>
        <div class="gear-btns">
          <button type="button" class="btn-line" data-rev="-1">← ${esc(t("prevRev"))}</button>
          <button type="button" class="btn-line" data-rev="1">${esc(t("nextRev"))} →</button>
        </div>
      </div>
      <ol class="track" style="--n:${tl.length}">
        ${tl.map((s, i) => `<li class="tl-step${s.planned ? " planned" : ""}" data-i="${i}">
            <button type="button" class="tl-node" data-goto="${i}" aria-label="${esc(t("revision"))} ${s.rev} — ${esc(L(s.title))}"><span>${s.rev}</span></button>
            <span class="tl-date mono">${esc(s.from.replace("-", "/"))}</span>
            <span class="tl-name">${esc(L(s.title))}</span>
          </li>`).join("")}
      </ol>
    </div>
    <div class="tl-card" aria-live="polite"></div>`;
    bindGear();
    $("#z-timeline").addEventListener("click", (e) => {
      const b = e.target.closest("[data-rev], [data-goto]");
      if (!b)
        return;
      if (b.dataset.rev)
        setRevision(state.revision + Number(b.dataset.rev));
      else
        setRevision(Number(b.dataset.goto));
    });
    update(false);
  }
  function renderCartouche() {
    const p = state.data.profile, tl = p.timeline;
    $("#cartouche").innerHTML = `
    <div class="ct-title cond">Portfolio — ${esc(p.name)}<span class="caret">_</span></div>
    <div class="ct-cell"><span class="mute">${esc(t("drawnBy"))}</span>${esc(p.name)}</div>
    <div class="ct-cell"><span class="mute">${esc(t("place"))}</span>${esc(p.location)}</div>
    <div class="ct-cell"><span class="mute">${esc(t("contact"))}</span><a href="#contact" data-fly="contact">${esc(p.email)}</a></div>
    <div class="ct-cell"><span class="mute">${esc(t("links"))}</span><a href="${esc(p.links.github)}" target="_blank" rel="noopener">GitHub</a> · <a href="${esc(p.links.linkedin)}" target="_blank" rel="noopener">LinkedIn</a></div>
    <div class="ct-cell ct-visa"></div>
    <span class="approved-stamp cond" aria-hidden="true"></span>
    <div class="ct-revs" role="group" aria-label="${esc(t("revisions"))}"><span class="mute">${esc(t("revisions"))}</span>
      ${tl.map((s, i) => `<button type="button" class="ct-rev" data-goto="${i}" title="${esc(L(s.title))}">${s.rev}</button>`).join("")}
    </div>`;
    $("#cartouche").addEventListener("click", (e) => {
      const b = e.target.closest("[data-goto]");
      if (b)
        setRevision(Number(b.dataset.goto));
    });
    update(false);
  }
  function setRevision(i) {
    const n = state.data.profile.timeline.length;
    const next = Math.max(0, Math.min(n - 1, i));
    if (next === state.revision) {
      update(true);
      return;
    }
    state.revision = next;
    click(0.9);
    update(true);
    emit("revision", next);
  }
  function update(animate) {
    const tl = state.data.profile.timeline, r = state.revision, step = tl[r];
    const g = $("#z-timeline .gear");
    if (g) {
      const deg = r * STEP_DEG + extra;
      g.classList.toggle("turning", animate && !drag && !reducedMotion());
      g.style.setProperty("--rot", deg + "deg");
      g.style.setProperty("--rot2", -deg * 20 / 11 + "deg");
      g.setAttribute("aria-valuenow", r);
      g.setAttribute("aria-valuetext", `${t("revision")} ${step.rev} — ${L(step.title)}, ${step.place}`);
      g.querySelector(".gear-rev").textContent = step.rev;
      $$("#z-timeline .tl-step").forEach((li, i) => {
        li.classList.toggle("drawn", i <= r);
        li.classList.toggle("current", i === r);
      });
      $("#z-timeline .track").style.setProperty("--progress", tl.length > 1 ? r / (tl.length - 1) : 1);
      $("#z-timeline .tl-card").innerHTML = `
      <p class="mono yellow small">${esc(t("revision"))} ${step.rev} · ${esc(step.from.replace("-", "/"))}${step.planned ? " · " + esc(t("planned")) : ""}</p>
      <h4 class="cond">${esc(L(step.title))}</h4>
      <p class="tl-place">${esc(step.place)}</p>
      <p>${esc(L(step.desc))}</p>`;
      $$("#z-timeline [data-rev]").forEach((b) => {
        b.disabled = b.dataset.rev === "-1" && r === 0 || b.dataset.rev === "1" && r === tl.length - 1;
      });
    }
    $$("#cartouche .ct-rev").forEach((b, i) => b.setAttribute("aria-pressed", String(i === r)));
    const cutoff = tl[r + 1] ? monthNum(tl[r + 1].from) : Infinity;
    for (const p of state.data.projects) {
      const o = objects.get(p.id);
      if (o)
        o.el.classList.toggle("future", monthNum(p.date) >= cutoff);
    }
  }
  function bindGear() {
    const g = $("#z-timeline .gear");
    const center = () => {
      const r = g.getBoundingClientRect();
      return { x: r.left + r.width * (100 / 300), y: r.top + r.height / 2 };
    };
    const ang = (e, c) => Math.atan2(e.clientY - c.y, e.clientX - c.x) * 180 / Math.PI;
    g.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      const c = center();
      drag = { c, a: ang(e, c) };
      g.setPointerCapture(e.pointerId);
      g.classList.add("grab");
    });
    g.addEventListener("pointermove", (e) => {
      if (!drag)
        return;
      const a = ang(e, drag.c);
      let d = a - drag.a;
      if (d > 180)
        d -= 360;
      if (d < -180)
        d += 360;
      drag.a = a;
      extra += d;
      if (extra > STEP_DEG / 2 && state.revision < state.data.profile.timeline.length - 1) {
        extra -= STEP_DEG;
        setRevision(state.revision + 1);
      } else if (extra < -STEP_DEG / 2 && state.revision > 0) {
        extra += STEP_DEG;
        setRevision(state.revision - 1);
      }
      extra = Math.max(-STEP_DEG / 2, Math.min(STEP_DEG / 2, extra));
      update(false);
    });
    const end = () => {
      if (!drag)
        return;
      drag = null;
      extra = 0;
      g.classList.remove("grab");
      update(true);
    };
    g.addEventListener("pointerup", end);
    g.addEventListener("pointercancel", end);
    let wheelAt = 0;
    g.addEventListener("wheel", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const now = performance.now();
      if (Math.abs(e.deltaY) > 4 && now - wheelAt > 350) {
        wheelAt = now;
        setRevision(state.revision + (e.deltaY > 0 ? 1 : -1));
      }
    }, { passive: false });
    g.addEventListener("keydown", (e) => {
      const n = state.data.profile.timeline.length;
      const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (k) {
        e.preventDefault();
        setRevision(state.revision + k);
      }
      if (e.key === "Home") {
        e.preventDefault();
        setRevision(0);
      }
      if (e.key === "End") {
        e.preventDefault();
        setRevision(n - 1);
      }
    });
  }

  // plan/js/bom.js
  function skillsTable() {
    const { profile, projects } = state.data;
    const cat = new Map(profile.skills.map((s) => [s.name, s.cat]));
    const names = new Set([...profile.skills.map((s) => s.name), ...projects.flatMap((p) => p.stack)]);
    return [...names].map((name) => {
      const used = projects.filter((p) => p.stack.includes(name));
      return { name, cat: cat.get(name) || { fr: "Autre", en: "Other" }, used };
    }).sort((a, b) => b.used.length - a.used.length || a.name.localeCompare(b.name));
  }
  function renderBom() {
    const rows = skillsTable();
    $("#z-bom").innerHTML = `
    <div class="bom-head">
      <h3 class="cond">${esc(t("bomTitle"))}</h3>
      <p class="hand mute">${esc(t("bomHint"))}</p>
      <button type="button" class="btn-line bom-clear" ${state.bom ? "" : "hidden"}>${esc(t("bomClear"))}</button>
    </div>
    <div class="scroll">
      <table class="bom">
        <thead><tr><th scope="col">${esc(t("bomRep"))}</th><th scope="col">${esc(t("bomName"))}</th><th scope="col">${esc(t("bomCat"))}</th><th scope="col" class="num">${esc(t("bomQty"))}</th><th scope="col">${esc(t("usedIn"))}</th></tr></thead>
        <tbody>
          ${rows.map((r, i) => `<tr data-skill="${esc(r.name)}">
            <td class="mono">${String(i + 1).padStart(2, "0")}</td>
            <td>${r.used.length ? `<button type="button" class="bom-pick" data-skill="${esc(r.name)}" aria-pressed="${state.bom === r.name}">${esc(r.name)}</button>` : `<span class="bom-nopick">${esc(r.name)}</span>`}</td>
            <td class="mute">${esc(L(r.cat))}</td>
            <td class="num mono">${r.used.length || "—"}</td>
            <td class="small">${esc(r.used.map((p) => p.name).join(", "))}</td>
          </tr>`).join("")}
        </tbody>
      </table>
    </div>`;
    $("#z-bom").addEventListener("click", (e) => {
      const b = e.target.closest(".bom-pick");
      if (b) {
        selectSkill(state.bom === b.dataset.skill ? null : b.dataset.skill);
        return;
      }
      if (e.target.closest(".bom-clear"))
        selectSkill(null);
    });
    applyHighlight(false);
  }
  function selectSkill(name, { fly = true } = {}) {
    state.bom = name;
    $$("#z-bom .bom-pick").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.skill === name)));
    $$("#z-bom tr[data-skill]").forEach((tr) => tr.classList.toggle("on", tr.dataset.skill === name));
    const clear = $("#z-bom .bom-clear");
    if (clear)
      clear.hidden = !name;
    applyHighlight(fly);
    click(1.1);
  }
  function applyHighlight(fly) {
    const name = state.bom;
    const hits = [];
    for (const p of state.data.projects) {
      const o = objects.get(p.id);
      if (!o)
        continue;
      const hit = !!name && p.stack.includes(name);
      o.el.classList.toggle("hl", hit);
      o.el.classList.toggle("faded", !!name && !hit);
      if (hit)
        hits.push(o);
    }
    emit("highlight", name);
    if (fly && hits.length) {
      const x = Math.min(...hits.map((o) => o.x)), y = Math.min(...hits.map((o) => o.y));
      const x2 = Math.max(...hits.map((o) => o.x + o.w)), y2 = Math.max(...hits.map((o) => o.y + o.h));
      flyTo({ x, y, w: x2 - x, h: y2 - y }, { pad: 90, maxScale: 1 });
    }
  }

  // plan/js/contact.js
  function renderContact() {
    const p = state.data.profile;
    const today = new Date().toLocaleDateString(state.lang === "fr" ? "fr-FR" : "en-GB");
    $("#z-contact").innerHTML = `
    <form class="order" novalidate>
      <div class="order-head">
        <h3 class="cond" id="contact-title">${esc(t("orderTitle"))}</h3>
        <p class="mono small mute">Nº JA-${new Date().getFullYear()}-0001 · ${esc(today)}</p>
      </div>
      <p class="hand mute">${esc(t("orderIntro"))}</p>
      <div class="order-grid">
        <label class="field"><span>${esc(t("fName"))} *</span><input name="name" autocomplete="name" required></label>
        <label class="field"><span>${esc(t("fEmail"))} *</span><input name="email" type="email" autocomplete="email" required></label>
        <label class="field full"><span>${esc(t("fSubject"))}</span>
          <select name="subject">${t("fSubjects").map((s) => `<option>${esc(s)}</option>`).join("")}</select></label>
        <label class="field full"><span>${esc(t("fMessage"))} *</span><textarea name="message" rows="5" required></textarea></label>
      </div>
      <div class="order-foot">
        <button type="submit" class="btn-solid">${esc(t("fSend"))} →</button>
        <p class="order-status" role="status" aria-live="polite"></p>
      </div>
      <div class="stamp" aria-hidden="true"></div>
    </form>
    <p class="mono small order-alt">${esc(p.email)} · ${esc(p.location)}</p>`;
    const form = $("#z-contact form");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      submit(form);
    });
  }
  async function submit(form) {
    const p = state.data.profile, status = form.querySelector(".order-status");
    let first = null;
    for (const el of form.querySelectorAll("[required]")) {
      const bad = !el.value.trim() || el.type === "email" && !el.checkValidity();
      el.setAttribute("aria-invalid", String(bad));
      if (bad && !first)
        first = el;
    }
    if (first) {
      status.textContent = t("required");
      first.focus();
      return;
    }
    const data = Object.fromEntries(new FormData(form));
    const text = `${data.subject}

${data.message}

— ${data.name} <${data.email}>`;
    if (p.contactEndpoint) {
      try {
        const res = await fetch(p.contactEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) });
        if (!res.ok)
          throw new Error(res.status);
        stampIt(form, t("stampSent"));
        status.textContent = t("sentText");
        form.reset();
      } catch {
        status.innerHTML = `${esc(t("errorText"))} <strong>${esc(p.email)}</strong>`;
      }
      return;
    }
    stampIt(form, t("stampDraft"));
    const mail = `mailto:${encodeURIComponent(p.email)}?subject=${encodeURIComponent(data.subject)}&body=${encodeURIComponent(text)}`;
    status.innerHTML = `${esc(t("draftText"))} <strong>${esc(p.email)}</strong>
    <span class="order-actions"><button type="button" class="btn-line copy-msg">${esc(t("copy"))}</button> <a class="btn-line" href="${mail}">${esc(p.email)} ↗</a></span>`;
    status.querySelector(".copy-msg").addEventListener("click", async (e) => {
      try {
        await navigator.clipboard.writeText(text);
        e.target.textContent = t("copied");
      } catch {
        e.target.textContent = "—";
      }
    });
  }
  function stampIt(form, label) {
    const s = form.querySelector(".stamp");
    s.textContent = label;
    s.classList.remove("on");
    s.offsetWidth;
    s.classList.add("on");
    stamp();
  }

  // plan/js/game.js
  var SIZES2 = { s: [5, 4], m: [7, 5], l: [9, 6] };
  var DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  var rotBits = (b, r) => {
    r %= 4;
    return (b << r | b >> 4 - r) & 15;
  };
  var g = null;
  var focus = 0;
  var timer = null;
  function newGame(size = g?.size || "m") {
    const [cols, rows] = SIZES2[size];
    const n = cols * rows, base = new Array(n).fill(0), seen = new Array(n).fill(false);
    const src = Math.floor(rows / 2) * cols + Math.floor(cols / 2);
    const stack = [src];
    seen[src] = true;
    while (stack.length) {
      const i = stack[stack.length - 1], x = i % cols, y = Math.floor(i / cols);
      const opts = [0, 1, 2, 3].filter((d) => {
        const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
        return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen[ny * cols + nx];
      });
      if (!opts.length) {
        stack.pop();
        continue;
      }
      const d = opts[Math.floor(Math.random() * opts.length)], j = (y + DIRS[d][1]) * cols + x + DIRS[d][0];
      base[i] |= 1 << d;
      base[j] |= 1 << (d + 2) % 4;
      seen[j] = true;
      stack.push(j);
    }
    const cells = base.map((b) => ({ base: b, rot: Math.floor(Math.random() * 4), turns: 0 }));
    g = { cols, rows, cells, src, moves: 0, t0: null, won: false, size };
    if (powered().size === n)
      cells[(src + 1) % n].rot += 1;
    focus = src;
  }
  var conn = (c) => rotBits(c.base, c.rot);
  function powered() {
    const on = new Set([g.src]), q = [g.src];
    while (q.length) {
      const i = q.shift(), x = i % g.cols, y = Math.floor(i / g.cols), c = conn(g.cells[i]);
      for (let d = 0;d < 4; d++) {
        if (!(c & 1 << d))
          continue;
        const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
        if (nx < 0 || ny < 0 || nx >= g.cols || ny >= g.rows)
          continue;
        const j = ny * g.cols + nx;
        if (!on.has(j) && conn(g.cells[j]) & 1 << (d + 2) % 4) {
          on.add(j);
          q.push(j);
        }
      }
    }
    return on;
  }
  var bitsCount = (b) => (b & 1) + (b >> 1 & 1) + (b >> 2 & 1) + (b >> 3 & 1);
  var dirNames = () => t("gameDirs");
  function tileSVG(c, i) {
    const arms = [0, 1, 2, 3].filter((d) => c.base & 1 << d).map((d) => {
      const [dx, dy] = DIRS[d];
      return `<path d="M32 32L${32 + dx * 32} ${32 + dy * 32}"/>`;
    }).join("");
    const kind = i === g.src ? "src" : bitsCount(c.base) === 1 ? "leaf" : "node";
    const center = kind === "src" ? '<rect x="20" y="20" width="24" height="24" class="g-src"/>' : kind === "leaf" ? '<rect x="22" y="24" width="20" height="14" rx="2" class="g-leaf"/><path d="M28 42h8" class="g-thin"/>' : '<circle cx="32" cy="32" r="4" class="g-dot"/>';
    return `<svg viewBox="0 0 64 64" aria-hidden="true"><g class="g-rot" style="transform:rotate(${(c.rot + c.turns * 4) * 90}deg)">${arms}${center}</g></svg>`;
  }
  function renderGame() {
    if (!g)
      newGame("m");
    const best = store.get("jalet-route-best", {});
    const on = powered(), n = g.cells.length;
    const names = dirNames();
    $("#z-game").innerHTML = `
    <div class="game-head">
      <h3 class="cond">${esc(t("gameTitle"))}</h3>
      <p class="hand mute">${esc(t("gameHint"))}</p>
    </div>
    <div class="game-main">
      <div class="g-grid${g.won ? " won" : ""}" role="group" aria-label="${esc(t("gameGrid"))}" style="--cols:${g.cols}">
        ${g.cells.map((c, i) => {
      const dirs = [0, 1, 2, 3].filter((d) => conn(c) & 1 << d).map((d) => names[d]).join(", ");
      const role = i === g.src ? t("gameServer") : bitsCount(c.base) === 1 ? t("gameTerminal") : t("gameCable");
      return `<button type="button" class="g-tile${on.has(i) ? " on" : ""}${i === g.src ? " is-src" : ""}" data-i="${i}" tabindex="${i === focus ? 0 : -1}"
            aria-label="${esc(role)}, ${esc(t("gameRow"))} ${Math.floor(i / g.cols) + 1}, ${esc(t("gameCol"))} ${i % g.cols + 1} : ${esc(dirs)}. ${esc(on.has(i) ? t("gameOn") : t("gameOff"))}">${tileSVG(c, i)}</button>`;
    }).join("")}
      </div>
      <div class="g-side">
        <p class="g-stat"><span class="mute">${esc(t("gameLinked"))}</span><b class="mono">${on.size} / ${n}</b></p>
        <div class="g-meter" aria-hidden="true"><i style="width:${Math.round(on.size / n * 100)}%"></i></div>
        <p class="g-stat"><span class="mute">${esc(t("gameMoves"))}</span><b class="mono">${g.moves}</b></p>
        <p class="g-stat"><span class="mute">${esc(t("gameTime"))}</span><b class="mono g-time">${fmt(elapsed())}</b></p>
        <p class="g-stat"><span class="mute">${esc(t("gameBest"))}</span><b class="mono">${best[g.size] ? `${best[g.size].moves} · ${fmt(best[g.size].ms)}` : "—"}</b></p>
        <div class="g-size" role="group" aria-label="${esc(t("gameSize"))}">
          ${Object.keys(SIZES2).map((k) => `<button type="button" class="btn-line" data-size="${k}" aria-pressed="${g.size === k}">${SIZES2[k][0]}×${SIZES2[k][1]}</button>`).join("")}
        </div>
        <button type="button" class="btn-solid g-new">${esc(t("gameNew"))}</button>
        <p class="g-status" role="status" aria-live="polite">${g.won ? esc(t("gameWon", { m: g.moves, s: fmt(elapsed()) })) : ""}</p>
      </div>
    </div>`;
    bind();
  }
  var elapsed = () => g.t0 ? (g.won ? g.tEnd : performance.now()) - g.t0 : 0;
  var fmt = (ms) => {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };
  function bind() {
    const root = $("#z-game");
    root.querySelector(".g-grid").addEventListener("click", (e) => {
      const b = e.target.closest(".g-tile");
      if (b)
        turn(Number(b.dataset.i));
    });
    root.querySelector(".g-grid").addEventListener("keydown", onKey2);
    root.querySelector(".g-new").addEventListener("click", () => {
      newGame();
      renderGame();
      click();
    });
    root.querySelectorAll("[data-size]").forEach((b) => b.addEventListener("click", () => {
      newGame(b.dataset.size);
      renderGame();
      click();
    }));
  }
  function turn(i) {
    if (g.won)
      return;
    if (!g.t0) {
      g.t0 = performance.now();
      clearInterval(timer);
      timer = setInterval(tickTime, 1000);
    }
    const c = g.cells[i];
    c.rot += 1;
    if (c.rot === 4) {
      c.rot = 0;
      c.turns += 1;
    }
    g.moves++;
    focus = i;
    click(1.2);
    if (powered().size === g.cells.length)
      win();
    updateTiles();
  }
  function updateTiles() {
    const on = powered(), n = g.cells.length, names = dirNames();
    document.querySelectorAll("#z-game .g-tile").forEach((b) => {
      const i = Number(b.dataset.i), c = g.cells[i];
      b.classList.toggle("on", on.has(i));
      b.tabIndex = i === focus ? 0 : -1;
      b.querySelector(".g-rot").style.transform = `rotate(${(c.rot + c.turns * 4) * 90}deg)`;
      const dirs = [0, 1, 2, 3].filter((d) => conn(c) & 1 << d).map((d) => names[d]).join(", ");
      b.setAttribute("aria-label", b.getAttribute("aria-label").replace(/:.*$/, `: ${dirs}. ${on.has(i) ? t("gameOn") : t("gameOff")}`));
    });
    const stats = document.querySelectorAll("#z-game .g-stat b");
    stats[0].textContent = `${on.size} / ${n}`;
    stats[1].textContent = g.moves;
    $("#z-game .g-meter i").style.width = Math.round(on.size / n * 100) + "%";
    if (g.won)
      renderGame();
  }
  function tickTime() {
    const el = $("#z-game .g-time");
    if (el && g && !g.won)
      el.textContent = fmt(elapsed());
  }
  function win() {
    g.won = true;
    g.tEnd = performance.now();
    clearInterval(timer);
    const best = store.get("jalet-route-best", {}), cur = { moves: g.moves, ms: elapsed() };
    if (!best[g.size] || cur.moves < best[g.size].moves || cur.moves === best[g.size].moves && cur.ms < best[g.size].ms) {
      best[g.size] = cur;
      store.set("jalet-route-best", best);
    }
    stamp();
    emit("achieve", "game");
    if (!reducedMotion())
      setTimeout(() => $("#z-game .g-grid")?.classList.add("flow"), 50);
  }
  function onKey2(e) {
    const k = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -g.cols, ArrowDown: g.cols }[e.key];
    if (k !== undefined) {
      e.preventDefault();
      e.stopPropagation();
      const x = focus % g.cols;
      if (k === -1 && x === 0 || k === 1 && x === g.cols - 1)
        return;
      const j = focus + k;
      if (j < 0 || j >= g.cells.length)
        return;
      focus = j;
      updateTiles();
      document.querySelector(`#z-game .g-tile[data-i="${j}"]`)?.focus({ preventScroll: true });
    }
  }
  function initEasterEgg(onUnlock) {
    let typed = "";
    window.addEventListener("keydown", (e) => {
      if (state.gameUnlocked || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1)
        return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))
        return;
      typed = (typed + e.key.toLowerCase()).slice(-4);
      if (typed === "ping")
        unlock(onUnlock);
    });
    let clicks = 0, last = 0;
    document.addEventListener("pointerdown", (e) => {
      if (state.gameUnlocked || !e.target.closest(".g-small"))
        return;
      const now = performance.now();
      clicks = now - last < 900 ? clicks + 1 : 1;
      last = now;
      if (clicks >= 3)
        unlock(onUnlock);
    }, true);
  }
  function unlock(onUnlock) {
    state.gameUnlocked = true;
    savePrefs();
    document.getElementById("app").classList.add("game-unlocked", "game-reveal");
    setTimeout(() => document.getElementById("app").classList.remove("game-reveal"), 2400);
    stamp();
    emit("gameUnlocked", true);
    onUnlock?.();
  }

  // plan/js/music.js
  var BPM = 88;
  var BEAT = 60 / BPM;
  var S16 = BEAT / 4;
  var VOLUME = 0.5;
  var CHORDS = [
    { bass: 45, pad: [57, 60, 64, 67, 71] },
    { bass: 41, pad: [53, 57, 60, 64, 67] },
    { bass: 48, pad: [55, 59, 60, 64, 67] },
    { bass: 40, pad: [55, 59, 62, 64, 67] }
  ];
  var hz = (m) => 440 * 2 ** ((m - 69) / 12);
  var ctx2 = null;
  var master;
  var padFilter;
  var delay;
  var noiseBuf2;
  var wear;
  var timer2 = null;
  var step = 0;
  var nextTime = 0;
  var playing = false;
  var archive = false;
  var crackleTimer = null;
  function build() {
    ctx2 = new (window.AudioContext || window.webkitAudioContext);
    const comp = ctx2.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    master = ctx2.createGain();
    master.gain.value = 0;
    wear = ctx2.createBiquadFilter();
    wear.type = "lowpass";
    wear.frequency.value = archive ? 1500 : 20000;
    wear.Q.value = 0.8;
    master.connect(wear).connect(comp).connect(ctx2.destination);
    padFilter = ctx2.createBiquadFilter();
    padFilter.type = "lowpass";
    padFilter.frequency.value = 800;
    padFilter.Q.value = 0.6;
    const lfo = ctx2.createOscillator(), lfoGain = ctx2.createGain();
    lfo.frequency.value = 0.06;
    lfoGain.gain.value = 350;
    lfo.connect(lfoGain).connect(padFilter.frequency);
    lfo.start();
    padFilter.connect(master);
    delay = ctx2.createDelay(1);
    delay.delayTime.value = S16 * 3;
    const fb = ctx2.createGain();
    fb.gain.value = 0.38;
    const tone = ctx2.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 2400;
    delay.connect(tone).connect(fb).connect(delay);
    tone.connect(master);
    noiseBuf2 = ctx2.createBuffer(1, ctx2.sampleRate * 0.5, ctx2.sampleRate);
    const d = noiseBuf2.getChannelData(0);
    for (let i = 0;i < d.length; i++)
      d[i] = Math.random() * 2 - 1;
  }
  function env(g, t, a, peak, dur, rel) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, t + Math.max(a, dur));
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a, dur) + rel);
  }
  function pad(notes, t, dur) {
    for (const m of notes)
      for (const det of [-7, 7]) {
        const o = ctx2.createOscillator(), g = ctx2.createGain();
        o.type = "sawtooth";
        o.frequency.value = hz(m);
        o.detune.value = det;
        env(g, t, 1.6, 0.022, dur, 2.4);
        o.connect(g).connect(padFilter);
        o.start(t);
        o.stop(t + dur + 2.6);
      }
  }
  function bass(m, t) {
    const o = ctx2.createOscillator(), g = ctx2.createGain(), f = ctx2.createBiquadFilter();
    o.type = "triangle";
    o.frequency.value = hz(m);
    f.type = "lowpass";
    f.frequency.value = 420;
    env(g, t, 0.01, 0.2, 0.35, 0.3);
    o.connect(f).connect(g).connect(master);
    o.start(t);
    o.stop(t + 0.8);
  }
  function pluck(m, t, vel) {
    const o = ctx2.createOscillator(), g = ctx2.createGain();
    o.type = "triangle";
    o.frequency.value = hz(m);
    env(g, t, 0.004, 0.06 * vel, 0.02, 0.35);
    o.connect(g);
    g.connect(master);
    g.connect(delay);
    o.start(t);
    o.stop(t + 0.5);
  }
  function kick(t) {
    const o = ctx2.createOscillator(), g = ctx2.createGain();
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    env(g, t, 0.003, 0.32, 0.02, 0.22);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + 0.3);
  }
  function hat(t, vel, open = false) {
    const s = ctx2.createBufferSource(), f = ctx2.createBiquadFilter(), g = ctx2.createGain();
    s.buffer = noiseBuf2;
    f.type = "highpass";
    f.frequency.value = 7500;
    env(g, t, 0.002, 0.045 * vel, 0.005, open ? 0.12 : 0.03);
    s.connect(f).connect(g).connect(master);
    s.start(t, Math.random() * 0.3, 0.2);
  }
  function snare(t) {
    const s = ctx2.createBufferSource(), f = ctx2.createBiquadFilter(), g = ctx2.createGain();
    s.buffer = noiseBuf2;
    f.type = "bandpass";
    f.frequency.value = 1900;
    f.Q.value = 0.9;
    env(g, t, 0.002, 0.08, 0.01, 0.14);
    s.connect(f).connect(g).connect(master);
    g.connect(delay);
    s.start(t, Math.random() * 0.3, 0.3);
  }
  function schedule(i, t) {
    const bar16 = i % 16, chord = CHORDS[Math.floor(i / 32) % CHORDS.length];
    if (bar16 % 4 === 0) {
      const d = Math.max(0, (t - ctx2.currentTime) * 1000);
      setTimeout(() => {
        if (playing)
          emit("beat", bar16 === 0);
      }, d);
    }
    const section = Math.floor(i / 128) % 4;
    if (i % 32 === 0)
      pad(chord.pad, t, BEAT * 8);
    if (bar16 === 0 || bar16 === 6 || bar16 === 10 && Math.random() < 0.5)
      bass(chord.bass, t);
    if (bar16 % 2 === 0 && Math.random() < 0.58) {
      const pool = chord.pad.map((m) => m + 12);
      pluck(pool[Math.floor(Math.random() * pool.length)], t, 0.6 + Math.random() * 0.4);
    }
    if (section > 0) {
      if (bar16 === 0 || bar16 === 8)
        kick(t);
      if (bar16 % 4 === 2)
        hat(t, 1, bar16 === 14);
      else if (bar16 % 2 === 1 && Math.random() < 0.3)
        hat(t, 0.5);
    }
    if (section >= 2 && (bar16 === 4 || bar16 === 12))
      snare(t);
  }
  function tick() {
    while (nextTime < ctx2.currentTime + 0.15) {
      schedule(step, nextTime);
      nextTime += S16;
      step++;
    }
  }
  async function startMusic() {
    try {
      if (!ctx2)
        build();
      await ctx2.resume();
    } catch {
      return false;
    }
    if (playing)
      return true;
    playing = true;
    nextTime = ctx2.currentTime + 0.1;
    clearInterval(timer2);
    timer2 = setInterval(tick, 25);
    master.gain.cancelScheduledValues(ctx2.currentTime);
    master.gain.setTargetAtTime(VOLUME, ctx2.currentTime, 0.8);
    return true;
  }
  function stopMusic() {
    if (!ctx2 || !playing)
      return;
    playing = false;
    master.gain.cancelScheduledValues(ctx2.currentTime);
    master.gain.setTargetAtTime(0, ctx2.currentTime, 0.35);
    setTimeout(() => {
      if (!playing) {
        clearInterval(timer2);
        ctx2.suspend();
      }
    }, 1600);
  }
  var isPlaying = () => playing;
  var BEAT_SECONDS = BEAT;
  function setArchive(on) {
    archive = on;
    if (!ctx2)
      return;
    wear.frequency.setTargetAtTime(on ? 1500 : 20000, ctx2.currentTime, 0.3);
    clearInterval(crackleTimer);
    if (on)
      crackleTimer = setInterval(() => {
        if (!playing || Math.random() > 0.35)
          return;
        const s = ctx2.createBufferSource(), g = ctx2.createGain(), t = ctx2.currentTime;
        s.buffer = noiseBuf2;
        g.gain.setValueAtTime(0.05 * Math.random(), t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.012);
        s.connect(g).connect(master);
        s.start(t, Math.random() * 0.4, 0.02);
      }, 70);
  }
  async function setMusic(onOff) {
    state.music = onOff;
    savePrefs();
    if (onOff)
      await startMusic();
    else
      stopMusic();
    emit("music", onOff);
  }
  function resumeOnGesture() {
    if (!state.music)
      return;
    const go = () => {
      window.removeEventListener("pointerdown", go, true);
      window.removeEventListener("keydown", go, true);
      if (state.music)
        startMusic().then(() => emit("music", true));
    };
    window.addEventListener("pointerdown", go, true);
    window.addEventListener("keydown", go, true);
  }
  document.addEventListener("visibilitychange", () => {
    if (!ctx2 || !playing)
      return;
    if (document.hidden)
      ctx2.suspend();
    else
      ctx2.resume();
  });

  // plan/js/eggs.js
  function initEggs(toast) {
    let typed = "";
    window.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1)
        return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || state.recruiter)
        return;
      typed = (typed + e.key.toLowerCase()).slice(-8);
      if (typed.endsWith("1987")) {
        typed = "";
        toggleArchive(toast);
      } else if (typed.endsWith("sudo")) {
        typed = "";
        sudoChaos(toast);
      }
    });
  }
  function toggleArchive(toast) {
    state.archive = !state.archive;
    $("#app").classList.toggle("archive", state.archive);
    setArchive(state.archive);
    stamp();
    toast(state.archive ? t("archiveOn") : t("archiveOff"));
    if (state.archive)
      emit("achieve", "egg");
  }
  var chaosRunning = false;
  function sudoChaos(toast) {
    if (chaosRunning)
      return;
    chaosRunning = true;
    emit("achieve", "egg");
    const app = $("#app");
    const stamp2 = document.createElement("div");
    stamp2.className = "nicetry";
    stamp2.setAttribute("role", "status");
    stamp2.innerHTML = `<span>${t("niceTry")}</span><small>${t("niceTrySub")}</small>`;
    if (reducedMotion()) {
      document.body.appendChild(stamp2);
      stamp();
      setTimeout(() => {
        stamp2.remove();
        chaosRunning = false;
      }, 2200);
      return;
    }
    toast(t("sudoRunning"));
    fitAll();
    app.classList.add("quake");
    setTimeout(() => {
      setGravity(true);
      shakeAll(30);
    }, 700);
    setTimeout(() => app.classList.remove("quake"), 1300);
    setTimeout(() => {
      document.body.appendChild(stamp2);
      stamp();
    }, 2600);
    setTimeout(() => {
      setTidy(false);
    }, 4000);
    setTimeout(() => {
      stamp2.remove();
      chaosRunning = false;
    }, 4600);
  }

  // plan/js/ghost.js
  var IDLE_MS = 20000;
  var MAX_SHOWS = 2;
  var idleTimer = null;
  var shows = 0;
  var anim2 = null;
  var hand = null;
  var bubble = null;
  var toastFn = null;
  var HAND = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M24 34V12a4 4 0 018 0v16m0-6a4 4 0 018 0v8m0-4a4 4 0 018 0v8m0-2a4 4 0 018 0v12c0 10-7 16-16 16h-6c-6 0-10-3-13-8l-8-12a4 4 0 016-5l7 7"
        fill="#1E4D8C" stroke="#FFD447" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="70 4 18 3"/>
  <path d="M28 40h8M33 44h8" stroke="#FFD447" stroke-width="1.4" opacity=".6"/></svg>`;
  function initGhost(toast) {
    toastFn = toast;
    for (const ev of ["pointerdown", "pointermove", "keydown", "wheel"])
      window.addEventListener(ev, onActivity, { passive: true });
    arm();
  }
  function onActivity() {
    if (hand)
      stopDemo();
    arm();
  }
  function arm() {
    clearTimeout(idleTimer);
    if (shows >= MAX_SHOWS)
      return;
    idleTimer = setTimeout(demo, IDLE_MS);
  }
  function visibleTarget() {
    for (const o of objects.values()) {
      if (!o.project || !o.el.offsetParent)
        continue;
      const r = o.el.getBoundingClientRect(), b = o.el.querySelector(".open-detail").getBoundingClientRect();
      const inside = (x, y) => x > 20 && y > 60 && x < innerWidth - 20 && y < innerHeight - 70;
      if (r.width > 120 && inside(r.left + r.width / 2, r.top + 30) && inside(b.left + b.width / 2, b.top + b.height / 2))
        return o;
    }
    return null;
  }
  function demo() {
    if (state.recruiter || document.querySelector("dialog[open]") || document.hidden) {
      arm();
      return;
    }
    const o = visibleTarget();
    if (!o) {
      arm();
      return;
    }
    shows++;
    if (reducedMotion()) {
      toastFn?.(t("ghostTip"));
      return;
    }
    const r = o.el.getBoundingClientRect();
    const btn = o.el.querySelector(".open-detail").getBoundingClientRect();
    const grab = { x: r.left + r.width / 2, y: r.top + 30 };
    const drop = { x: grab.x + 110, y: grab.y - 30 };
    const tap = { x: btn.left + btn.width / 2, y: btn.top + btn.height / 2 };
    hand = document.createElement("div");
    hand.className = "ghost-hand";
    hand.innerHTML = HAND;
    bubble = document.createElement("p");
    bubble.className = "ghost-bubble hand";
    bubble.textContent = t("ghostTip");
    bubble.style.left = Math.min(innerWidth - 300, grab.x + 40) + "px";
    bubble.style.top = Math.max(70, grab.y - 120) + "px";
    document.body.append(hand, bubble);
    const at = (p, s = 1) => `translate(${p.x - 18}px, ${p.y - 8}px) scale(${s})`;
    anim2 = hand.animate([
      { transform: at({ x: innerWidth * 0.7, y: innerHeight + 60 }), opacity: 0 },
      { transform: at(grab), opacity: 1, offset: 0.25 },
      { transform: at(grab, 0.85), offset: 0.32 },
      { transform: at(drop, 0.85), offset: 0.5 },
      { transform: at(drop), offset: 0.56 },
      { transform: at(tap), offset: 0.75 },
      { transform: at(tap, 0.8), offset: 0.8 },
      { transform: at(tap), opacity: 1, offset: 0.86 },
      { transform: at(tap), opacity: 0 }
    ], { duration: 5200, easing: "ease-in-out" });
    o.el.classList.add("ghost-target");
    anim2.onfinish = () => {
      stopDemo();
      arm();
    };
  }
  function stopDemo() {
    anim2?.cancel();
    anim2 = null;
    hand?.remove();
    bubble?.remove();
    hand = bubble = null;
    document.querySelectorAll(".ghost-target").forEach((el) => el.classList.remove("ghost-target"));
  }

  // plan/js/achievements.js
  var KEY = "jalet-visa";
  var done = new Set(store.get(KEY, []));
  var toastFn2 = null;
  var onApproved = null;
  function items() {
    const projects = state.data.projects;
    const seen = projects.filter((p) => done.has("proj:" + p.id)).length;
    return [
      { key: "projects", ok: seen === projects.length, label: `${t("visaProjects")} (${seen}/${projects.length})` },
      { key: "throw", ok: done.has("throw"), label: t("visaThrow") },
      { key: "measure", ok: done.has("measure"), label: t("visaMeasure") },
      { key: "pencil", ok: done.has("pencil"), label: t("visaPencil") },
      { key: "tracing", ok: done.has("tracing"), label: t("visaTracing") },
      { key: "music", ok: done.has("music"), label: t("visaMusic") },
      { key: "game", ok: done.has("game"), label: state.gameUnlocked || done.has("game") ? t("visaGame") : t("visaGameHidden") },
      { key: "egg", ok: done.has("egg"), label: done.has("egg") ? t("visaEgg") : clueLevel ? t("visaEggClue") : t("visaEggHidden") }
    ];
  }
  var progress = () => {
    const it = items();
    return { n: it.filter((i) => i.ok).length, total: it.length };
  };
  var clueLevel = 0;
  var clueTimer = null;
  var onlyEggLeft = () => items().every((i) => i.ok || i.key === "egg") && !done.has("egg");
  function updateClue() {
    if (!onlyEggLeft()) {
      clueLevel = 0;
      clearTimeout(clueTimer);
      return;
    }
    if (clueLevel === 0) {
      clueLevel = 1;
      setTimeout(() => toastFn2?.(t("clue1Toast")), 900);
      clueTimer = setTimeout(() => {
        if (onlyEggLeft()) {
          clueLevel = 2;
          renderVisa();
        }
      }, 60000);
    }
  }
  var isApproved = () => done.has("approved");
  function initAchievements(toast, approvedCb) {
    toastFn2 = toast;
    onApproved = approvedCb;
    setTimeout(() => {
      updateClue();
      renderVisa();
    }, 4000);
    on("achieve", mark);
    on("music", (v) => v && mark("music"));
    on("tracing", (v) => v && mark("tracing"));
    document.addEventListener("click", (e) => {
      if (e.target.closest('[data-act="visa"]'))
        toggleCarnet();
      else if (e.target.closest(".carnet [data-close]"))
        toggleCarnet(false);
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !$("#carnet").hidden)
        toggleCarnet(false);
    });
  }
  function mark(key) {
    if (done.has(key))
      return;
    const before = progress().n;
    done.add(key);
    store.set(KEY, [...done]);
    const p = progress();
    if (p.n > before) {
      toastFn2?.(`${t("visaStep")} ${p.n}/${p.total}`);
      emit("visa", p);
    }
    updateClue();
    renderVisa();
    if (p.n === p.total && !done.has("approved")) {
      done.add("approved");
      store.set(KEY, [...done]);
      setTimeout(approve, 600);
    }
  }
  function renderVisa() {
    const p = progress();
    const cell = $("#cartouche .ct-visa");
    if (cell)
      cell.innerHTML = `<span class="mute">${esc(t("visa"))}</span>
    <button type="button" class="visa-btn" data-act="visa" aria-expanded="${!$("#carnet").hidden}" aria-controls="carnet">
      <span class="visa-boxes" aria-hidden="true">${Array.from({ length: p.total }, (_, i) => `<i class="${i < p.n ? "on" : ""}"></i>`).join("")}</span>
      <span>${p.n}/${p.total}</span></button>
    ${clueLevel ? `<span class="ct-clue${clueLevel === 2 ? " strong" : ""}">${esc(t(clueLevel === 2 ? "clue2" : "clue1"))}</span>` : ""}`;
    $("#cartouche")?.classList.toggle("approved", isApproved());
    const st = $("#cartouche .approved-stamp");
    if (st)
      st.textContent = t("approved");
    if (!$("#carnet").hidden)
      renderCarnet();
  }
  function renderCarnet() {
    const p = progress();
    $("#carnet").innerHTML = `
    <div class="help-head"><h2 class="cond">${esc(t("carnetTitle"))}</h2><button type="button" class="sb-btn" data-close aria-label="${esc(t("close"))}">${icon("close", 18)}</button></div>
    <p>${esc(t("carnetIntro"))}</p>
    <ul class="carnet-list">${items().map((i) => `<li class="${i.ok ? "ok" : ""}"><span class="box" aria-hidden="true"></span><span>${esc(i.label)}</span><span class="sr-only">${i.ok ? t("visaDone") : t("visaTodo")}</span></li>`).join("")}</ul>
    <p class="mono small yellow">${p.n}/${p.total}${isApproved() ? " · " + esc(t("approved")) : ""}</p>`;
  }
  function toggleCarnet(force) {
    const c = $("#carnet");
    const open = force ?? c.hidden;
    c.hidden = !open;
    if (open) {
      renderCarnet();
      c.querySelector("button")?.focus();
    }
    $("#cartouche .visa-btn")?.setAttribute("aria-expanded", String(open));
  }
  function approve() {
    stamp();
    renderVisa();
    const big = document.createElement("div");
    big.className = "nicetry approved-big";
    big.setAttribute("role", "status");
    big.innerHTML = `<span>${esc(t("approved"))}</span><small>${esc(t("approvedSub"))}</small>`;
    document.body.appendChild(big);
    setTimeout(() => big.remove(), 3200);
    onApproved?.();
  }

  // plan/js/palette.js
  var items2 = [];
  var filtered = [];
  var active = 0;
  var actions = null;
  function initPalette(acts) {
    actions = acts;
    const dlg = $("#palette");
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg)
        dlg.close();
    });
    dlg.addEventListener("close", () => {
      if (dlg._return)
        dlg._return.focus({ preventScroll: true });
    });
  }
  function build2() {
    const { projects, profile } = state.data;
    const zone = (key, label) => ({ group: "groupZones", label: t(label), kw: key + (key === "game" ? " jeu game puzzle reseau" : ""), run: () => goZone(key) });
    items2 = [
      ...projects.map((p) => ({ group: "groupProjects", label: p.name, sub: L(p.pitch), kw: p.stack.join(" ") + " " + L(p.kind), run: () => goObject(p.id) })),
      zone("identity", "zoneId"),
      zone("projects", "zoneProjects"),
      zone("timeline", "zoneTimeline"),
      zone("bom", "zoneBom"),
      zone("contact", "zoneContact"),
      ...state.gameUnlocked ? [zone("game", "zoneGame")] : [],
      ...skillsTable().filter((s) => s.used.length).map((s) => ({ group: "groupSkills", label: `${t("filterBy")} ${s.name}`, sub: s.used.map((p) => p.name).join(", "), kw: s.name, run: () => {
        goZone("bom", false);
        selectSkill(s.name);
      } })),
      { group: "groupActions", label: t("recruiter"), kw: "recruteur recruiter cv simple", run: () => {
        location.hash = "recruteur";
      } },
      { group: "groupActions", label: t("cv"), kw: "pdf resume", run: () => window.open(profile.links.cv, "_blank", "noopener") },
      { group: "groupActions", label: t("langSwitchLabel"), kw: "langue language english français", run: () => actions.setLang(state.lang === "fr" ? "en" : "fr") },
      { group: "groupActions", label: state.tidy ? t("untidy") : t("tidy"), kw: "ranger tidy", run: () => actions.tidy() },
      { group: "groupActions", label: t("fit"), kw: "zoom fit tout", run: () => actions.fit() },
      { group: "groupActions", label: t("tracing"), kw: "calque tracing notes", run: () => actions.tracing() },
      { group: "groupActions", label: t("measure"), kw: "mesure measure regle", run: () => actions.tool("measure") },
      { group: "groupActions", label: t("pencil"), kw: "crayon pencil dessin", run: () => actions.tool("pencil") },
      { group: "groupActions", label: t("sound"), kw: "son sound audio", run: () => actions.sound() },
      { group: "groupActions", label: t("print"), kw: "imprimer print pdf", run: () => actions.print() }
    ];
  }
  function goZone(key, focus = true) {
    const z = areaRect(key);
    flyTo(z, { pad: 50, maxScale: 1 }).then(() => {
      if (!focus)
        return;
      const host = { identity: ".title-block", projects: ".obj.layer-projects", timeline: "#z-timeline", bom: "#z-bom", contact: "#z-contact", game: "#z-game .g-grid" }[key];
      const f = $(host)?.querySelector('button, a, input, [tabindex="0"]');
      f?.focus({ preventScroll: true });
    });
    whoosh();
  }
  function goObject(id) {
    const o = objects.get(id);
    flyTo(liveRect(o), { pad: 120, maxScale: 1.15 }).then(() => {
      o.el.classList.remove("pulse");
      o.el.offsetWidth;
      o.el.classList.add("pulse");
      o.el.querySelector(".open-detail")?.focus({ preventScroll: true });
    });
    whoosh();
  }
  function openPalette() {
    const dlg = $("#palette");
    if (dlg.open)
      return;
    build2();
    dlg._return = document.activeElement;
    dlg.innerHTML = `
    <div class="pal-box">
      <div class="pal-input">${icon("search")}
        <input type="text" role="combobox" aria-expanded="true" aria-controls="pal-list" aria-autocomplete="list" autocomplete="off"
               placeholder="${esc(t("palettePlaceholder"))}" aria-label="${esc(t("search"))}">
        <kbd>Esc</kbd></div>
      <ul id="pal-list" role="listbox" aria-label="${esc(t("search"))}"></ul>
    </div>`;
    dlg.showModal();
    const input = dlg.querySelector("input");
    input.addEventListener("input", () => {
      active = 0;
      render(input.value);
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        active = Math.min(active + 1, filtered.length - 1);
        render(input.value, true);
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        active = Math.max(active - 1, 0);
        render(input.value, true);
      }
      if (e.key === "Enter") {
        e.preventDefault();
        run(filtered[active]);
      }
    });
    dlg.querySelector("#pal-list").addEventListener("click", (e) => {
      const li = e.target.closest('[role="option"]');
      if (li)
        run(filtered[Number(li.dataset.i)]);
    });
    active = 0;
    render("");
    input.focus();
  }
  function run(item) {
    if (!item)
      return;
    const dlg = $("#palette");
    dlg._return = null;
    dlg.close();
    item.run();
  }
  function render(q, keepScroll) {
    const tokens = norm(q).split(/\s+/).filter(Boolean);
    if (tokens[0] === "sudo") {
      filtered = [{ group: "groupActions", label: q.trim(), sub: t("sudoSub"), run: () => actions.sudo() }];
    } else
      filtered = items2.filter((it) => {
        const hay = norm(`${it.label} ${it.sub || ""} ${it.kw || ""} ${t(it.group)}`);
        return tokens.every((tk) => hay.includes(tk));
      });
    const ul = $("#pal-list"), input = $("#palette input");
    if (!filtered.length) {
      ul.innerHTML = `<li class="pal-empty" role="presentation">${esc(t("paletteEmpty"))}</li>`;
      input.removeAttribute("aria-activedescendant");
      return;
    }
    let html = "", last = null;
    filtered.forEach((it, i) => {
      if (it.group !== last) {
        html += `<li class="pal-group" role="presentation">${esc(t(it.group))}</li>`;
        last = it.group;
      }
      html += `<li role="option" id="pal-${i}" data-i="${i}" aria-selected="${i === active}"><span>${esc(it.label)}</span>${it.sub ? `<small>${esc(it.sub)}</small>` : ""}</li>`;
    });
    ul.innerHTML = html;
    input.setAttribute("aria-activedescendant", "pal-" + active);
    const cur = ul.querySelector(`#pal-${active}`);
    if (cur && keepScroll)
      cur.scrollIntoView({ block: "nearest" });
  }

  // plan/js/detail.js
  var opener = null;
  var currentId = null;
  var verIndex = 0;
  var openId = () => currentId;
  function initDetail() {
    const dlg = $("#detail");
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg || e.target.classList.contains("d-scrim"))
        dlg.close();
    });
    dlg.addEventListener("close", () => {
      currentId = null;
      if (location.hash.startsWith("#projet-"))
        history.replaceState(null, "", location.pathname + location.search);
      opener?.focus({ preventScroll: true });
    });
  }
  function openDetail(id, from) {
    const p = state.data.projects.find((x) => x.id === id);
    if (!p)
      return;
    const dlg = $("#detail");
    if (currentId === id && dlg.open)
      return;
    opener = from || document.activeElement;
    currentId = id;
    verIndex = Math.max(0, (p.versions?.length || 1) - 1);
    dlg.innerHTML = html(p);
    if (!dlg.open)
      dlg.showModal();
    emit("achieve", "proj:" + id);
    if (location.hash !== "#projet-" + id)
      history.replaceState(null, "", "#projet-" + id);
    const o = objects.get(id);
    const r = o?.el.getBoundingClientRect();
    const onScreen = r && r.width && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight;
    const ox = onScreen ? r.left + r.width / 2 : innerWidth / 2;
    const oy = onScreen ? r.top + Math.min(r.height / 2, 200) : innerHeight / 2;
    const panel = dlg.querySelector(".d-panel"), mark = dlg.querySelector(".d-mark");
    const pr = panel.getBoundingClientRect();
    const lx = ox - pr.left, ly = oy - pr.top;
    const far = Math.max(...[[0, 0], [pr.width, 0], [0, pr.height], [pr.width, pr.height]].map(([x, y]) => Math.hypot(x - lx, y - ly)));
    panel.style.setProperty("--ox", lx + "px");
    panel.style.setProperty("--oy", ly + "px");
    panel.style.setProperty("--or", Math.ceil(far) + "px");
    mark.style.left = ox - 90 + "px";
    mark.style.top = oy - 90 + "px";
    panel.classList.add("iris");
    mark.classList.add("pop");
    dlg.querySelector(".d-close").focus({ preventScroll: true });
    whoosh();
    bind2(dlg, p);
  }
  function html(p) {
    const n = String(state.data.projects.indexOf(p) + 1).padStart(2, "0");
    const row = (k, v) => `<div><dt>${esc(t(k))}</dt><dd>${v}</dd></div>`;
    const links = [
      p.links?.repo ? `<a href="${esc(p.links.repo)}" target="_blank" rel="noopener">${esc(t("repo"))} ↗</a>` : "",
      p.links?.demo ? `<a href="${esc(p.links.demo)}" target="_blank" rel="noopener">${esc(t("demo"))} ↗</a>` : ""
    ].join("");
    return `
  <div class="d-scrim"></div>
  <div class="d-mark" aria-hidden="true"><span>A</span></div>
  <article class="d-panel" aria-labelledby="d-title">
    <header class="d-bar">
      <span>${esc(t("detail"))} A — ${esc(t("detailScale"))} — ${esc(t("fig"))} ${n}</span>
      <button type="button" class="d-close" aria-label="${esc(t("close"))}">${icon("close", 18)}<span>${esc(t("close"))}</span></button>
    </header>
    <div class="d-body">
      <div class="d-top">
        <div>
          <p class="mono yellow small">${esc(L(p.kind).toUpperCase())} · ${esc(p.date.replace("-", "/"))}</p>
          <h2 id="d-title" class="cond d-name">${esc(p.name)}</h2>
          <p class="d-pitch">${esc(L(p.pitch))}</p>
          <div class="d-links">${links}</div>
        </div>
        <dl class="d-facts">
          ${row("problem", esc(L(p.problem)))}
          ${row("role", esc(L(p.role)))}
          ${row("stack", esc(p.stack.join(", ")))}
          ${row("result", esc(L(p.result)))}
        </dl>
      </div>

      ${p.architecture ? `<section class="d-sec"><h3 class="d-h">① ${esc(t("schema"))}</h3><div class="arch">${archSVG(p.architecture)}</div></section>` : ""}

      <section class="d-sec"><h3 class="d-h">② ${esc(t("exploded"))}</h3>
        <ol class="d-layers">${p.layers.map((ly, i) => `<li style="--i:${i}"><span class="cond">${esc(L(ly.name))}</span><span class="mono">${esc(ly.tech)}</span></li>`).join("")}</ol>
      </section>

      ${p.versions?.length ? `<section class="d-sec"><h3 class="d-h">③ ${esc(t("versions"))}</h3><div class="versions">${versionsHTML(p)}</div></section>` : ""}

      ${p.beforeAfter ? `<section class="d-sec"><h3 class="d-h">④ ${esc(t("beforeAfter"))}</h3>${baHTML(p)}</section>` : ""}
    </div>
  </article>`;
  }
  function archSVG(a) {
    const pos = Object.fromEntries(a.nodes.map((nd) => [nd.id, nd]));
    const motion = !reducedMotion();
    const edges = a.edges.map(([s, d], i) => {
      const A = pos[s], B = pos[d];
      if (!A || !B)
        return "";
      const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1;
      const k1 = Math.min(55 / Math.abs(dx || 0.000001), 22 / Math.abs(dy || 0.000001));
      const x1 = A.x + dx * Math.min(k1, 0.5), y1 = A.y + dy * Math.min(k1, 0.5);
      const x2 = B.x - dx * Math.min(k1, 0.5), y2 = B.y - dy * Math.min(k1, 0.5);
      const path = `M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`;
      const packet = motion ? `<circle r="4" class="packet" visibility="hidden"><set attributeName="visibility" to="visible" begin="${(1.2 + i * 0.35).toFixed(2)}s"/><animateMotion dur="${(len / 140).toFixed(2)}s" begin="${(1.2 + i * 0.35).toFixed(2)}s" repeatCount="indefinite" path="${path}"/></circle>` : "";
      return `<path d="${path}" class="edge" pathLength="1" style="animation-delay:${(0.5 + i * 0.18).toFixed(2)}s" marker-end="url(#arrow)"/>${packet}`;
    }).join("");
    const nodes = a.nodes.map((nd, i) => `<g class="node" style="animation-delay:${(0.15 + i * 0.12).toFixed(2)}s">
      <rect x="${nd.x - 55}" y="${nd.y - 22}" width="110" height="44" pathLength="1" style="animation-delay:${(0.15 + i * 0.12).toFixed(2)}s"/>
      <text x="${nd.x}" y="${nd.y + 5}" text-anchor="middle">${esc(nd.label)}</text></g>`).join("");
    return `<svg viewBox="0 0 600 260" role="img" aria-label="${esc(t("schema"))} : ${esc(a.nodes.map((n) => n.label).join(", "))}">
    <defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="arrowhead"/></marker></defs>
    ${edges}${nodes}</svg>`;
  }
  function placeholder(label, cls = "") {
    return `<div class="ph ${cls}">${label ? `<span>${esc(label)}</span>` : ""}</div>`;
  }
  function versionsHTML(p) {
    const vs = p.versions;
    return `<div class="v-stack" style="--n:${vs.length}">
      ${vs.map((v, i) => `<figure class="v-sheet" data-v="${i}">
        ${v.image ? `<img src="${esc(v.image)}" alt="${esc(p.name)} ${esc(v.v)}">` : placeholder(`${p.name} ${v.v} — ${t("noImage")}`)}
        <figcaption><b class="cond">${esc(v.v)}</b> <span class="mono small">${esc(v.date.replace("-", "/"))}</span> ${esc(L(v.note))}</figcaption>
      </figure>`).join("")}
    </div>
    <div class="v-nav">
      <button type="button" class="btn-line" data-vnav="-1">${icon("arrowL", 16)} ${esc(t("prev"))}</button>
      <span class="v-count mono" aria-live="polite"></span>
      <button type="button" class="btn-line" data-vnav="1">${esc(t("next"))} ${icon("arrowR", 16)}</button>
    </div>`;
  }
  function baHTML(p) {
    const b = p.beforeAfter;
    const img = (src, label, cls) => src ? `<img src="${esc(src)}" alt="${esc(label)}">` : placeholder("", cls);
    return `<figure class="ba" style="--pos:50%">
      <div class="ba-layer ba-before">${img(b.before, t("before"), "ph-before")}</div>
      <div class="ba-layer ba-after">${img(b.after, t("after"), "ph-after")}</div>
      <i class="ba-handle" aria-hidden="true"></i>
      <span class="ba-tag l mono small">${esc(t("before"))}</span><span class="ba-tag r mono small">${esc(t("after"))}</span>
      <figcaption class="small mute">${esc(L(b.label))}</figcaption>
    </figure>
    <label class="ba-range"><span class="sr-only">${esc(t("beforeAfter"))}</span><input type="range" min="0" max="100" value="50"></label>`;
  }
  function bind2(dlg, p) {
    dlg.querySelector(".d-close").addEventListener("click", () => dlg.close());
    const sheets = [...dlg.querySelectorAll(".v-sheet")];
    const showV = () => {
      sheets.forEach((s, i) => {
        const d = (verIndex - i + sheets.length) % sheets.length;
        s.style.setProperty("--d", d);
        s.setAttribute("aria-hidden", String(d !== 0));
      });
      const c = dlg.querySelector(".v-count");
      if (c)
        c.textContent = `${p.versions[verIndex].v} · ${verIndex + 1}/${sheets.length}`;
    };
    if (sheets.length) {
      showV();
      dlg.querySelectorAll("[data-vnav]").forEach((b) => b.addEventListener("click", () => {
        verIndex = (verIndex + Number(b.dataset.vnav) + sheets.length) % sheets.length;
        showV();
        click(1.4);
      }));
    }
    const range = dlg.querySelector(".ba-range input");
    if (range) {
      const fig = dlg.querySelector(".ba");
      range.addEventListener("input", () => fig.style.setProperty("--pos", range.value + "%"));
      let on = false;
      const set = (e) => {
        const r = fig.getBoundingClientRect();
        const v = Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * 100);
        range.value = v;
        fig.style.setProperty("--pos", v + "%");
      };
      fig.addEventListener("pointerdown", (e) => {
        on = true;
        fig.setPointerCapture(e.pointerId);
        set(e);
      });
      fig.addEventListener("pointermove", (e) => {
        if (on)
          set(e);
      });
      fig.addEventListener("pointerup", () => {
        on = false;
      });
    }
  }

  // plan/js/recruiter.js
  function renderRecruiter() {
    const { profile: p, projects } = state.data;
    const groups = new Map;
    for (const s of skillsTable()) {
      const k = L(s.cat);
      if (!groups.has(k))
        groups.set(k, []);
      groups.get(k).push(s.name);
    }
    $("#recruteur").innerHTML = `
    <div class="rv">
      <nav class="rv-bar" aria-label="${esc(t("recruiter"))}">
        <button type="button" class="rv-btn" data-rv="back">${icon("arrowL", 18)} ${esc(t("openPlan"))}</button>
        <span class="rv-spacer"></span>
        <button type="button" class="rv-btn" data-rv="lang" lang="${state.lang === "fr" ? "en" : "fr"}" aria-label="${esc(t("langSwitchLabel"))}">${esc(t("langSwitch"))}</button>
        <button type="button" class="rv-btn" data-rv="print">${esc(t("print"))}</button>
        <a class="rv-btn rv-solid" href="${esc(p.links.cv)}" target="_blank" rel="noopener">${icon("download", 18)} ${esc(t("cv"))}</a>
      </nav>

      <header class="rv-head">
        <h1>${esc(p.name)}</h1>
        <p class="rv-role">${esc(L(p.role))} · ${esc(p.company.name)} · ENSEEIHT</p>
        <p class="rv-intro">${esc(L(p.intro))}</p>
        <p class="rv-contact"><span>${esc(p.email)}</span> · <span>${esc(p.location)}</span> · <a href="${esc(p.links.github)}" target="_blank" rel="noopener">GitHub</a> · <a href="${esc(p.links.linkedin)}" target="_blank" rel="noopener">LinkedIn</a></p>
      </header>

      <section class="rv-sec" aria-labelledby="rv-p">
        <h2 id="rv-p">${esc(t("projectsT"))}</h2>
        <p class="rv-note">${esc(L(p.sampleNotice))}</p>
        ${projects.map((x) => `
          <article class="rv-proj">
            <h3>${esc(x.name)} <span class="rv-meta">${esc(L(x.kind))} · ${esc(x.date.replace("-", "/"))}</span></h3>
            <p class="rv-pitch">${esc(L(x.pitch))}</p>
            <dl>
              <dt>${esc(t("problem"))}</dt><dd>${esc(L(x.problem))}</dd>
              <dt>${esc(t("role"))}</dt><dd>${esc(L(x.role))}</dd>
              <dt>${esc(t("stack"))}</dt><dd>${esc(x.stack.join(", "))}</dd>
              <dt>${esc(t("result"))}</dt><dd>${esc(L(x.result))}</dd>
            </dl>
            ${x.links?.repo ? `<p class="rv-links"><a href="${esc(x.links.repo)}" target="_blank" rel="noopener">${esc(t("repo"))}</a>${x.links.demo ? ` · <a href="${esc(x.links.demo)}" target="_blank" rel="noopener">${esc(t("demo"))}</a>` : ""}</p>` : ""}
          </article>`).join("")}
      </section>

      <div class="rv-cols">
        <section class="rv-sec" aria-labelledby="rv-t">
          <h2 id="rv-t">${esc(t("timelineTitle"))}</h2>
          <ol class="rv-tl">${p.timeline.map((s) => `<li><span class="rv-date">${esc(s.from.replace("-", "/"))}</span><div><b>${esc(L(s.title))}</b>${s.planned ? ` <em>(${esc(t("planned"))})</em>` : ""}<br><span>${esc(s.place)} — ${esc(L(s.desc))}</span></div></li>`).join("")}</ol>
        </section>
        <section class="rv-sec" aria-labelledby="rv-s">
          <h2 id="rv-s">${esc(t("skillsT"))}</h2>
          <dl class="rv-skills">${[...groups].map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v.join(", "))}</dd>`).join("")}</dl>
        </section>
      </div>

      <footer class="rv-sec rv-foot">
        <h2>${esc(t("contactT"))}</h2>
        <p>${esc(p.email)} · ${esc(p.location)}</p>
      </footer>
    </div>`;
  }
  function initRecruiter(actions) {
    $("#recruteur").addEventListener("click", (e) => {
      const b = e.target.closest("[data-rv]");
      if (!b)
        return;
      if (b.dataset.rv === "back")
        actions.closeRecruiter();
      if (b.dataset.rv === "lang")
        actions.setLang(state.lang === "fr" ? "en" : "fr");
      if (b.dataset.rv === "print")
        actions.print();
    });
  }
  function showRecruiter(onOff) {
    state.recruiter = onOff;
    $("#recruteur").hidden = !onOff;
    $("#app").hidden = onOff;
    document.body.classList.toggle("rv-mode", onOff);
    if (onOff) {
      window.scrollTo(0, 0);
      $("#recruteur h1").setAttribute("tabindex", "-1");
      $("#recruteur h1").focus({ preventScroll: true });
    }
  }

  // plan/js/intro.js
  function playIntro(done) {
    const app = $("#app");
    if (reducedMotion()) {
      done();
      return;
    }
    app.classList.add("intro");
    const scan = document.createElement("div");
    scan.className = "scanline";
    $("#viewport").appendChild(scan);
    const el = $(".big-name .outline");
    const target = el?.dataset.decode || "";
    const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#0123456789";
    let tick = 0;
    const iv = setInterval(() => {
      tick++;
      if (el)
        el.textContent = [...target].map((c, i) => c === " " || tick >= 8 + i * 3 ? c : A[(i * 7 + tick * 5) % A.length]).join("");
      if (tick > 8 + target.length * 3)
        clearInterval(iv);
    }, 45);
    setTimeout(done, 1300);
    setTimeout(() => {
      app.classList.remove("intro");
      scan.remove();
    }, 3600);
  }

  // plan/js/main.js
  var actions2 = {
    openPalette,
    setLang,
    tidy: () => setTidy(!state.tidy),
    fit: fitAll,
    tracing: () => {
      setTracing(!state.tracing);
      toast(state.tracing ? t("tracingHint") : t("tracing"));
    },
    tool: setTool,
    sound: () => {
      state.sound = !state.sound;
      savePrefs();
      renderToolbar();
      toast(state.sound ? t("soundOn") : t("soundOff"));
    },
    print,
    closeRecruiter,
    sudo: () => sudoChaos(toast)
  };
  function renderAll() {
    document.documentElement.lang = state.lang;
    $(".skip").textContent = t("skip");
    $("#viewport").setAttribute("aria-label", t("planLabel"));
    renderToolbar();
    renderWorld($("#world"), getLayout() || computeLayout(state.data.projects));
    renderTimeline();
    renderCartouche();
    renderVisa();
    renderBom();
    renderContact();
    renderGame();
    renderMinimap();
    renderRecruiter();
    applyLayers();
    renderStatus();
    setTracing(state.tracing);
    $("#app").classList.toggle("game-unlocked", state.gameUnlocked);
    syncTape();
    measureObjects();
  }
  function syncTape() {
    const o = $('[data-id="tape"]');
    if (!o)
      return;
    const playing = state.music && isPlaying();
    o.classList.toggle("playing", playing);
    const b = o.querySelector(".tape-btn");
    b.textContent = playing ? "■ " + t("stop") : "▶ " + t("play");
    b.setAttribute("aria-pressed", String(playing));
    b.setAttribute("aria-label", `${t("music")} : ${playing ? t("stop") : t("play")}`);
    o.querySelector(".tape-state").textContent = playing ? t("tapePlaying") : t("tapeStopped");
  }
  function setLang(lang) {
    state.lang = lang;
    savePrefs();
    const reopen = openId();
    renderAll();
    if (reopen) {
      $("#detail").close();
      openDetail(reopen);
    }
    toast(lang === "fr" ? "Français" : "English");
  }
  function print() {
    if (!state.recruiter)
      showRecruiter(true);
    try {
      window.print();
    } catch {}
    toast(t("printBlocked"));
  }
  function closeRecruiter() {
    if (location.hash)
      history.replaceState(null, "", location.pathname + location.search);
    showRecruiter(false);
    apply();
    $("#viewport").focus({ preventScroll: true });
  }
  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h === "recruteur") {
      showRecruiter(true);
      return;
    }
    if (state.recruiter) {
      showRecruiter(false);
      apply();
    }
    if (h.startsWith("projet-")) {
      openDetail(h.slice(7));
      return;
    }
    if (h === "contact")
      goContact();
  }
  function goContact() {
    const z = areaRect("contact");
    flyTo(z, { pad: 40, maxScale: 1 }).then(() => $("#z-contact input")?.focus({ preventScroll: true }));
    whoosh();
  }
  async function start() {
    loadPrefs();
    try {
      state.data = await loadData();
    } catch (err) {
      $("#app").innerHTML = `<p class="load-error">Impossible de charger les données du portfolio (${String(err.message)}). Si vous ouvrez le fichier en local, lancez un petit serveur : <code>python3 -m http.server</code>.</p>`;
      return;
    }
    state.revision = defaultRevision();
    const layout = computeLayout(state.data.projects);
    renderWorld($("#world"), layout);
    const vp = $("#viewport");
    initCamera(vp, $("#world"));
    renderAll();
    initInteract(vp);
    initToolbar(actions2);
    initPalette(actions2);
    initDetail();
    initRecruiter(actions2);
    resumeOnGesture();
    on("music", syncTape);
    initEggs(toast);
    initGhost(toast);
    initAchievements(toast, () => {
      flyTo(areaRect("cartouche"), { pad: 120, maxScale: 1 });
    });
    $("#app").style.setProperty("--beat", BEAT_SECONDS + "s");
    on("music", (v) => $("#app").classList.toggle("music-on", !!v && isPlaying()));
    on("beat", (strong) => {
      if (reducedMotion())
        return;
      const f = $("#beatflash");
      f.classList.remove("on", "strong");
      f.offsetWidth;
      f.classList.add("on");
      if (strong)
        f.classList.add("strong");
    });
    initEasterEgg(() => {
      setTool("select");
      renderToolbar();
      renderMinimap();
      toast(t("eggFound"));
      setTimeout(() => {
        measureObjects();
        flyTo(areaRect("game"), { pad: 40, maxScale: 1 }).then(() => $('#z-game .g-tile[tabindex="0"]')?.focus({ preventScroll: true }));
        whoosh();
      }, 350);
    });
    vp.addEventListener("scroll", () => {
      vp.scrollTop = 0;
      vp.scrollLeft = 0;
    });
    $("#world").addEventListener("click", (e) => {
      const mb = e.target.closest("[data-music]");
      if (mb) {
        setMusic(!(state.music && isPlaying())).then(() => toast(state.music ? t("musicOn") : t("musicOff")));
        return;
      }
      const open = e.target.closest("[data-open]");
      if (open) {
        openDetail(open.dataset.open, open);
        return;
      }
      const fly = e.target.closest('[data-fly="contact"]');
      if (fly) {
        e.preventDefault();
        goContact();
      }
    });
    vp.addEventListener("dblclick", (e) => {
      if (state.tool === "pencil") {
        e.preventDefault();
        clearInk();
      }
    });
    window.addEventListener("resize", () => {
      apply();
      renderMinimap();
    });
    window.addEventListener("hashchange", route);
    document.fonts?.ready.then(() => {
      measureObjects();
      emit("objects", null);
    });
    measureObjects();
    emit("objects", null);
    const home = homeRect(layout);
    const W = layout.world;
    if (!location.hash && window.innerWidth < 760) {
      flyTo(home, { duration: 0, pad: 10 });
      showRecruiter(true);
      return;
    }
    if (location.hash) {
      flyTo(home, { duration: 0, pad: 10, maxScale: 1 });
      route();
      return;
    }
    flyTo({ x: 0, y: 0, w: W.w, h: W.h }, { duration: 0, pad: 10 });
    playIntro(() => flyTo(home, { pad: 10, maxScale: 1, duration: 1400 }));
  }
  start();
})();
