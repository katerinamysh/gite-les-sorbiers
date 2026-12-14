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

  const y = document.querySelector('[data-year]');
  if (y) y.textContent = new Date().getFullYear();
}
