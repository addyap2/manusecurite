# Cabinet Thorelle Conseils

Site vitrine (une page, en français) du Cabinet Thorelle Conseils — Risk & Management, accompagnement de sûreté.

Direction artistique : voir `docs/DIRECTION-CREATIVE.md` (« La Veille »).

Site statique généré avec [Eleventy](https://www.11ty.dev/) (gratuit, open source). Les sources sont dans `src/`, le site produit dans `_site/` (non versionné). Vercel lance `npm run build` à chaque push sur `main`.

| URL | Source |
|---|---|
| `/` | `src/index.html` (accueil, « La Veille ») |
| `/entreprises/`, `/particuliers/`, `/accompagnement/`, `/cabinet/`, `/contact/`, `/mentions-legales/` | `src/<page>/index.html` (contenu seul ; en-tête, menu et pied de page viennent de `src/_includes/base.njk`) |
| `/journal/` | `src/journal.njk` (liste générée) |
| `/journal/<slug>/` | `src/journal/<slug>.md` (un fichier Markdown par article, mise en page `src/_includes/article.njk`) |
| `/questions/` | `src/questions.njk`, contenu dans `src/_data/faq.json` |
| `/sitemap.xml` | `src/sitemap.njk` (généré) |
| `/admin/` | Espace de gestion Decap CMS (`src/admin/`) |

- Coordonnées (téléphone, e-mail, devise) : `src/_data/site.json`, utilisées partout, y compris dans `script.js` (`src/script.js.njk`).
- Versions de cache de `styles.css` et `script.js` : `src/_data/assets.json` (à changer après une modification de ces fichiers).
- Styles : `src/styles.css`. Polices : `src/fonts/`. En-têtes de sécurité et cache : `vercel.json`.
- Les trois articles les plus récents apparaissent automatiquement sur l'accueil ; « À lire aussi », la liste du journal et le sitemap sont générés.

## Aperçu local

```bash
npm install
npm start
```

Puis ouvrir http://localhost:4321.

## Espace de gestion (Decap CMS + DecapBridge)

Le propriétaire du site modifie le journal, la FAQ, les coordonnées et tous les textes des pages sur https://www.thorellesurete.fr/admin/, sans compte GitHub. Chaque publication crée un commit sur `main` ; Vercel met le site à jour en une à deux minutes. Guide utilisateur : `docs/GUIDE-EDITION.md`.

Configuration (faite le 19/12/2026) : site « addyap2/manusecurite » dans le compte DecapBridge du gestionnaire, connexion PKCE (Google, Microsoft ou e-mail + mot de passe), jeton GitHub « DecapBridge - thorellesurete.fr » (fine-grained, sans expiration, limité à ce dépôt, Contents + Pull requests en lecture/écriture). Le bloc `backend:` de `src/admin/config.yml` vient du tableau de bord DecapBridge.

- Inviter ou retirer un éditeur : decapbridge.com > le site > *Manage collaborators*.
- Si le jeton GitHub est révoqué ou remplacé, mettre le nouveau dans DecapBridge > *Settings*.

Textes des pages : un fichier par page dans `src/_data/pages/` (édité depuis *Pages du site*), lu par les gabarits avec le filtre `t` (`lib/text.js`) qui échappe le HTML, nettoie les espaces, applique la typographie française et transforme `*mots*` en `<em>`. `scripts/check-content.js` vérifie avant chaque build que les fichiers respectent les règles de `src/admin/config.yml` (champs obligatoires, longueurs, nombre d'éléments) : en cas d'erreur le build échoue et Vercel garde la version en ligne.

Brouillons et aperçu : `publish_mode: editorial_workflow`. Chaque modification enregistrée crée une branche `cms/…` et une pull request ; Vercel construit une copie de prévisualisation (protection Vercel désactivée sur les previews pour que le propriétaire puisse l'ouvrir) ; `.github/workflows/apercu.yml` lit l'adresse dans le commentaire de Vercel et la publie comme statut `Aperçu`, que l'éditeur affiche en bouton « Voir l'aperçu » (`preview_context`). « Publier » fusionne la pull request dans `main`.

Test local de l'admin, sans DecapBridge : `npx decap-server` dans un terminal, `npm start` dans un autre, puis http://localhost:4321/admin/ (les modifications sont écrites directement dans les fichiers locaux).

## Site en pause (page « en construction »)

Depuis le 20/12/2026, à la demande d'Emmanuel, www.thorellesurete.fr affiche `src/en-construction/index.html` (présentation du cabinet et coordonnées). La règle est la deuxième redirection de `vercel.json` (temporaire, 307) : toutes les pages renvoient vers `/en-construction/`, sauf `/admin/`, `/api/`, les images, les polices et les icônes. Les copies de prévisualisation Vercel ne sont pas concernées.

- Voir le site complet malgré la pause : ouvrir https://www.thorellesurete.fr/apercu/ (dépose un cookie pour 90 jours sur ce navigateur). Pour revenir à la page d'attente : `/apercu/?off`.
- Remettre le site en ligne : supprimer cette redirection de `vercel.json` et pousser sur `main`.

## Mise en ligne

Vercel : `vercel.json` définit la commande de build (`npm run build`) et le dossier publié (`_site`). Les fonctions `api/` restent à la racine.

## À compléter avant la mise en ligne

- [ ] CNAPS : si Emmanuel détient l'autorisation, ajouter son numéro (mentions légales + pages services) avant de proposer « protection rapprochée » et « contre-filature » (volontairement absents du site pour l'instant)
- [ ] Photo d'hélicoptère : demander le fichier original (la version actuelle vient d'une photo d'écran)

- [ ] Mentions légales : forme juridique, SIRET, adresse, CNAPS si applicable (le propriétaire peut les saisir dans l'espace de gestion, Pages du site > Mentions légales)
- [ ] Faire relire les articles du journal et les réponses de la FAQ par Emmanuel Thorelle
- [ ] Zone d'intervention (ville / région)
- [ ] Photo et parcours d'Emmanuel Thorelle
- [ ] Logo en haute résolution (actuel extrait de la carte de visite)
- [ ] Adresse e-mail professionnelle (domaine thorellesurete.fr)
- [x] Nom de domaine : www.thorellesurete.fr (thorellesurete.fr redirige vers www)
- [x] Formulaire de contact : envoi par Resend (voir ci-dessous)

Voir la checklist complète dans `docs/LAUNCH-AUDIT.md`.

## Formulaire de contact (Resend)

Le formulaire (accueil et /contact/) envoie la demande à `api/contact.js`, une fonction Vercel qui l'expédie par e-mail via Resend. Si l'envoi échoue, ou tant que Resend n'est pas configuré, le site ouvre la messagerie du visiteur avec la demande pré-remplie.

Variables d'environnement Vercel :
- `RESEND_API_KEY` (obligatoire)
- Destinataire : l'adresse e-mail de `src/_data/site.json`, modifiable dans l'éditeur (Informations du site > Coordonnées)
- `CONTACT_TO` (facultatif) : destinataire(s) supplémentaire(s), séparés par des virgules
- `CONTACT_BCC` (facultatif) : copie cachée de chaque demande
- `CONTACT_FROM` : expéditeur, sur un domaine vérifié dans Resend (défaut : `Cabinet Thorelle Conseils <contact@thorellesurete.fr>`). Le visiteur reçoit aussi un e-mail de confirmation s'il a laissé une adresse e-mail.

### Sécurité du formulaire

- Requêtes acceptées uniquement depuis le site (vérification de l'origine, JSON obligatoire, taille limitée).
- Jeton signé et horodaté : le formulaire le demande à l'affichage ; envoi refusé sans jeton valide, moins de 2 s après, ou après 2 h.
- Champ piège invisible pour les robots.
- Limites : 5 envois par IP par 10 min, 2 e-mails de confirmation par adresse par heure (mémoire de la fonction, remise à zéro à chaque nouvelle instance).
- Validation : vrai e-mail ou numéro de téléphone, pas de retour à la ligne dans les champs courts, messages bourrés de liens refusés. Le message du visiteur n'est jamais renvoyé dans l'e-mail de confirmation.
- `FORM_SECRET` (facultatif) : clé de signature des jetons ; à défaut, la clé Resend est utilisée.
- Recommandé : dans Vercel, Firewall → règle de limitation sur `/api/contact` (par ex. 10 requêtes / minute / IP) pour une limite stricte.

