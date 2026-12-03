# L'Atelier Vertical — site de moniteur d'escalade

Site vitrine éditorial pour une activité de moniteur d'escalade en milieu naturel. Frontend entièrement custom (Astro + Tailwind), contenu géré via Sanity, déploiement statique sur Vercel.

> Le contenu actuellement présent dans le dataset Sanity (activités, prestations, sorties, articles, coordonnées) est un **jeu de données de démonstration fictif** — voir [§ Données de démonstration](#données-de-démonstration). Aucune information réelle (tarifs, certifications, coordonnées) n'a été inventée : tout est à remplacer avant mise en ligne.

## Sommaire

1. [Stack](#1-stack)
2. [Installation](#2-installation)
3. [Variables d'environnement](#3-variables-denvironnement)
4. [Développement local](#4-développement-local)
5. [Sanity Studio](#5-sanity-studio)
6. [Structure du projet](#6-structure-du-projet)
7. [Modèle de contenu](#7-modèle-de-contenu)
8. [Ajouter/modifier une prestation](#8-ajoutermodifier-une-prestation)
9. [Ajouter une sortie](#9-ajouter-une-sortie)
10. [Gestion des images](#10-gestion-des-images)
11. [Déploiement Vercel](#11-déploiement-vercel)
12. [Webhook Sanity → Vercel](#12-webhook-sanity--vercel)
13. [Dataset de test (development) vs production](#13-dataset-de-test-development-vs-production)
14. [Build production](#14-build-production)
15. [Décisions techniques](#15-décisions-techniques)
16. [Réservations en ligne](#16-réservations-en-ligne)
17. [Agenda personnel (.ics)](#17-agenda-personnel-ics)
18. [Site bilingue (FR/EN)](#18-site-bilingue-fren)

---

## 1. Stack

| Domaine       | Choix                                                                                             |
| ------------- | ------------------------------------------------------------------------------------------------- |
| Frontend      | [Astro](https://astro.build) (SSG), TypeScript strict, [Tailwind CSS v4](https://tailwindcss.com) |
| Interactivité | React, uniquement pour les îlots qui en ont réellement besoin (lightbox photo)                    |
| CMS           | [Sanity](https://sanity.io) + Sanity Studio (projet séparé, dossier `/sanity`)                    |
| Hébergement   | [Vercel](https://vercel.com), déploiement statique                                                |
| Rendu         | 100 % SSG, sauf les routes qui exigent réellement du serveur : `/contact` (bannière/pré-remplissage selon l'URL), `/api/contact`, `/api/bookings/create`, `/api/stripe/webhook` |
| Paiement      | [Stripe](https://stripe.com) Checkout — voir [§ 16](#16-réservations-en-ligne)                    |

Le frontend (racine du dépôt) et le Studio (`/sanity`) sont deux projets Node indépendants, avec chacun leur `package.json` — voir [§ 6](#6-structure-du-projet).

## 2. Installation

Prérequis : Node.js ≥ 20, npm, un compte [sanity.io](https://sanity.io) (gratuit).

```bash
git clone <url-du-dépôt>
cd site-escalade

# Frontend
npm install

# Studio
cd sanity && npm install && cd ..
```

## 3. Variables d'environnement

### Racine (`.env`, à créer depuis `.env.example`)

```bash
PUBLIC_SANITY_PROJECT_ID=      # obligatoire — depuis sanity.io/manage
PUBLIC_SANITY_DATASET=production
PUBLIC_SANITY_API_VERSION=2025-01-01
SANITY_API_READ_TOKEN=         # obligatoire — le dataset est privé (voir § 16)
SANITY_API_WRITE_TOKEN=        # requis pour les réservations en ligne (voir § 16)
CONTACT_EMAIL_TO=              # optionnel — voir § formulaire de contact
RESEND_API_KEY=                # optionnel — idem (aussi utilisé pour les e-mails de réservation)
STRIPE_SECRET_KEY=             # requis pour activer les réservations en ligne (voir § 16)
STRIPE_WEBHOOK_SECRET=         # idem
VERCEL_DEPLOY_HOOK_URL=        # idem
CALENDAR_FEED_SECRET=          # optionnel — voir § 17, active les participants dans /calendrier.ics
```

Ces variables sont déclarées et validées dans `astro.config.ts` via `astro:env` — toute variable `PUBLIC_*` ou requise manquante et sans valeur par défaut fait échouer le build avec un message explicite (comportement volontaire : mieux vaut un échec clair qu'un site à moitié configuré déployé silencieusement).

### `/sanity` (`sanity/.env`, à créer depuis `sanity/.env.example`)

```bash
SANITY_STUDIO_PROJECT_ID=      # même valeur que PUBLIC_SANITY_PROJECT_ID
SANITY_STUDIO_DATASET=production
SANITY_API_WRITE_TOKEN=        # optionnel — uniquement pour le script d'import de démo
```

Aucun de ces fichiers `.env` n'est commité (voir `.gitignore`).

## 4. Développement local

```bash
npm run dev       # site sur http://localhost:4321
```

Dans un second terminal, pour éditer le contenu :

```bash
cd sanity && npm run dev   # Studio sur http://localhost:3333
```

Autres commandes utiles à la racine : `npm run build`, `npm run preview`, `npm run check` (TypeScript + diagnostics Astro), `npm run format`.

## 5. Sanity Studio

Le Studio (`/sanity`) est un projet Sanity v3 autonome, structuré ainsi :

- `schemaTypes/` — un fichier par type de contenu, labels et descriptions en français
- `lib/structure.ts` — structure du menu du Studio (singletons en tête, collections en dessous)
- `sanity.config.ts` / `sanity.cli.ts` — configuration du projet

Il n'est **pas** couplé au frontend Astro : il peut être développé, déployé et administré indépendamment.

Le Studio hébergé (**https://ecole-verticale.sanity.studio**) est l'éditeur de contenu de **production** — accessible de partout, sans rien lancer en local. Il ne doit **jamais** être redéployé avec le dataset `development` : le dataset du Studio hébergé est figé au moment du build, indépendamment de `sanity/.env` (qui reste sur `development` pour l'usage local, voir [§ 13](#13-dataset-de-test-development-vs-production)). Toujours forcer `production` explicitement au déploiement :

```bash
cd sanity && SANITY_STUDIO_DATASET=production npm run deploy
```

## 6. Structure du projet

```
/
├── src/
│   ├── components/
│   │   ├── layout/        Header, Footer
│   │   ├── ui/             Button, Container, Section, Badge, SanityImage, Gallery…
│   │   ├── activities/     ActivityCard, ActivityHeader, ActivityList
│   │   ├── services/       ServiceCard, ServiceHeader, ServiceDetails, ServiceList
│   │   ├── sorties/        SortieCard, SortieHeader, SortieDetails, SortieStatus, DifficultyBadge
│   │   ├── articles/       ArticleCard, ArticleHeader, ArticleContent
│   │   ├── portabletext/   Renderer Portable Text → HTML du design system
│   │   ├── seo/            JsonLd (données structurées Schema.org)
│   │   └── react/          Lightbox.tsx, SortiesCalendar.tsx, BookingForm.tsx (îlots hydratés)
│   ├── layouts/BaseLayout.astro   HTML, head SEO, Header/Footer
│   ├── pages/                     routes (voir § 7), api/ (contact, bookings, stripe)
│   ├── lib/
│   │   ├── sanity/          client.ts (lecture), serverClient.ts (écriture, API only), queries.ts, image.ts, types.ts
│   │   ├── contact/         validation.ts, provider.ts (abstraction fournisseur e-mail)
│   │   ├── booking/         validation.ts, stripe.ts, notifications.ts, types.ts (voir § 16)
│   │   ├── email.ts         envoi Resend générique (partagé contact + réservations)
│   │   ├── format.ts        formatage prix/dates
│   │   ├── seo.ts           résolution des métadonnées SEO par page
│   │   ├── calendar.ts      grille de mois (calendrier interactif)
│   │   ├── ics.ts           génération du flux iCalendar personnel (voir § 17)
│   │   └── sortie.ts        calcul des places restantes, libellés statut/niveau
│   └── styles/global.css    tokens du design system (@theme Tailwind v4)
├── sanity/                  Studio Sanity (projet indépendant, voir § 5)
├── public/
└── astro.config.ts
```

## 7. Modèle de contenu

Collections : **Activity**, **Service** (prestation), **Sortie**, **Article**.
Singletons : **Home**, **About** (qui suis-je), **SiteSettings**.

Relations : une `Service` référence une `Activity` ; une `Sortie` référence une `Activity`. `Home` référence manuellement des activités/prestations/sorties à mettre en avant (aucune sélection automatique).

Le type `Article` porte un champ **`section`** (`aventures` | `boite-a-outils`) qui détermine où il apparaît — carnets de route sous `/aventures`, ou tips/tutoriels/conseils sous `/boite-a-outils`. Un même type de contenu, deux rubriques éditoriales distinctes.

Routes publiques :

| Route                             | Source                                    |
| --------------------------------- | ----------------------------------------- |
| `/`                               | `home`                                    |
| `/qui-suis-je`                    | `about`                                   |
| `/activites`, `/activites/[slug]` | `activity`                                |
| `/prestations/[slug]`             | `service`                                 |
| `/aventures`                      | `sortie` (status `completed`) + `article` (section `aventures`) |
| `/aventures/sortie/[slug]`        | `sortie`                                  |
| `/aventures/article/[slug]`       | `article` (section `aventures`)           |
| `/boite-a-outils`, `/boite-a-outils/[slug]` | `article` (section `boite-a-outils`) |
| `/calendrier`                     | `sortie` (status `upcoming`)              |
| `/contact`                        | `siteSettings` (coordonnées)              |

Le nom **Sortie** est utilisé partout (code, Studio, CMS) — jamais "Trip". Une Sortie `upcoming` apparaît au calendrier, une Sortie `completed` apparaît dans Aventures ; c'est le **même document**, distingué par son statut. Une Sortie `cancelled` n'apparaît dans aucune liste publique mais reste accessible par son URL directe.

Les places restantes ne sont **jamais stockées** : `remainingPlaces = maxPlaces − registeredCount`, calculé dans `src/lib/sortie.ts`. `registeredCount` se met à jour manuellement dans le Studio tant qu'aucun système de réservation externe n'est branché (voir § 16).

## 8. Ajouter/modifier une prestation

1. Dans le Studio → **Prestations** → nouveau document (ou un existant).
2. Renseigner titre, activité liée (obligatoire), lieu, description, tarifs individuel/groupe (nombres seuls, sans `€` — le site formate automatiquement, ex. `120` → "À partir de 120 €").
3. Le champ **Déroulé / durées proposées** accepte du texte riche : décrire les différentes durées (ex. "2, 3 ou 4 jours") directement dedans plutôt que de créer un document par durée.
4. Ajouter une image de couverture (texte alternatif obligatoire) et une galerie si besoin.
5. Publier. La page `/prestations/[slug]` est régénérée au prochain build (voir § 12 pour le rebuild automatique).

## 9. Ajouter une sortie

1. Studio → **Sorties** → nouveau document.
2. Statut : `À venir` tant que la sortie n'a pas eu lieu, puis basculer en `Terminée` après coup (même document, pas de duplication). `Annulée` si besoin.
3. Renseigner activité, dates, lieu, niveau, nombre maximum de places.
4. `Nombre de places déjà prises` s'incrémente automatiquement à chaque réservation payée en ligne (voir § 16) ; reste aussi modifiable à la main pour des inscriptions reçues par un autre canal.
5. Cocher **Mettre en avant** pour la faire apparaître dans les sélections manuelles de la Home.
6. Pour activer la réservation en ligne sur cette sortie : cocher **Ouvrir cette sortie à la réservation en ligne** et renseigner au moins le **Tarif individuel** (voir § 16 pour le détail des champs et le flux complet). Sans ça, le site affiche "Demander des infos" à la place du bouton de réservation.
7. Une fois la sortie terminée, ajouter une galerie photo et repasser le statut en `Terminée` pour l'afficher dans Aventures.

## 10. Gestion des images

Toutes les images passent par Sanity Assets — aucune image de contenu n'est commitée dans le dépôt. Le champ `alt` est obligatoire sur chaque image (type `imageWithAlt`, voir `sanity/schemaTypes/objects/imageWithAlt.ts`).

Côté frontend, `src/lib/sanity/image.ts` centralise la génération d'URLs (`@sanity/image-url`) : `buildResponsiveImage()` génère un `srcset` sur plusieurs largeurs, `socialImageUrl()` génère le format 1200×630 pour les balises Open Graph. Le composant `SanityImage.astro` est le seul point d'entrée pour afficher une image Sanity dans une page — il gère `srcset`, `sizes`, dimensions et lazy loading (`loading="lazy"` par défaut, `"eager"` pour les images au-dessus de la ligne de flottaison).

## 11. Déploiement Vercel

1. Importer le dépôt GitHub dans Vercel (Framework preset : Astro, détecté automatiquement).
2. Renseigner les variables d'environnement listées en [§ 3](#3-variables-denvironnement) dans Vercel → Project Settings → Environment Variables.
3. Déployer. Le build (`astro build`) génère un site statique ; la seule route serveur (`/api/contact`) tourne en fonction serverless Vercel — aucune configuration `vercel.json` supplémentaire n'est nécessaire, `@astrojs/vercel` s'en charge.

### ⚠️ `robots.txt` — indexation bloquée tant qu'on est en test

`public/robots.txt` bloque actuellement **toute indexation** (`Disallow: /`) — volontaire, le déploiement Vercel actuel est une préproduction sur un domaine provisoire. `public/robots-prod.txt` contient la version à utiliser en production réelle (autorise l'indexation, sauf `/api/`, `/reservation/` et le flux de réservation). **Au moment du passage en ligne définitif**, écraser l'un par l'autre :

```bash
cp public/robots-prod.txt public/robots.txt
```

Penser aussi à mettre à jour `site` dans `astro.config.ts` (actuellement `https://www.example-escalade.fr`, un domaine placeholder) — `robots-prod.txt` référence ce même domaine pour son `Sitemap:`, à corriger en même temps.

## 12. Webhook Sanity → Vercel

Pour qu'une publication dans le Studio déclenche un nouveau build automatiquement :

1. Vercel → Project Settings → Git → **Deploy Hooks** → créer un hook (ex. "Sanity publish"), copier l'URL générée.
2. Sanity → [sanity.io/manage](https://sanity.io/manage) → votre projet → **API** → **Webhooks** → **Create webhook** :
   - URL : coller l'URL du deploy hook Vercel
   - Dataset : `production`
   - Trigger on : Create, Update, Delete
   - Filter : `_type in ["activity", "service", "sortie", "article", "home", "about", "siteSettings"] && !(_id in path("drafts.**"))`
3. Enregistrer. Chaque publication déclenche désormais : `Sanity publish → Webhook → Vercel deploy hook → astro build → nouveau site`.

Aucun polling n'est utilisé — le rebuild est entièrement piloté par événement.

### ⚠️ Ne pas oublier `!(_id in path("drafts.**"))`

Sans cette exclusion, le webhook se déclenche aussi sur les **brouillons** — Sanity enregistre automatiquement un brouillon (`drafts.xxx`) quelques secondes après chaque pause de frappe pendant l'édition, **avant même de cliquer sur "Publier"**. Sans filtre sur les brouillons, chaque session d'édition un peu longue déclenche donc un rebuild Vercel toutes les quelques dizaines de secondes, pas seulement les vraies publications — inutile et source de confusion ("pourquoi le site rebuild autant ?").

Pas de "publication groupée" native dans Sanity (chaque document a son propre cycle brouillon/publication indépendant). Pour éditer longuement sans déclencher de rebuild à chaque publication, désactiver temporairement le webhook (sanity.io/manage → API → Webhooks) le temps des modifications, puis le réactiver et déclencher un déploiement manuel une fois fini (Vercel → Deployments → Redeploy).

## 13. Dataset de test (development) vs production

Le nom du dataset n'est jamais codé en dur : il vient uniquement de `SANITY_STUDIO_DATASET` (Studio) et `PUBLIC_SANITY_DATASET` (site), voir [§ 3](#3-variables-denvironnement). Par défaut, ce dépôt n'en référence qu'un seul, `production`, utilisé à la fois par le Studio local et par le site déployé. Conséquence directe : **éditer/publier dans le Studio local édite déjà la production**, et si le webhook du [§ 12](#12-webhook-sanity--vercel) est actif, chaque publication — y compris pendant qu'on bricole du contenu de test — déclenche un rebuild du site live.

### Créer un dataset de test

1. [sanity.io/manage](https://sanity.io/manage) → votre projet → **Datasets** → **Add dataset** → nommer par ex. `development`, même visibilité privée que `production`.
2. Pointer l'environnement **local uniquement** dessus (Vercel garde `production`, ses variables d'environnement sont indépendantes des fichiers `.env` locaux) :
   - `sanity/.env` → `SANITY_STUDIO_DATASET=development`
   - `.env` (racine) → `PUBLIC_SANITY_DATASET=development`
3. Peupler avec les données de démo ([§ Données de démonstration](#données-de-démonstration)) et itérer librement — le Studio local (`http://localhost:3333`) pointe désormais sur `development`, sans aucun impact sur le site en ligne.

### ⚠️ Restreindre le webhook à `production`

Sur le webhook créé au [§ 12](#12-webhook-sanity--vercel), vérifier que son champ **Dataset** est bien fixé à `production`. Sans ça, publier dans `development` déclenche quand même un rebuild Vercel du site live.

### Promouvoir le contenu `development` → `production`

Une fois une base cohérente construite dans `development`, la migrer avec les commandes natives Sanity CLI (`npx sanity dataset …`, depuis `sanity/`) — **pas** en maintenant `import-demo-data.mjs` à jour à la main : ce script reste un générateur de données fictives de démo (voir [§ Données de démonstration](#données-de-démonstration)), pas un outil de migration de contenu réel.

```bash
cd sanity

# 1. Sauvegarde de production AVANT toute opération — indispensable, aucun
#    "undo" possible une fois l'import lancé.
npx sanity dataset export production ./backup-production-$(date +%Y%m%d).tar.gz

# 2. Export du dataset de test
npx sanity dataset export development ./development.tar.gz

# 3. Import dans production — --replace écrase silencieusement tout document
#    existant partageant le même _id, sans confirmation supplémentaire.
npx sanity dataset import ./development.tar.gz production --replace
```

**⚠️ Opérations dangereuses — à lire avant de lancer un import :**

- `--replace` écrase les documents de `production` qui partagent le même `_id` que ceux de `development` — **irréversible** sans la sauvegarde de l'étape 1. Sans `--replace`, l'import échoue simplement sur les `_id` déjà existants (comportement par défaut, plus sûr pour un essai).
- **Dès que le site est en ligne avec de vraies réservations**, ne plus jamais promouvoir les types `sortie` et `booking` depuis `development` :
  - `booking` contient les réservations réelles des visiteurs (nom, e-mail, téléphone, paiement) — un dataset de test ne doit jamais en contenir de vraies, et un import risquerait de les écraser ou de les dupliquer.
  - `sortie` porte `registeredCount`, incrémenté par le webhook Stripe à chaque paiement réel (voir [§ 16](#16-réservations-en-ligne)) — resynchroniser ce type depuis `development` **effacerait les inscriptions réelles déjà enregistrées**, même sans toucher aux documents `booking` eux-mêmes.
  - Restreindre alors l'export aux seuls types de contenu éditorial :
    ```bash
    npx sanity dataset export development ./development.tar.gz \
      --types activity,service,article,home,about,faq,siteSettings
    ```
- Avant la mise en ligne (aucune vraie réservation dans `production`), un `--replace` complet, sorties comprises, est sans risque — c'est le cas d'usage normal pour la toute première promotion du contenu.

## 14. Build production

```bash
npm install
npm run check    # TypeScript + diagnostics Astro
npm run build    # build statique + fonction serverless /api/contact
npm run preview  # sert dist/ localement pour vérification finale
```

## 15. Décisions techniques

Choix pris lorsque le cahier des charges ne tranchait pas, documentés ici plutôt que dans le code :

- **Rendu** : SSG par défaut (`output: "static"`), seule `/api/contact` est `prerender = false` — c'est la seule fonctionnalité qui exige réellement du serveur.
- **Requêtes Sanity** : appels directs `@sanity/client` au build, GROQ centralisé dans `src/lib/sanity/queries.ts` — pas de Content Layer API, inutile à cette échelle (~50 documents).
- **Portable Text** : renderer maison (`src/lib/portabletext.ts` + `PortableText.astro`), sans dépendance externe — le besoin éditorial reste simple (paragraphes, titres, listes, citations, liens, images). Le texte est toujours échappé avant réinjection HTML.
- **Lightbox galerie** : composant React maison (`src/components/react/Lightbox.tsx`, `client:idle`), pas de librairie externe.
- **Formulaire de contact** : `src/lib/contact/provider.ts` définit une interface `ContactProvider` ; par défaut les messages sont journalisés côté serveur. Pour un envoi réel, renseigner `CONTACT_EMAIL_TO` et `RESEND_API_KEY` (intégration [Resend](https://resend.com) via API REST directe, sans dépendance npm supplémentaire). Anti-spam : honeypot + délai minimum de soumission posé côté client — aucun CAPTCHA imposé.
- **Réservations** : implémentées nativement (Stripe Checkout), pas de YoPlanning — voir [§ 16](#16-réservations-en-ligne). `registeredCount` reste modifiable à la main dans le Studio pour les inscriptions reçues par un autre canal.
- **Polices** : Outfit (titres) + Inter (texte courant), auto-hébergées via `@fontsource-variable` — pas de requête vers Google Fonts.
- **Flux iCalendar** : généré à la main (`src/lib/ics.ts`), sans dépendance externe — même logique que `src/lib/calendar.ts` (besoin trop simple pour justifier une librairie). Voir [§ 17](#17-agenda-personnel-ics).
- **Lint/format** : Prettier (+ plugins Astro/Tailwind) uniquement ; pas d'ESLint ajouté pour l'instant, `astro check` couvrant déjà la vérification de types.

## 16. Réservations en ligne

Un visiteur peut réserver et payer une Sortie en ligne (Stripe Checkout), sans passer par un outil tiers (YoPlanning ou autre). Pas de backend dédié : deux routes serverless Vercel de plus (même mécanisme que `/api/contact`), Sanity comme unique base de données, Stripe pour le paiement, Resend pour les e-mails.

### Deux modes de réservation

- **Individuel** : chacun réserve sa place au **Tarif individuel**, dans la limite des places restantes.
- **Privatisation** : un groupe rachète *toutes* les places restantes au **Tarif de privatisation** (un forfait total, pas un prix par personne). Seulement proposée si `Nombre de places déjà prises` est encore à 0 — impossible de privatiser une sortie déjà partagée avec des inconnus.

Le seuil **Départ assuré** (`minParticipantsForConfirmed`) est purement informatif (badge sur la sortie) : il ne bloque pas les réservations en dessous du seuil. Gérer un seuil non atteint (rembourser, reporter) se fait à la main.

### Activer la réservation sur une sortie

Sur le document Sortie (groupe "Planning & places") : cocher **Ouvrir cette sortie à la réservation en ligne** et renseigner **Tarif individuel** (et éventuellement **Seuil de départ assuré** / **Tarif de privatisation**). Sans les deux premiers, le bouton "Réserver" n'apparaît jamais — le site affiche "Demander des infos" (vers `/contact`) à la place.

### Configuration Stripe

1. Créer un compte [Stripe](https://stripe.com) (gratuit). En mode **test**, tout est utilisable immédiatement sans vérification d'identité.
2. Récupérer la **clé secrète** (Developers → API keys) → `STRIPE_SECRET_KEY`.
3. Créer un endpoint webhook (Developers → Webhooks → Add endpoint) : URL = `https://votre-domaine/api/stripe/webhook`, événement à écouter : `checkout.session.completed`. Récupérer le **secret de signature** → `STRIPE_WEBHOOK_SECRET`.
4. En local, tester avec [Stripe CLI](https://stripe.com/docs/stripe-cli) : `stripe login` **d'abord** (sans ça, `stripe listen` écoute sur un autre compte Stripe que celui de vos clés `.env` et ne transmet jamais rien — la console reste silencieuse, sans erreur explicite), puis `stripe listen --forward-to localhost:4321/api/stripe/webhook`, carte de test `4242 4242 4242 4242`.
5. Coût : ~1,5 % + 0,25 € par paiement carte réussi (tarif standard Stripe UE), aucun abonnement ni frais fixe.

### Configuration Resend (e-mails)

Resend envoie à la fois les e-mails du formulaire de contact et ceux liés aux réservations (confirmation client + notification moniteur). Tout passe par `src/lib/email.ts` (un simple appel `fetch` vers l'API REST de Resend, sans dépendance npm).

1. Créer un compte [Resend](https://resend.com) (gratuit — 100 e-mails/jour, 3 000/mois dans la limite du plan gratuit, largement suffisant ici).
2. Récupérer une **clé API** (Dashboard → API Keys → Create API Key) → `RESEND_API_KEY` dans `.env`.
3. Renseigner `CONTACT_EMAIL_TO` avec la **vraie boîte mail du moniteur** — c'est l'adresse qui recevra les messages du formulaire de contact et les notifications de nouvelle réservation. Sans `RESEND_API_KEY` ni `CONTACT_EMAIL_TO`, les e-mails sont simplement journalisés côté serveur (aucun envoi réel) — pratique en développement, insuffisant en production.
4. **Limite importante tant qu'aucun domaine n'est vérifié** : Resend n'autorise l'envoi qu'avec l'adresse d'expéditeur "bac à sable" `onboarding@resend.dev` (codée en dur dans `src/lib/email.ts`), et seulement **vers l'adresse e-mail du compte Resend lui-même** — pas vers les vrais clients. Autrement dit, tant que l'étape 5 n'est pas faite, le module de réservation et le formulaire de contact ne peuvent pas encore envoyer de vrais e-mails à de vrais visiteurs. Concrètement, si `CONTACT_EMAIL_TO` (la boîte du moniteur) est différente de l'adresse du compte Resend, l'envoi vers `CONTACT_EMAIL_TO` échoue avec une erreur `403` (visible en local dans la console : `Échec de l'envoi via Resend (403)`) — alors que l'e-mail de confirmation client passe très bien si le client de test utilise cette même adresse de compte. C'est le comportement attendu, pas un bug : pour tester la notification moniteur avant l'étape 5, renseignez temporairement `CONTACT_EMAIL_TO` avec l'adresse de votre compte Resend.
5. **Vérifier un domaine** (à faire quand le domaine du site est prêt) : Dashboard Resend → Domains → Add Domain → renseigner le domaine (ex. `mon-domaine.fr`) → ajouter les enregistrements DNS proposés (SPF, DKIM, éventuellement DMARC) chez le registrar/hébergeur DNS → attendre la vérification (quelques minutes à quelques heures selon la propagation DNS).
6. Une fois le domaine vérifié, modifier la ligne `from:` dans [`src/lib/email.ts`](src/lib/email.ts) (actuellement `"Site escalade <onboarding@resend.dev>"`) pour utiliser une adresse du domaine vérifié, par exemple `"Site escalade <contact@mon-domaine.fr>"`. C'est le seul changement de code nécessaire — tout le reste (formulaire de contact, e-mails de réservation) fonctionne déjà sans modification.
7. **Template anglais (site bilingue, voir § 18)** : l'e-mail de confirmation client utilise le template Resend `booking-confirmation` (Dashboard → Templates). Pour une confirmation en anglais aux visiteurs `/en/...`, créer un second template nommé exactement **`booking-confirmation-en`**, avec le même jeu de variables (`first_name`, `activity_title`, `activity_name`, `activity_location`, `activity_period`, `activity_participants`, `activity_price`, `total_price`, `booking_reference`, `company_name`, `company_address`, `guide_name`, `guide_phone`) traduit en anglais. Tant qu'il n'existe pas, `src/lib/booking/notifications.ts` retombe automatiquement sur le template français plutôt que d'échouer silencieusement (voir le `try/catch` du fichier) — donc rien ne casse en attendant, mais les clients anglophones reçoivent une confirmation en français jusqu'à ce que le template soit créé.

### Rebuild après paiement

Le webhook (`src/pages/api/stripe/webhook.ts`) incrémente `registeredCount` de façon atomique dans Sanity, puis déclenche le **Deploy Hook Vercel** (`VERCEL_DEPLOY_HOOK_URL`, voir § 12) pour republier le site avec les places à jour. Le nombre de places affiché sur le site statique se met donc à jour après un rebuild (~1–2 min), pas instantanément — cohérent avec le choix SSG du projet.

### Dataset Sanity privé

Le dataset contient désormais des données personnelles de réservation (noms, e-mails, téléphones). Il doit donc être **privé** (sanity.io/manage → votre projet → Datasets → visibilité), avec `SANITY_API_READ_TOKEN` renseigné pour que le build puisse quand même tout lire. **Ce n'est pas une fonctionnalité payante** — le choix public/privé est disponible sur le plan gratuit de Sanity ; seuls le volume (requêtes/mois, utilisateurs du Studio) sont limités par les paliers payants, largement suffisants ici (~20 sorties/an).

### Suivre les réservations

- **Sanity Studio** : ouvrir une Sortie propose un sous-menu **Réservations** avec la liste de celles qui s'y rattachent (qui, combien de personnes, statut). La liste globale **Réservations** (menu principal) donne une vue transverse, triée par date.
- **Dashboard Stripe** : historique des paiements, montants, remboursement en un clic, reçus automatiques — rien à développer pour ça.

### Limites assumées (v1)

Pas d'auto-remboursement/annulation en self-service (se fait à la main : remboursement dans Stripe, statut mis à jour dans le Studio) ; pas d'acompte (paiement intégral uniquement) ; un seul contact par réservation (nom/e-mail/téléphone) plutôt qu'un e-mail par participant.

## 17. Agenda personnel (.ics)

Le site expose un flux iCalendar, pensé pour un usage **personnel** (pas pour les clients) : s'abonner dedans depuis son propre agenda fait apparaître automatiquement toutes les sorties "à venir" (titre, lieu, horaires), sans ressaisie manuelle.

**URL du flux :** `https://<domaine>/calendrier.ics`

- Ne contient que les sorties de statut `À venir` — une sortie qui passe en `Terminée` ou `Annulée` disparaît du flux à la prochaine resynchronisation.
- Horaires fixes : chaque sortie apparaît de **8h à 19h, heure de Paris** (pas les horaires bruts stockés dans Sanity, souvent arbitraires) ; pour une sortie sur plusieurs jours, du jour de début 8h au jour de fin 19h.
- Route serveur (`prerender = false`) plutôt que statique, contrairement au reste du site — nécessaire pour vérifier le jeton `?key=` à la requête (voir ci-dessous). Sans ce contrôle, le flux resterait à jour à chaque republication du site (webhook Sanity → Vercel, voir [§ 12](#12-webhook-sanity--vercel)) exactement comme une route statique.
- La fréquence à laquelle Google/Proton **re-interrogent** cette URL ne dépend pas de nous (généralement plusieurs heures) — un `X-PUBLISHED-TTL` est fourni en indication, mais pas toujours respecté par les clients calendrier.

**S'abonner (Google Agenda) :** Autres agendas → **+** → "À partir d'une URL" → coller l'URL du flux.

**S'abonner (Proton Calendar) :** Paramètres → Agendas → agendas abonnés → "Ajouter un agenda" → "Abonnement par URL" → coller l'URL du flux.

### Participants (optionnel, données personnelles)

Renseigner `CALENDAR_FEED_SECRET` (une longue chaîne aléatoire) active l'inclusion, dans la description de chaque événement, de la liste des participants (prénom, nom, téléphone) des réservations **payées** de cette sortie — pratique pour avoir les coordonnées sous la main sans ouvrir le Studio.

**⚠️ Ce sont des données personnelles de vos clients.** Sans `CALENDAR_FEED_SECRET` configuré, le flux reste public et n'inclut jamais les participants — comportement par défaut, sans risque. Dès que la variable est renseignée :

- L'URL exige `?key=<valeur de CALENDAR_FEED_SECRET>` — sans elle ou avec une mauvaise valeur, `403 Forbidden` (y compris pour le contenu "public" titre/lieu : un seul flux protégé, plutôt que deux versions à maintenir).
- Réponse jamais mise en cache par un intermédiaire (`Cache-Control: private, no-store`).
- L'URL à utiliser pour l'abonnement devient donc `https://<domaine>/calendrier.ics?key=<secret>` — à garder strictement privée (elle donne accès aux coordonnées clients), et à changer (nouvelle valeur de `CALENDAR_FEED_SECRET`, puis mettre à jour l'abonnement) si jamais elle a pu fuiter.

Génération : `src/lib/ics.ts` (écrit à la main, voir [§ 15](#15-décisions-techniques)) + `src/pages/calendrier.ics.ts`.

## 18. Site bilingue (FR/EN)

**✅ Migration structurelle complète** — toutes les pages publiques ont désormais une version anglaise (`src/pages/en/...`), tout le contenu Sanity traduisible est modélisé en `{ fr, en }`, et toutes les chaînes d'interface passent par le dictionnaire `.po`. Ce qui reste hors périmètre, volontairement, est documenté ci-dessous (flux transactionnel, traduction anglaise du contenu elle-même, relecture juridique). Voir le plan détaillé conservé pour référence historique.

**Migration de contenu Sanity — dataset `development` uniquement** : les migrations de documents existants (ancien champ `string`/`array` → nouvel objet `{ fr, en }`) ne sont effectuées que dans le dataset `development`. Le dataset `production` de ce chantier n'est pas réellement en ligne (site pas encore lancé) — c'est le moniteur qui se charge lui-même de reporter les migrations vers `production` quand il le décide.

**Sélecteur de langue** : `src/components/layout/LanguagePicker.astro` (FR/EN, dans le header) construit un lien vers l'équivalent de la page courante dans l'autre langue (même chemin, préfixe changé) — fonctionne maintenant pour toutes les pages puisque chacune a sa version anglaise.

**Trois mécanismes distincts, à ne pas confondre :**

1. **Routage** — `i18n` natif d'Astro (`astro.config.ts`) : français non préfixé (`/qui-suis-je`), anglais sous `/en/...` (`/en/qui-suis-je`). Convention par dossier : une page anglaise = un fichier sous `src/pages/en/...`, identique au caractère près à son équivalent français (à l'exception des pages légales, voir plus bas) — la locale (`Astro.currentLocale`) est déterminée dynamiquement par la route, jamais codée en dur dans le fichier. Toutes les pages du site suivent maintenant ce schéma de duplication ; à factoriser dans un composant partagé si le nombre de pages continue de grandir.
2. **Chaînes d'interface** (boutons, `aria-label`, messages, y compris les messages JS du formulaire de contact injectés via `define:vars`) — fichiers `.po` (`src/i18n/fr.po`, `src/i18n/en.po`), éditables directement avec [Poedit](https://poedit.net). Lus via `src/lib/i18n.ts` (fonction `t(msgid, locale)`), importés en `?raw` (Vite) donc **inlinés au build** — aucune dépendance runtime, rien envoyé au navigateur. `t()` ne gère pas nativement les pluriels/interpolation — pour un texte avec une valeur variable (ex. "Départ assuré à partir de {count} pers."), le `msgstr` contient un jeton `{xxx}` remplacé à la main par `.replace()` côté composant (voir `service.depart_assure`, `sortie.en_attente_confirmation`, `booking.rejoindre`/`booking.privatiser`).
3. **Contenu Sanity** (titres/descriptions d'activités, biographie, Portable Text...) — chaque champ traduisible devient un objet `{ fr, en }` via les types réutilisables `sanity/schemaTypes/objects/localeString.ts` / `localeText.ts` / `localeBlockContent.ts` (français requis, anglais optionnel — ce dernier accepte aussi des images intercalées, utilisé par `article.content`). Les requêtes de `src/lib/sanity/queries.ts` concernées prennent un paramètre `locale` et projettent `coalesce(champ[$locale], champ.fr)` — **repli automatique sur le français** tant que l'anglais n'est pas saisi, pour ne jamais publier de page à moitié vide. Tous les types (`about`, `home`, `activity`, `service`, `sortie`, `article`, `faq`) et l'objet `seo` (`metaTitle`/`metaDescription`, y compris `siteSettings.defaultSeo`) sont migrés. Toutes les requêtes qui embarquent une référence vers une activité (`activityRefFragment`) ou un bloc SEO (`seoFragment`) reçoivent le paramètre `locale`, même quand le type englobant ne s'en sert pas directement ailleurs. Le script de données de démo (`sanity/scripts/import-demo-data.mjs`) écrit désormais `{ fr: "..." }` pour tous ces champs — l'anglais reste à saisir à la main après import, dans le Studio.

**Requêtes GROQ non-localisées** : deux endroits du flux de réservation interrogent `sortie`/`activity` sans passer par `queries.ts` — `src/pages/api/bookings/create.ts` (création Stripe Checkout) et `src/pages/api/stripe/webhook.ts` (confirmation post-paiement, e-mails/WhatsApp). Le **titre de la sortie** projeté y reste volontairement figé en français (`coalesce(title.fr, title)`) — c'est le nom du produit affiché sur la page Stripe Checkout et dans les e-mails, indépendant de la langue de l'interface elle-même (voir point suivant).

**Flux de réservation bilingue** (`src/lib/booking/*`, `api/bookings/create.ts`, `api/stripe/webhook.ts`) : `BookingForm.tsx` envoie la `locale` du visiteur avec le payload ; elle est validée (`resolveLocale`), stockée sur le document `booking` (champ `locale`, absent sur les réservations antérieures → traité comme `"fr"`), et réutilisée par le webhook au moment de la confirmation (asynchrone, potentiellement bien après la visite — d'où le besoin de la persister plutôt que de la déduire de la requête). Elle détermine : les messages de validation (`booking/validation.ts`, formulaire ET API), les messages d'erreur génériques de l'API, la langue de l'interface Stripe Checkout elle-même (paramètre `locale` de la session), les URL de retour (`success_url`/`cancel_url` préfixées `/en/...`), le récapitulatif affiché sous le produit sur la page de paiement, le template Resend utilisé pour l'e-mail de confirmation (voir §16 point 7 — repli automatique sur le français si le template anglais n'existe pas encore), et le message WhatsApp de confirmation envoyé au client. Le formulaire de contact (`contact/validation.ts`, route `/api/contact`) n'a pas suivi le même traitement — ses messages de validation serveur restent en français, la route ne reçoit pas la locale du visiteur.

**Formatage locale-aware** (`src/lib/format.ts`, `src/lib/sortie.ts`) : les formatteurs de prix/dates/durées/effectifs (`formatPrice`, `formatDate`, `formatGroupSize`, `formatDuration`, `formatRemainingPlaces`, `formatDaysCount`...) et les libellés (`getDifficultyLabel`, `getStatusLabel`, ex-`DIFFICULTY_LABELS`/`STATUS_LABELS`) prennent un paramètre `locale` optionnel (défaut `"fr"`, rétrocompatible). Câblé dans tous les composants `activities/*`, `services/*` et `sorties/*`, ainsi que dans les îles React `SortiesCalendar.tsx` et `BookingForm.tsx` (locale reçue en prop depuis la page Astro qui les rend, `Astro.currentLocale` n'étant pas accessible côté client — `getRelativeLocaleUrl` d'`astro:i18n` reste toutefois importable directement dans ces `.tsx`, testé et fonctionnel côté build).

**Sitemap** : `astro.config.ts` passe l'option `i18n` à `@astrojs/sitemap`, qui ajoute des balises `hreflang` FR/EN sur chaque URL de `sitemap-0.xml` (vérifié après build). `public/robots-prod.txt` disallow les variantes `/en/reservation/` et `/en/aventures/sortie/*/reserver` en plus des chemins français équivalents.

**Messages WhatsApp personnalisés** (`src/lib/whatsapp.ts`) : `buildActivityInquiryMessage` ("Demander des infos" sur une activité/prestation/sortie) et le message de confirmation envoyé après paiement (`booking/notifications.ts`) ont chacun une version anglaise, écrite directement dans le code (pas de traduction professionnelle, générée pour ce chantier) — à corriger au besoin, ce sont de simples chaînes. La notification interne envoyée au moniteur (nouvelle réservation) reste en français quelle que soit la langue du client — outil interne, précise simplement `Langue du client : Français/Anglais` pour que le moniteur sache dans quelle langue répondre.

**Ce qui reste hors périmètre, volontairement :**
- **Traduction anglaise du contenu Sanity lui-même** (activités, prestations, sorties, articles, FAQ, biographie) — la structure `{fr, en}` est prête partout, mais les champs `en` sont vides ; le site retombe sur le français en attendant, par design. Travail éditorial, pas du code.
- **Pages légales (`/cgv`, `/mentions-legales`, `/politique-de-confidentialite`)** — contrairement au reste du site, leurs versions anglaises (`src/pages/en/*.astro`) sont des **traductions de confort écrites directement dans le fichier** (pas du contenu Sanity, comme leur original français). ⚠️ **Non relues par un professionnel du droit anglophone** — le français reste explicitement la langue de référence pour tout litige (voir CGV, Article 12). Le contenu français lui-même reste un brouillon à faire valider par le SNAPEC ou un juriste avant mise en ligne, comme documenté dans le fichier depuis le début.
- **Formulaire de contact** (`/contact`, distinct du formulaire de réservation) — ses messages de validation serveur (`contact/validation.ts`) restent en français ; la route `/api/contact` ne reçoit pas la locale du visiteur. Même traitement que le formulaire de réservation possible plus tard si besoin.

**Ajouter une traduction de contenu** : dans le Studio, chaque champ concerné (ex. Biographie) affiche maintenant deux sous-champs "Français"/"English" — remplir l'anglais suffit, aucune autre manipulation.

**Ajouter une chaîne d'interface** : ajouter le même `msgid` dans `src/i18n/fr.po` **et** `src/i18n/en.po` (`msgstr` traduit dans chacun), puis `t("mon.msgid", locale)` dans le composant.

**Ajouter une nouvelle page bilingue** : dupliquer le fichier `.astro` sous `src/pages/en/...` (même contenu, la locale est déduite de la route) avec le commentaire d'en-tête habituel — voir n'importe quelle page sous `src/pages/en/` comme modèle. Pour une route dynamique (`[slug].astro`), dupliquer `getStaticPaths()` tel quel.

## Données de démonstration

Pour peupler un dataset vide avec un jeu de données fictif complet (3 activités, 10 prestations, 7 sorties dont à venir/terminées/annulée, 4 articles, singletons Home/About/SiteSettings) :

```bash
cd sanity
cp .env.example .env   # renseigner SANITY_STUDIO_PROJECT_ID + SANITY_API_WRITE_TOKEN
npm run demo:seed      # génère les visuels (ImageMagick requis) puis importe tout
```

Le script est idempotent (`_id` fixes, `createOrReplace`) : le relancer met simplement à jour le même contenu. Toutes les données sont explicitement fictives (noms, tarifs, textes marqués "à remplacer") — **aucune coordonnée, tarif ou qualification réelle n'a été inventée**, à remplacer avant mise en ligne.

Deux sorties de démo ont la réservation en ligne activée (`bookingOpen`) pour tester le flux de bout en bout : une en mode individuel uniquement, une avec privatisation également proposée (voir [§ 16](#16-réservations-en-ligne)).
