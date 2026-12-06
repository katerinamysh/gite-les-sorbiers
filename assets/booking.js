/* Page de réservation : calendrier des disponibilités, estimation du prix,
   envoi de la demande vers Google Sheets (via Google Apps Script). */
{
  const cfg = window.SORBIERS;
  const $ = s => document.querySelector(s);
  const form = $('#booking-form');
  const monthsEl = $('#months');
  const status = $('#cal-status');
  const err = $('#err');

  // ---- dates en heure locale (jamais toISOString, qui passe en UTC) ----
  const pad = n => String(n).padStart(2, '0');
  const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const nightsBetween = (a, b) => Math.round((b - a) / 86400000);
  const fmt = d => d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long' });
  const euro = n => n.toLocaleString('fr-FR') + ' €';
  const today = new Date(); today.setHours(0, 0, 0, 0);

  const state = {
    lg: 'ferme',
    start: null,
    end: null,
    offset: 0,                       // premier mois affiché, par rapport au mois courant
    busy: { ferme: new Set(), cabane: new Set() }
  };

  // ---- chargement des nuits occupées ----
  const fillBusy = list => {
    state.busy = { ferme: new Set(), cabane: new Set() };
    for (const r of list) {
      const set = state.busy[r.logement];
      if (!set || !r.arrivee || !r.depart) continue;
      for (let d = parse(r.arrivee); d < parse(r.depart); d = addDays(d, 1)) set.add(key(d));
    }
  };

  const load = async () => {
    if (!cfg.scriptUrl) {
      $('#demo-note').hidden = false;
      fillBusy(cfg.demoOccupe);
      status.textContent = 'Disponibilités (exemple)';
      return;
    }
    try {
      const res = await fetch(cfg.scriptUrl + '?action=occupe');
      const data = await res.json();
      fillBusy(Array.isArray(data.occupe) ? data.occupe : []);
      status.textContent = 'Disponibilités à jour';
    } catch (e) {
      status.textContent = 'Disponibilités indisponibles pour le moment : envoyez quand même votre demande.';
    }
  };

  const isBusy = d => state.busy[state.lg].has(key(d));
  const rangeFree = (a, b) => {           // nuits de a (inclus) à b (exclu)
    for (let d = a; d < b; d = addDays(d, 1)) if (isBusy(d)) return false;
    return true;
  };

  // ---- rendu du calendrier ----
  const DOW = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];
  const renderMonth = (first) => {
    const wrap = document.createElement('div');
    wrap.className = 'month';
    const h = document.createElement('h3');
    h.textContent = first.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    const grid = document.createElement('div');
    grid.className = 'grid7';
    for (const d of DOW) { const s = document.createElement('span'); s.className = 'dow'; s.textContent = d; grid.appendChild(s); }
    const lead = (first.getDay() + 6) % 7;
    for (let i = 0; i < lead; i++) grid.appendChild(document.createElement('span'));
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    for (let n = 1; n <= last; n++) {
      const d = new Date(first.getFullYear(), first.getMonth(), n);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'day';
      b.textContent = n;
      b.dataset.k = key(d);
      const busy = isBusy(d);
      const past = d < today;
      // un jour occupé reste cliquable comme jour de DÉPART (on part le matin, d'autres arrivent l'après-midi)
      const canBeEnd = state.start && !state.end && d > state.start && rangeFree(state.start, d);
      if (busy) b.classList.add('busy');
      if (past || (busy && !canBeEnd)) b.disabled = true;
      if (+d === +today) b.classList.add('today');
      if (state.start && +d === +state.start) b.classList.add('start');
      if (state.end && +d === +state.end) b.classList.add('end');
      if (state.start && state.end && d > state.start && d < state.end) b.classList.add('in');
      b.setAttribute('aria-label', fmt(d) + (busy ? ', déjà réservé' : ''));
      b.addEventListener('click', () => pick(d));
      grid.appendChild(b);
    }
    wrap.append(h, grid);
    return wrap;
  };

  const render = () => {
    monthsEl.innerHTML = '';
    const base = new Date(today.getFullYear(), today.getMonth() + state.offset, 1);
    monthsEl.appendChild(renderMonth(base));
    monthsEl.appendChild(renderMonth(new Date(base.getFullYear(), base.getMonth() + 1, 1)));
    $('#prev').disabled = state.offset <= 0;
    $('#next').disabled = state.offset >= 16;
    summary();
  };

  // ---- sélection ----
  const pick = d => {
    err.textContent = '';
    if (!state.start || state.end || d <= state.start) {
      state.start = d; state.end = null;
    } else if (!rangeFree(state.start, d)) {
      err.textContent = 'Ces dates chevauchent une réservation existante.';
      state.start = d; state.end = null;
    } else {
      state.end = d;
    }
    syncInputs();
    render();
  };

  const syncInputs = () => {
    form.arrivee.value = state.start ? key(state.start) : '';
    form.depart.value = state.end ? key(state.end) : '';
  };

  const fromInputs = () => {
    const a = form.arrivee.value ? parse(form.arrivee.value) : null;
    const b = form.depart.value ? parse(form.depart.value) : null;
    state.start = a; state.end = (a && b && b > a) ? b : null;
    if (a) state.offset = Math.max(0, (a.getFullYear() - today.getFullYear()) * 12 + a.getMonth() - today.getMonth());
    render();
  };
  form.arrivee.addEventListener('change', fromInputs);
  form.depart.addEventListener('change', fromInputs);

  // ---- récapitulatif ----
  const summary = () => {
    const L = cfg.logements[state.lg];
    $('#sum-title').textContent = L.nom;
    $('#sum-in').textContent = state.start ? fmt(state.start) : '—';
    $('#sum-out').textContent = state.end ? fmt(state.end) : '—';
    if (state.start && state.end) {
      const n = nightsBetween(state.start, state.end);
      $('#sum-nights-l').textContent = `${n} nuit${n > 1 ? 's' : ''} × ${euro(L.prix)}`;
      $('#sum-nights').textContent = euro(n * L.prix);
      $('#sum-clean').textContent = euro(L.menage);
      $('#sum-total').textContent = euro(n * L.prix + L.menage);
    } else {
      $('#sum-nights-l').textContent = 'Nuits';
      ['#sum-nights', '#sum-clean', '#sum-total'].forEach(s => { $(s).textContent = '—'; });
    }
  };

  // ---- choix du logement ----
  const setLg = lg => {
    if (!cfg.logements[lg]) lg = 'ferme';
    state.lg = lg;
    form.logement.value = lg;
    form.voyageurs.max = cfg.logements[lg].max;
    if (+form.voyageurs.value > cfg.logements[lg].max) form.voyageurs.value = cfg.logements[lg].max;
    document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lg === lg));
    if (state.start && state.end && !rangeFree(state.start, state.end)) {
      err.textContent = `Ces dates ne sont pas libres pour ${cfg.logements[lg].nom}.`;
      state.end = null; syncInputs();
    }
    render();
  };
  document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => setLg(b.dataset.lg)));
  $('#prev').addEventListener('click', () => { state.offset--; render(); });
  $('#next').addEventListener('click', () => { state.offset++; render(); });

  // ---- envoi ----
  form.addEventListener('submit', async e => {
    e.preventDefault();
    err.textContent = '';
    const L = cfg.logements[state.lg];
    const f = form;
    if (f.site_web.value) return;                                  // piège à robots
    if (!state.start || !state.end) { err.textContent = 'Choisissez une date d\'arrivée et une date de départ.'; return; }
    const n = nightsBetween(state.start, state.end);
    if (n < L.minNuits) { err.textContent = `Le séjour minimum est de ${L.minNuits} nuits.`; return; }
    if (!rangeFree(state.start, state.end)) { err.textContent = 'Ces dates chevauchent une réservation existante.'; return; }
    if (+f.voyageurs.value < 1 || +f.voyageurs.value > L.max) { err.textContent = `${L.nom} accueille jusqu'à ${L.max} personnes.`; return; }
    if (!f.nom.value.trim()) { err.textContent = 'Indiquez votre nom.'; f.nom.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim())) { err.textContent = 'Indiquez une adresse e-mail valide.'; f.email.focus(); return; }

    const payload = {
      logement: state.lg,
      logementNom: L.nom,
      arrivee: key(state.start),
      depart: key(state.end),
      nuits: n,
      voyageurs: +f.voyageurs.value,
      nom: f.nom.value.trim(),
      email: f.email.value.trim(),
      telephone: f.telephone.value.trim(),
      message: f.message.value.trim(),
      total: n * L.prix + L.menage
    };

    const btn = $('#send');
    btn.disabled = true; btn.textContent = 'Envoi…';
    try {
      if (cfg.scriptUrl) {
        // text/plain évite la requête préalable CORS refusée par Apps Script
        await fetch(cfg.scriptUrl, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) });
        $('#ok-text').textContent = `Votre demande pour ${L.nom}, du ${fmt(state.start)} au ${fmt(state.end)}, nous est parvenue. Un e-mail de confirmation part vers ${payload.email}.`;
      } else {
        $('#ok-text').textContent = `Démonstration : la demande pour ${L.nom}, du ${fmt(state.start)} au ${fmt(state.end)}, aurait été ajoutée au tableau Google Sheets du propriétaire.`;
      }
      form.hidden = true;
      $('#ok').hidden = false;
      $('#ok').scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (e2) {
      err.textContent = 'L\'envoi n\'a pas abouti. Réessayez, ou écrivez-nous à contact@lessorbiers.fr.';
      btn.disabled = false; btn.textContent = 'Envoyer ma demande';
    }
  });

  // ---- démarrage : paramètres venant de la barre rapide ----
  const q = new URLSearchParams(location.search);
  const startUp = async () => {
    await load();
    setLg(q.get('logement') || 'ferme');
    if (q.get('voyageurs')) form.voyageurs.value = q.get('voyageurs');
    if (q.get('arrivee')) {
      form.arrivee.value = q.get('arrivee');
      form.depart.value = q.get('depart') || '';
      fromInputs();
      if (state.start && state.end && !rangeFree(state.start, state.end)) {
        err.textContent = 'Ces dates ne sont pas toutes libres : choisissez-en d\'autres dans le calendrier.';
        state.end = null; syncInputs(); render();
      }
    }
  };
  render();
  startUp();
}
