// Vue recruteur : toute l'information du plan, en document simple, lisible en 30 secondes et imprimable.
// C'est aussi la vue par défaut sur téléphone, et celle qui sert de CV à l'impression.

import { state } from './store.js';
import { t, L } from './i18n.js';
import { $, esc } from './util.js';
import { skillsTable } from './bom.js';
import { icon } from './icons.js';

export function renderRecruiter() {
  const { profile: p, projects } = state.data;
  const groups = new Map();
  for (const s of skillsTable()) { const k = L(s.cat); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(s.name); }

  $('#recruteur').innerHTML = `
    <div class="rv">
      <nav class="rv-bar" aria-label="${esc(t('recruiter'))}">
        <button type="button" class="rv-btn" data-rv="back">${icon('arrowL', 18)} ${esc(t('openPlan'))}</button>
        <span class="rv-spacer"></span>
        <button type="button" class="rv-btn" data-rv="lang" lang="${state.lang === 'fr' ? 'en' : 'fr'}" aria-label="${esc(t('langSwitchLabel'))}">${esc(t('langSwitch'))}</button>
        <button type="button" class="rv-btn" data-rv="print">${esc(t('print'))}</button>
        <a class="rv-btn rv-solid" href="${esc(p.links.cv)}" target="_blank" rel="noopener">${icon('download', 18)} ${esc(t('cv'))}</a>
      </nav>

      <header class="rv-head">
        <h1>${esc(p.name)}</h1>
        <p class="rv-role">${esc(L(p.role))} · ${esc(p.company.name)} · ENSEEIHT</p>
        <p class="rv-intro">${esc(L(p.intro))}</p>
        <p class="rv-contact"><span>${esc(p.email)}</span> · <span>${esc(p.location)}</span> · <a href="${esc(p.links.github)}" target="_blank" rel="noopener">GitHub</a> · <a href="${esc(p.links.linkedin)}" target="_blank" rel="noopener">LinkedIn</a></p>
      </header>

      <section class="rv-sec" aria-labelledby="rv-p">
        <h2 id="rv-p">${esc(t('projectsT'))}</h2>
        <p class="rv-note">${esc(L(p.sampleNotice))}</p>
        ${projects.map((x) => `
          <article class="rv-proj">
            <h3>${esc(x.name)} <span class="rv-meta">${esc(L(x.kind))} · ${esc(x.date.replace('-', '/'))}</span></h3>
            <p class="rv-pitch">${esc(L(x.pitch))}</p>
            <dl>
              <dt>${esc(t('problem'))}</dt><dd>${esc(L(x.problem))}</dd>
              <dt>${esc(t('role'))}</dt><dd>${esc(L(x.role))}</dd>
              <dt>${esc(t('stack'))}</dt><dd>${esc(x.stack.join(', '))}</dd>
              <dt>${esc(t('result'))}</dt><dd>${esc(L(x.result))}</dd>
            </dl>
            ${x.links?.repo ? `<p class="rv-links"><a href="${esc(x.links.repo)}" target="_blank" rel="noopener">${esc(t('repo'))}</a>${x.links.demo ? ` · <a href="${esc(x.links.demo)}" target="_blank" rel="noopener">${esc(t('demo'))}</a>` : ''}</p>` : ''}
          </article>`).join('')}
      </section>

      <div class="rv-cols">
        <section class="rv-sec" aria-labelledby="rv-t">
          <h2 id="rv-t">${esc(t('timelineTitle'))}</h2>
          <ol class="rv-tl">${p.timeline.map((s) => `<li><span class="rv-date">${esc(s.from.replace('-', '/'))}</span><div><b>${esc(L(s.title))}</b>${s.planned ? ` <em>(${esc(t('planned'))})</em>` : ''}<br><span>${esc(s.place)} — ${esc(L(s.desc))}</span></div></li>`).join('')}</ol>
        </section>
        <section class="rv-sec" aria-labelledby="rv-s">
          <h2 id="rv-s">${esc(t('skillsT'))}</h2>
          <dl class="rv-skills">${[...groups].map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v.join(', '))}</dd>`).join('')}</dl>
        </section>
      </div>

      <footer class="rv-sec rv-foot">
        <h2>${esc(t('contactT'))}</h2>
        <p>${esc(p.email)} · ${esc(p.location)}</p>
      </footer>
    </div>`;
}

export function initRecruiter(actions) {
  $('#recruteur').addEventListener('click', (e) => {
    const b = e.target.closest('[data-rv]'); if (!b) return;
    if (b.dataset.rv === 'back') actions.closeRecruiter();
    if (b.dataset.rv === 'lang') actions.setLang(state.lang === 'fr' ? 'en' : 'fr');
    if (b.dataset.rv === 'print') actions.print();
  });
}

export function showRecruiter(onOff) {
  state.recruiter = onOff;
  $('#recruteur').hidden = !onOff;
  $('#app').hidden = onOff;
  document.body.classList.toggle('rv-mode', onOff);
  if (onOff) { window.scrollTo(0, 0); $('#recruteur h1').setAttribute('tabindex', '-1'); $('#recruteur h1').focus({ preventScroll: true }); }
}
