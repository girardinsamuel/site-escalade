# Site — Moniteur d'escalade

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
13. [Build production](#13-build-production)
14. [Décisions techniques](#14-décisions-techniques)

---

## 1. Stack

| Domaine       | Choix                                                                                             |
| ------------- | ------------------------------------------------------------------------------------------------- |
| Frontend      | [Astro](https://astro.build) (SSG), TypeScript strict, [Tailwind CSS v4](https://tailwindcss.com) |
| Interactivité | React, uniquement pour les îlots qui en ont réellement besoin (lightbox photo)                    |
| CMS           | [Sanity](https://sanity.io) + Sanity Studio (projet séparé, dossier `/sanity`)                    |
| Hébergement   | [Vercel](https://vercel.com), déploiement statique                                                |
| Rendu         | 100 % SSG, sauf `/api/contact` (fonction serverless — seule route qui exige du serveur)           |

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
SANITY_API_READ_TOKEN=         # optionnel — uniquement pour lire du contenu en brouillon
CONTACT_EMAIL_TO=              # optionnel — voir § formulaire de contact
RESEND_API_KEY=                # optionnel — idem
```

Ces variables sont déclarées et validées dans `astro.config.ts` via `astro:env` — toute variable `PUBLIC_*` manquante et sans valeur par défaut fait échouer le build avec un message explicite (comportement volontaire : mieux vaut un échec clair qu'un site à moitié configuré déployé silencieusement).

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

Il n'est **pas** couplé au frontend Astro : il peut être développé, déployé et administré indépendamment. Pour le déployer sur `*.sanity.studio` :

```bash
cd sanity && npm run deploy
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
│   │   └── react/          Lightbox.tsx (seul composant hydraté du site)
│   ├── layouts/BaseLayout.astro   HTML, head SEO, Header/Footer
│   ├── pages/                     routes (voir § 7)
│   ├── lib/
│   │   ├── sanity/          client.ts, queries.ts (GROQ centralisé), image.ts, types.ts
│   │   ├── contact/         validation.ts, provider.ts (abstraction fournisseur e-mail)
│   │   ├── format.ts        formatage prix/dates
│   │   ├── seo.ts           résolution des métadonnées SEO par page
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

Routes publiques :

| Route                             | Source                                    |
| --------------------------------- | ----------------------------------------- |
| `/`                               | `home`                                    |
| `/qui-suis-je`                    | `about`                                   |
| `/activites`, `/activites/[slug]` | `activity`                                |
| `/prestations/[slug]`             | `service`                                 |
| `/aventures`                      | `sortie` (status `completed`) + `article` |
| `/aventures/sortie/[slug]`        | `sortie`                                  |
| `/aventures/article/[slug]`       | `article`                                 |
| `/calendrier`                     | `sortie` (status `upcoming`)              |
| `/contact`                        | `siteSettings` (coordonnées)              |

Le nom **Sortie** est utilisé partout (code, Studio, CMS) — jamais "Trip". Une Sortie `upcoming` apparaît au calendrier, une Sortie `completed` apparaît dans Aventures ; c'est le **même document**, distingué par son statut. Une Sortie `cancelled` n'apparaît dans aucune liste publique mais reste accessible par son URL directe.

Les places restantes ne sont **jamais stockées** : `remainingPlaces = maxPlaces − registeredCount`, calculé dans `src/lib/sortie.ts`. `registeredCount` se met à jour manuellement dans le Studio tant qu'aucun système de réservation externe n'est branché (voir § 14).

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
4. `Nombre de places déjà prises` se met à jour manuellement au fil des inscriptions (reçues par un canal externe au site pour l'instant — voir § 14).
5. Cocher **Mettre en avant** pour la faire apparaître dans les sélections manuelles de la Home.
6. Une fois la sortie terminée, ajouter une galerie photo et repasser le statut en `Terminée` pour l'afficher dans Aventures.

## 10. Gestion des images

Toutes les images passent par Sanity Assets — aucune image de contenu n'est commitée dans le dépôt. Le champ `alt` est obligatoire sur chaque image (type `imageWithAlt`, voir `sanity/schemaTypes/objects/imageWithAlt.ts`).

Côté frontend, `src/lib/sanity/image.ts` centralise la génération d'URLs (`@sanity/image-url`) : `buildResponsiveImage()` génère un `srcset` sur plusieurs largeurs, `socialImageUrl()` génère le format 1200×630 pour les balises Open Graph. Le composant `SanityImage.astro` est le seul point d'entrée pour afficher une image Sanity dans une page — il gère `srcset`, `sizes`, dimensions et lazy loading (`loading="lazy"` par défaut, `"eager"` pour les images au-dessus de la ligne de flottaison).

## 11. Déploiement Vercel

1. Importer le dépôt GitHub dans Vercel (Framework preset : Astro, détecté automatiquement).
2. Renseigner les variables d'environnement listées en [§ 3](#3-variables-denvironnement) dans Vercel → Project Settings → Environment Variables.
3. Déployer. Le build (`astro build`) génère un site statique ; la seule route serveur (`/api/contact`) tourne en fonction serverless Vercel — aucune configuration `vercel.json` supplémentaire n'est nécessaire, `@astrojs/vercel` s'en charge.

## 12. Webhook Sanity → Vercel

Pour qu'une publication dans le Studio déclenche un nouveau build automatiquement :

1. Vercel → Project Settings → Git → **Deploy Hooks** → créer un hook (ex. "Sanity publish"), copier l'URL générée.
2. Sanity → [sanity.io/manage](https://sanity.io/manage) → votre projet → **API** → **Webhooks** → **Create webhook** :
   - URL : coller l'URL du deploy hook Vercel
   - Dataset : `production`
   - Trigger on : Create, Update, Delete
   - Filter (optionnel, pour ne rebuild que sur les types publics) : `_type in ["activity", "service", "sortie", "article", "home", "about", "siteSettings"]`
3. Enregistrer. Chaque publication déclenche désormais : `Sanity publish → Webhook → Vercel deploy hook → astro build → nouveau site`.

Aucun polling n'est utilisé — le rebuild est entièrement piloté par événement.

## 13. Build production

```bash
npm install
npm run check    # TypeScript + diagnostics Astro
npm run build    # build statique + fonction serverless /api/contact
npm run preview  # sert dist/ localement pour vérification finale
```

## 14. Décisions techniques

Choix pris lorsque le cahier des charges ne tranchait pas, documentés ici plutôt que dans le code :

- **Rendu** : SSG par défaut (`output: "static"`), seule `/api/contact` est `prerender = false` — c'est la seule fonctionnalité qui exige réellement du serveur.
- **Requêtes Sanity** : appels directs `@sanity/client` au build, GROQ centralisé dans `src/lib/sanity/queries.ts` — pas de Content Layer API, inutile à cette échelle (~50 documents).
- **Portable Text** : renderer maison (`src/lib/portabletext.ts` + `PortableText.astro`), sans dépendance externe — le besoin éditorial reste simple (paragraphes, titres, listes, citations, liens, images). Le texte est toujours échappé avant réinjection HTML.
- **Lightbox galerie** : composant React maison (`src/components/react/Lightbox.tsx`, `client:idle`), pas de librairie externe.
- **Formulaire de contact** : `src/lib/contact/provider.ts` définit une interface `ContactProvider` ; par défaut les messages sont journalisés côté serveur. Pour un envoi réel, renseigner `CONTACT_EMAIL_TO` et `RESEND_API_KEY` (intégration [Resend](https://resend.com) via API REST directe, sans dépendance npm supplémentaire). Anti-spam : honeypot + délai minimum de soumission posé côté client — aucun CAPTCHA imposé.
- **Réservations** : hors périmètre, volontairement. `registeredCount` est géré à la main dans le Studio. Le modèle `Sortie` reste assez sobre pour qu'un outil externe (YoPlanning ou autre) puisse être branché plus tard sans migration de schéma.
- **Polices** : Fraunces (titres) + Inter (texte courant), auto-hébergées via `@fontsource-variable` — pas de requête vers Google Fonts.
- **Lint/format** : Prettier (+ plugins Astro/Tailwind) uniquement ; pas d'ESLint ajouté pour l'instant, `astro check` couvrant déjà la vérification de types.

## Données de démonstration

Pour peupler un dataset vide avec un jeu de données fictif complet (3 activités, 10 prestations, 7 sorties dont à venir/terminées/annulée, 4 articles, singletons Home/About/SiteSettings) :

```bash
cd sanity
cp .env.example .env   # renseigner SANITY_STUDIO_PROJECT_ID + SANITY_API_WRITE_TOKEN
npm run demo:seed      # génère les visuels (ImageMagick requis) puis importe tout
```

Le script est idempotent (`_id` fixes, `createOrReplace`) : le relancer met simplement à jour le même contenu. Toutes les données sont explicitement fictives (noms, tarifs, textes marqués "à remplacer") — **aucune coordonnée, tarif ou qualification réelle n'a été inventée**, à remplacer avant mise en ligne.
