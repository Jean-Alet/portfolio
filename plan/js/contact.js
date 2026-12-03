// Zone E : contact sous forme de bon de commande.
// GitHub Pages ne fait tourner aucun code serveur : pour recevoir les messages, on renseigne dans
// profile.json l'adresse d'un service de formulaires (ex. Formspree) dans "contactEndpoint".
// Tant qu'elle est vide, le formulaire ne prétend jamais avoir envoyé : il propose de copier le message ou d'écrire.

import { state } from './store.js';
import { t } from './i18n.js';
import { $, esc } from './util.js';
import * as sound from './sound.js';

export function renderContact() {
  const p = state.data.profile;
  const today = new Date().toLocaleDateString(state.lang === 'fr' ? 'fr-FR' : 'en-GB');
  $('#z-contact').innerHTML = `
    <form class="order" novalidate>
      <div class="order-head">
        <h3 class="cond" id="contact-title">${esc(t('orderTitle'))}</h3>
        <p class="mono small mute">Nº JA-${new Date().getFullYear()}-0001 · ${esc(today)}</p>
      </div>
      <p class="hand mute">${esc(t('orderIntro'))}</p>
      <div class="order-grid">
        <label class="field"><span>${esc(t('fName'))} *</span><input name="name" autocomplete="name" required></label>
        <label class="field"><span>${esc(t('fEmail'))} *</span><input name="email" type="email" autocomplete="email" required></label>
        <label class="field full"><span>${esc(t('fSubject'))}</span>
          <select name="subject">${t('fSubjects').map((s) => `<option>${esc(s)}</option>`).join('')}</select></label>
        <label class="field full"><span>${esc(t('fMessage'))} *</span><textarea name="message" rows="5" required></textarea></label>
      </div>
      <div class="order-foot">
        <button type="submit" class="btn-solid">${esc(t('fSend'))} →</button>
        <p class="order-status" role="status" aria-live="polite"></p>
      </div>
      <div class="stamp" aria-hidden="true"></div>
    </form>
    <p class="mono small order-alt">${esc(p.email)} · ${esc(p.location)}</p>`;

  const form = $('#z-contact form');
  form.addEventListener('submit', (e) => { e.preventDefault(); submit(form); });
}

async function submit(form) {
  const p = state.data.profile, status = form.querySelector('.order-status');
  // Validation : on signale chaque champ requis vide, et on met le focus sur le premier.
  let first = null;
  for (const el of form.querySelectorAll('[required]')) {
    const bad = !el.value.trim() || (el.type === 'email' && !el.checkValidity());
    el.setAttribute('aria-invalid', String(bad));
    if (bad && !first) first = el;
  }
  if (first) { status.textContent = t('required'); first.focus(); return; }

  const data = Object.fromEntries(new FormData(form));
  const text = `${data.subject}\n\n${data.message}\n\n— ${data.name} <${data.email}>`;

  if (p.contactEndpoint) {
    try {
      const res = await fetch(p.contactEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error(res.status);
      stampIt(form, t('stampSent'));
      status.textContent = t('sentText');
      form.reset();
    } catch {
      status.innerHTML = `${esc(t('errorText'))} <strong>${esc(p.email)}</strong>`;
    }
    return;
  }

  // Pas de service d'envoi configuré : on n'affirme rien, on aide à envoyer autrement.
  stampIt(form, t('stampDraft'));
  const mail = `mailto:${encodeURIComponent(p.email)}?subject=${encodeURIComponent(data.subject)}&body=${encodeURIComponent(text)}`;
  status.innerHTML = `${esc(t('draftText'))} <strong>${esc(p.email)}</strong>
    <span class="order-actions"><button type="button" class="btn-line copy-msg">${esc(t('copy'))}</button> <a class="btn-line" href="${mail}">${esc(p.email)} ↗</a></span>`;
  status.querySelector('.copy-msg').addEventListener('click', async (e) => {
    try { await navigator.clipboard.writeText(text); e.target.textContent = t('copied'); } catch { e.target.textContent = '—'; }
  });
}

function stampIt(form, label) {
  const s = form.querySelector('.stamp');
  s.textContent = label;
  s.classList.remove('on'); void s.offsetWidth; s.classList.add('on');
  sound.stamp();
}
