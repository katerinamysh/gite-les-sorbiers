/* Menu mobile + barre de réservation rapide (accueil et pages logement). */
{
  const burger = document.querySelector('.burger');
  const nav = document.querySelector('.top nav');
  if (burger && nav) {
    burger.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      burger.setAttribute('aria-expanded', open);
    });
  }

  // La barre rapide envoie vers la page de réservation avec les champs pré-remplis.
  for (const form of document.querySelectorAll('form.quick')) {
    const today = new Date();
    const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    form.querySelectorAll('input[type=date]').forEach(i => { i.min = iso(today); });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const p = new URLSearchParams(new FormData(form));
      for (const [k, v] of [...p]) if (!v) p.delete(k);
      location.href = (form.getAttribute('action') || 'reserver.html') + '?' + p.toString();
    });
  }

  // hauteur réelle de l'en-tête, pour que la galerie d'accueil remplisse juste le premier écran (mobile)
  const hdr = document.querySelector('header.top');
  const setHdr = () => { if (hdr && !document.querySelector('.top nav.open')) document.documentElement.style.setProperty('--hdr', hdr.offsetHeight + 'px'); };
  setHdr();
  addEventListener('resize', setHdr);

  // Accueil, mobile : galerie des trois photos (glisser ou flèches)
  for (const trip of document.querySelectorAll('.trip')) {
    const track = trip.querySelector('.slides');
    const prev = trip.querySelector('.sl-prev');
    const next = trip.querySelector('.sl-next');
    if (!track || !prev || !next) continue;
    const slides = [...track.querySelectorAll('.slide')];
    const current = () => Math.round(track.scrollLeft / (track.clientWidth || 1));
    const go = i => {
      const n = (i + slides.length) % slides.length;           // boucle : après la dernière, la première
      slides[n].scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest', inline: 'start' });
    };
    const update = () => {
    };
    prev.addEventListener('click', () => go(current() - 1));
    next.addEventListener('click', () => go(current() + 1));
    track.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(current() - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(current() + 1); }
    });
    track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    update();
  }

  // Champs de date : ordinateur = toute la case ouvre le calendrier ; mobile = l'icône seulement
  const coarse = matchMedia('(pointer: coarse)');
  const openPicker = input => {
    try { input.showPicker(); } catch (e) { input.focus(); }
  };
  const calSvg = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="1"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
  for (const input of document.querySelectorAll('input[type=date]')) {
    const wrap = document.createElement('span');
    wrap.className = 'date-wrap';
    input.before(wrap);
    wrap.appendChild(input);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cal-btn';
    btn.innerHTML = calSvg;
    const lbl = input.closest('label');
    btn.setAttribute('aria-label', (document.documentElement.lang === 'en' ? 'Open the calendar: ' : 'Ouvrir le calendrier : ') + (lbl ? lbl.firstChild.textContent.trim() : ''));
    btn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); openPicker(input); });
    wrap.appendChild(btn);
    if (lbl) lbl.addEventListener('click', e => {
      if (e.target.closest('.cal-btn')) return;
      if (coarse.matches) { e.preventDefault(); return; }    // mobile : seule l'icône ouvre
      if (e.target !== input) e.preventDefault();            // évite le second clic transmis au champ
      openPicker(input);                                     // ordinateur : toute la case ouvre
    });
  }

  const y = document.querySelector('[data-year]');
  if (y) y.textContent = new Date().getFullYear();
}
