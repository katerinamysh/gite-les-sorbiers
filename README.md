# Les Sorbiers — site d'exemple pour un gîte

Site vitrine de plusieurs pages pour un gîte **fictif** dans les Hautes-Vosges : *Les Sorbiers*, une ferme pour 6 personnes et une cabane pour 2.
Réalisé par **Katerina Myshkin** pour son portfolio. Il montre une formule « site + réservations » sans abonnement : les demandes arrivent directement dans un tableau Google Sheets que le propriétaire gère à la main.

## Pages

| Fichier | Contenu |
|---|---|
| `index.html` | Accueil : trois photos du lieu, phrase d'intro, barre de réservation rapide, logements, alentours |
| `la-ferme.html` | La Ferme : photos, description, équipements, prix |
| `la-cabane.html` | La Cabane : photos, description, équipements, prix |
| `alentours.html` | Balades depuis le gîte, accès, village |
| `reserver.html` | Calendrier des disponibilités, estimation du prix, formulaire de demande |

Le site existe aussi **en anglais**, dans le dossier `en/` : `index.html`, `farmhouse.html`, `cabin.html`, `surroundings.html`, `book.html`.

Tout est en HTML, CSS et JavaScript simples : aucun outil à installer, le site fonctionne tel quel sur GitHub Pages.

- `assets/style.css` : le style (couleurs en haut du fichier)
- `assets/config.js` : **les réglages du client** — prix, ménage, capacité, séjour minimum, adresse du script Google
- `assets/booking.js` : calendrier et envoi de la demande
- `google-apps-script/Code.gs` : le script à coller dans Google Sheets

## Deux langues (FR / EN)

- Le sélecteur **FR / EN** en haut à droite mène à la même page dans l'autre langue.
- Chaque page déclare sa version dans l'autre langue (`hreflang`), pour que Google montre la bonne langue selon le visiteur.
- Les scripts (calendrier, messages du formulaire, cartes) lisent la langue de la page (`<html lang="en">`) : il n'y a qu'un seul fichier par script.
- Les demandes envoyées depuis la version anglaise sont marquées **EN** dans la colonne « Langue » du tableau. Le client reçoit alors ses e-mails (accusé de réception, confirmation, refus) en anglais. Le propriétaire, lui, reçoit toujours ses notifications en français.

> Si le tableau Google Sheets a été installé avant l'ajout de l'anglais : recoller `Code.gs`, relancer `installer` (la colonne « Langue » apparaît), puis *Déployer → Gérer les déploiements → Nouvelle version*.

## Réservations avec Google Sheets

Le principe : le visiteur choisit ses dates et envoie une **demande**, sans paiement. La demande s'ajoute comme une ligne dans le tableau du propriétaire, qui reçoit un e-mail. Il confirme ou refuse en changeant **une seule case** (« Statut »). Le client reçoit alors automatiquement un e-mail, et les dates confirmées apparaissent comme réservées sur le site.

Tant que l'adresse du script n'est pas renseignée, le site fonctionne en **mode démonstration** : le calendrier affiche des dates d'exemple et rien n'est envoyé.

### Installation (environ 10 minutes, une seule fois)

1. **Créer le tableau** : sur Google Drive, nouveau Google Sheets, par exemple « Réservations Les Sorbiers ».
2. **Coller le script** : dans le tableau, menu *Extensions → Apps Script*. Effacer le contenu, coller tout le fichier `google-apps-script/Code.gs`, puis modifier `PROPRIETAIRE_EMAIL` en haut. Enregistrer.
3. **Préparer le tableau** : en haut de l'éditeur, choisir la fonction `installer` puis cliquer sur *Exécuter*. Google demande d'autoriser le script (c'est votre propre script) : *Autoriser*. La feuille « Demandes » apparaît avec ses colonnes, la liste déroulante des statuts et les couleurs.
4. **Publier le script** : *Déployer → Nouveau déploiement → Type : Application web*.
   - Exécuter en tant que : **Moi**
   - Qui a accès : **Tout le monde**
   - *Déployer*, puis copier l'**URL de l'application web** (elle se termine par `/exec`).
5. **Relier le site** : dans `assets/config.js`, coller cette URL entre les guillemets de `scriptUrl: ''`. Enregistrer et publier sur GitHub.

Pour tester : envoyer une demande depuis `reserver.html`. Une ligne « Nouvelle » apparaît dans le tableau et un e-mail arrive.

> Si vous modifiez le script plus tard : *Déployer → Gérer les déploiements → modifier → Nouvelle version*. L'URL ne change pas.

### Gérer les demandes au quotidien

| Statut | Ce qui se passe |
|---|---|
| **Nouvelle** | Demande reçue. Le propriétaire a reçu un e-mail (il peut répondre directement au client). |
| **Confirmée** | Le client reçoit un e-mail de confirmation, les dates deviennent « réservées » sur le site. |
| **Refusée** | Le client reçoit un e-mail poli, les dates restent libres. |
| **Bloquée** | Pour fermer des dates à la main (travaux, séjour privé, réservation prise par téléphone) : ajouter une ligne avec le logement, les dates et ce statut. |

Chaque e-mail n'est envoyé qu'une fois (colonne « E-mail envoyé »). Les réservations venant d'ailleurs (Booking, téléphone) s'ajoutent simplement en ligne « Bloquée ».

**Limites, à dire au client** : pas de paiement en ligne et pas de synchronisation automatique avec Booking ou Airbnb. Deux personnes peuvent demander les mêmes dates avant que le propriétaire ne confirme : c'est lui qui choisit. Google limite l'envoi à environ 100 e-mails par jour avec un compte gratuit, ce qui suffit largement pour un gîte.

## Cartes (page Alentours)

Deux cartes interactives faites avec [Leaflet](https://leafletjs.com) (gratuit) :

- **Aux alentours** : la maison comme point de départ, quatre destinations numérotées. Un clic sur une destination (ou dans la liste à droite) affiche son chemin et un encadré avec photo, distance, durée et niveau.
- **Comment s'y rendre** : la route depuis la gare et le village, puis le chemin forestier jusqu'à la maison.

Les données (tracés, textes, photos) sont dans `assets/alentours.js`. Les tracés sont indicatifs : le lieu est fictif. Pour un vrai client, on peut tracer les chemins réels (par exemple exportés en GPX depuis une appli de randonnée).

Le fond de carte vient d'OpenStreetMap, assombri en CSS pour suivre les couleurs du site (`.leaflet-tile-pane` dans `style.css`). C'est gratuit et sans clé, ce qui convient à un petit site. Pour un site avec beaucoup de visites, il vaut mieux passer à un fournisseur de tuiles avec une clé gratuite (MapTiler, Stadia Maps…), en changeant seulement l'adresse des tuiles dans `alentours.js`.

## Photos

Toutes les photos viennent d'[Unsplash](https://unsplash.com) (licence Unsplash, gratuite, sans attribution obligatoire ; les auteurs sont tout de même crédités sur chaque image) :
Kristen Plastique, Fabien TWB, Margo Evardson, Casper van Battum, Miikka Luotio, Niki Clark, Frederick Shaw, Clay Banks, Sven Brandsma, Dennis Zhang, Stijn te Strake, Jacob Padilla.

Pour un vrai client : remplacer les adresses des images par ses propres photos (dossier `assets/photos/`).

## Typographie

Basteleur Moonlight pour les titres principaux (H1, H2) — police libre de Keussel, fonderie Velvetyne, licence SIL OFL, fichiers dans `assets/fonts/`. Libre Caslon Display (autres titres), Libre Caslon Text italique (légendes) et Familjen Grotesk (texte) — Google Fonts.
