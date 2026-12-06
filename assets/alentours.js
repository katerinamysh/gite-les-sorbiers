/* Page Alentours : carte des balades (au départ des Sorbiers) et carte d'accès.
   Leaflet + fond de carte CARTO / OpenStreetMap, teinté en CSS aux couleurs du site.
   Lieu fictif : les tracés sont indicatifs. */
{
  if (!window.L) {
    document.querySelectorAll('.map').forEach(m => { m.innerHTML = '<p style="padding:24px;color:#ADA699">La carte n\'a pas pu se charger.</p>'; });
  } else {
    const HOME = [48.0560, 6.9480];
    const PHOTO = id => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=600&q=70`;

    const tiles = () => L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      subdomains: 'abcd', maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · © <a href="https://carto.com/attributions">CARTO</a>'
    });

    const svgHouse = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg>';
    const homeIcon = L.divIcon({ className: '', html: `<div class="pin pin-home" style="width:46px;height:46px">${svgHouse}</div>`, iconSize: [46, 46], iconAnchor: [23, 23], popupAnchor: [0, -22] });
    const numIcon = (n, on) => L.divIcon({ className: '', html: `<div class="pin pin-dest${on ? ' on' : ''}" style="width:34px;height:34px;font-weight:600">${n}</div>`, iconSize: [34, 34], iconAnchor: [17, 17], popupAnchor: [0, -16] });

    // Les wheel-zoom ne s'activent qu'après un clic, pour ne pas piéger le défilement de la page.
    const calm = map => {
      map.scrollWheelZoom.disable();
      map.on('click focus', () => map.scrollWheelZoom.enable());
      map.getContainer().addEventListener('mouseleave', () => map.scrollWheelZoom.disable());
    };

    /* ---------------- Carte 1 : les balades ---------------- */
    const ROUTES = [
      { id: 'tourbiere', n: 1, nom: 'La tourbière du Feing', color: '#9DB38A', photo: '1785229558118-e0fbbd6c33ab',
        dist: '4 km aller-retour', duree: '1 h 15', niveau: 'Facile',
        txt: "Un caillebotis sur pilotis traverse la tourbière jusqu'à un petit étang noir. Droséras et linaigrettes en juin.",
        dest: [48.0597, 6.9634],
        path: [HOME, [48.0566, 6.9512], [48.0579, 6.9541], [48.0577, 6.9575], [48.0588, 6.9602], [48.0597, 6.9634]] },
      { id: 'foret', n: 2, nom: 'Le rocher Moussu, forêt des Hauts', color: '#C99A6B', photo: '1732715510936-ee1986e7fadf',
        dist: '6 km en boucle', duree: '2 h', niveau: 'Facile',
        txt: "Sous les grands sapins et les hêtres, balisage rond jaune. Les rochers couverts de mousse font le bonheur des enfants.",
        dest: [48.0458, 6.9355],
        path: [HOME, [48.0548, 6.9455], [48.0531, 6.9431], [48.0509, 6.9412], [48.0487, 6.9389], [48.0466, 6.9368], [48.0458, 6.9355],
               [48.0462, 6.9395], [48.0476, 6.9428], [48.0498, 6.9455], [48.0523, 6.9476], [48.0545, 6.9490], HOME] },
      { id: 'cretes', n: 3, nom: 'Belvédère des Trois-Vallées', color: '#E4CFAE', photo: '1720951905173-1aa2ed3ad57c',
        dist: '18 km en boucle', duree: '6 h', niveau: 'Soutenu',
        txt: "Montée jusqu'aux chaumes puis la ligne des crêtes. Par temps clair, trois vallées et parfois les Alpes au loin.",
        dest: [48.0335, 6.9905],
        path: [HOME, [48.0549, 6.9522], [48.0521, 6.9582], [48.0490, 6.9641], [48.0456, 6.9702], [48.0419, 6.9762], [48.0382, 6.9826], [48.0352, 6.9871], [48.0335, 6.9905],
               [48.0318, 6.9858], [48.0336, 6.9790], [48.0368, 6.9722], [48.0408, 6.9655], [48.0452, 6.9592], [48.0498, 6.9546], [48.0535, 6.9507], HOME] },
      { id: 'col', n: 4, nom: 'Le col du Feing, en raquettes', color: '#A9C4D6', photo: '1633509246720-03360fbccd9d',
        dist: '8 km aller-retour', duree: '3 h', niveau: 'Moyen · en hiver',
        txt: "Quand la neige tient, les traces partent de la porte et montent au col à travers la forêt. Raquettes prêtées.",
        dest: [48.0668, 6.9318],
        path: [HOME, [48.0572, 6.9462], [48.0590, 6.9441], [48.0611, 6.9411], [48.0628, 6.9379], [48.0645, 6.9351], [48.0660, 6.9331], [48.0668, 6.9318]] }
    ];

    const m1 = L.map('map-balades', { zoomControl: true, attributionControl: true }).setView(HOME, 14);
    tiles().addTo(m1);
    calm(m1);

    const home = L.marker(HOME, { icon: homeIcon, keyboard: true, title: 'Les Sorbiers' }).addTo(m1);
    home.bindPopup('<div class="pop"><div class="pb"><h3>Les Sorbiers</h3><p style="margin:0">La ferme et la cabane, au bout du chemin du Haut-Feing. Toutes les balades partent d\'ici.</p></div></div>');
    home.bindTooltip('Les Sorbiers', { permanent: true, direction: 'right', offset: [26, 0], className: 'label-home' });

    let current = null;
    const layers = {};
    const legend = document.getElementById('routes');

    const popupHtml = r => `<div class="pop"><img src="${PHOTO(r.photo)}" alt="" loading="lazy">
      <div class="pb"><h3>${r.nom}</h3>
      <div class="meta"><span>${r.dist}</span><span>${r.duree}</span><span>${r.niveau}</span></div>
      <p>${r.txt}</p><a href="#${r.id}">Voir la balade en détail</a></div></div>`;

    const select = (id, openPopup = true) => {
      current = id;
      for (const r of ROUTES) {
        const on = r.id === id;
        const lay = layers[r.id];
        lay.line.setStyle({ opacity: id ? (on ? 1 : 0.18) : 0.55, weight: on ? 4.5 : 3 });
        lay.marker.setIcon(numIcon(r.n, on));
        if (on) lay.line.bringToFront();
        lay.btn.setAttribute('aria-pressed', on);
      }
      if (id && openPopup) {
        m1.flyToBounds(layers[id].line.getBounds().pad(0.35), { duration: 0.8, maxZoom: 15 });
        m1.once('moveend', () => layers[id].marker.openPopup());
      }
    };

    for (const r of ROUTES) {
      const line = L.polyline(r.path, { color: r.color, weight: 3, opacity: 0.55, dashArray: '7 8', lineCap: 'round', className: 'route' }).addTo(m1);
      const marker = L.marker(r.dest, { icon: numIcon(r.n, false), title: r.nom, keyboard: true }).addTo(m1);
      marker.bindPopup(popupHtml(r), { maxWidth: 260, minWidth: 260, autoPanPadding: [30, 30] });
      marker.on('click', () => select(r.id, false));
      line.on('click', () => { select(r.id, false); marker.openPopup(); });

      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-pressed', 'false');
      btn.innerHTML = `<span class="sw" style="background:${r.color}"></span><span class="rt">${r.n}. ${r.nom}</span><span class="rm">${r.dist} · ${r.duree}</span>`;
      btn.addEventListener('click', () => select(r.id));
      li.appendChild(btn);
      legend.appendChild(li);
      layers[r.id] = { line, marker, btn };
    }
    m1.on('popupclose', e => { if (current && layers[current].marker.getPopup() === e.popup) select(null, false); });
    m1.fitBounds(L.featureGroup(Object.values(layers).map(l => l.line)).getBounds().pad(0.08));

    /* ---------------- Carte 2 : comment s'y rendre ---------------- */
    const PLACES = [
      { pos: [48.0172, 6.5905], nom: 'Gare SNCF', txt: 'À 25 km. Nous venons vous chercher sur demande (20 € l\'aller).' },
      { pos: [48.0868, 6.9020], nom: 'Le Valtin-sur-Feing', txt: 'Le village, à 9 km : boulangerie, épicerie, marché le samedi.' },
      { pos: [48.0605, 6.9395], nom: 'Début du chemin forestier', txt: 'Panneau « Les Sorbiers » sur la gauche. Encore 1 km de piste empierrée. En hiver, parking possible ici.' }
    ];
    const m2 = L.map('map-acces').setView(HOME, 11);
    tiles().addTo(m2);
    calm(m2);
    const road = L.polyline([[48.0172, 6.5905], [48.0240, 6.6380], [48.0335, 6.6950], [48.0480, 6.7520], [48.0620, 6.8080], [48.0760, 6.8560], [48.0868, 6.9020],
      [48.0812, 6.9128], [48.0735, 6.9240], [48.0662, 6.9325], [48.0605, 6.9395]], { color: '#EDE6DA', weight: 3, opacity: 0.85 }).addTo(m2);
    const track = L.polyline([[48.0605, 6.9395], [48.0594, 6.9420], [48.0583, 6.9446], [48.0570, 6.9466], HOME], { color: '#C99A6B', weight: 4, dashArray: '6 7' }).addTo(m2);
    road.bindTooltip('Route des Hauts', { sticky: true, className: 'label-home' });
    track.bindTooltip('Chemin forestier · 1 km', { sticky: true, className: 'label-home' });
    for (const p of PLACES) {
      L.marker(p.pos, { icon: L.divIcon({ className: '', html: '<div class="pin pin-small"></div>', iconSize: [16, 16] }), title: p.nom })
        .addTo(m2).bindPopup(`<div class="pop"><div class="pb"><h3>${p.nom}</h3><p style="margin:0">${p.txt}</p></div></div>`, { maxWidth: 260, minWidth: 260 });
    }
    const home2 = L.marker(HOME, { icon: homeIcon, title: 'Les Sorbiers' }).addTo(m2);
    home2.bindPopup('<div class="pop"><div class="pb"><h3>Les Sorbiers</h3><p style="margin:0">12 chemin du Haut-Feing. Parking devant la grange.</p></div></div>');
    home2.bindTooltip('Les Sorbiers', { permanent: true, direction: 'right', offset: [26, 0], className: 'label-home' });
    m2.fitBounds(road.getBounds().extend(HOME).pad(0.12));
  }
}
