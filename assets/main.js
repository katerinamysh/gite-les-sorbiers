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

  // Accueil, mobile : galerie des trois photos (glisser ou flèches)
  for (const trip of document.querySelectorAll('.trip')) {
    const track = trip.querySelector('.slides');
    const prev = trip.querySelector('.sl-prev');
    const next = trip.querySelector('.sl-next');
    const idx = trip.querySelector('.sl-i');
    if (!track || !prev || !next) continue;
    const slides = [...track.querySelectorAll('.slide')];
    const current = () => Math.round(track.scrollLeft / (track.clientWidth || 1));
    const go = i => {
      const n = Math.max(0, Math.min(slides.length - 1, i));
      slides[n].scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest', inline: 'start' });
    };
    const update = () => {
      const i = Math.max(0, Math.min(slides.length - 1, current()));
      if (idx) idx.textContent = i + 1;
      prev.disabled = i === 0;
      next.disabled = i === slides.length - 1;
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

  const y = document.querySelector('[data-year]');
  if (y) y.textContent = new Date().getFullYear();
}
