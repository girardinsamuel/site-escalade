#!/usr/bin/env bash
# Génère les visuels du jeu de données de démonstration (dégradés + libellé,
# clairement identifiables comme des images à remplacer — voir README
# §"Données de démonstration"). Nécessite ImageMagick (`brew install imagemagick`).
#
# Usage : ./scripts/generate-demo-images.sh [dossier_de_sortie]
# Ces images ne sont jamais commitées (elles sont uploadées vers Sanity par
# import-demo-data.mjs, puis servies depuis Sanity — voir §16 du cahier des charges).

set -euo pipefail

OUT_DIR="${1:-./demo-images}"
mkdir -p "$OUT_DIR"

if ! command -v magick >/dev/null 2>&1; then
  echo "ImageMagick (commande 'magick') est requis. Installation : brew install imagemagick" >&2
  exit 1
fi

gen() {
  local name="$1" c1="$2" c2="$3" label="$4"
  magick -size 1600x1000 gradient:"$c1"-"$c2" \
    -gravity center -font Helvetica -pointsize 42 -fill "#F7F5F1" \
    -annotate +0-20 "$label" \
    -pointsize 22 -fill "#F7F5F1CC" -annotate +0+40 "Image de démonstration — à remplacer" \
    "$OUT_DIR/$name.jpg"
}

# Activités
gen "activity-escalade-cover" "#2A464D" "#3C6068" "Escalade"
gen "activity-escalade-1" "#3C6068" "#2A464D" "Escalade"
gen "activity-grandevoie-cover" "#17181A" "#2A464D" "Grande voie"
gen "activity-grandevoie-1" "#2A464D" "#17181A" "Grande voie"
gen "activity-trad-cover" "#2A464D" "#17181A" "Trad / coinceurs"
gen "activity-trad-1" "#17181A" "#2A464D" "Trad / coinceurs"
gen "activity-viaferrata-cover" "#96592F" "#B8703F" "Via Ferrata"
gen "activity-viaferrata-1" "#B8703F" "#96592F" "Via Ferrata"
gen "activity-formationsclubs-cover" "#5C584F" "#8B877E" "Formations clubs"
gen "activity-formationsclubs-1" "#8B877E" "#5C584F" "Formations clubs"
gen "activity-escalade-texture" "#D9CBB4" "#B8A888" "Calcaire"
gen "activity-grandevoie-texture" "#A9A9A4" "#87857E" "Granit"
gen "activity-trad-texture" "#C99B6A" "#A87A4B" "Grès"
gen "activity-viaferrata-texture" "#B0A392" "#8C7E6A" "Conglomérat"

# Prestations
gen "service-petits-chats" "#3C6068" "#2A464D" "Les petits chats"
gen "service-initiation-falaise" "#2A464D" "#3C6068" "Initiation falaise"
gen "service-stage-decouverte" "#3C6068" "#1E343A" "Stage découverte falaise"
gen "service-stage-perfectionnement" "#1E343A" "#3C6068" "Stage perfectionnement falaise"
gen "service-initiation-grandevoie" "#17181A" "#2A464D" "Initiation grande voie"
gen "service-perfectionnement-trad" "#2A464D" "#17181A" "Perfectionnement trad"
gen "service-grandevoie-multi" "#17181A" "#1E343A" "Grande voie multi-longueurs"
gen "service-decouverte-viaferrata" "#B8703F" "#96592F" "Découverte via ferrata"
gen "service-viaferrata-famille" "#96592F" "#B8703F" "Via ferrata en famille"
gen "service-viaferrata-sportive" "#B8703F" "#7A481F" "Via ferrata sportive"
gen "service-formation-encadrement-club" "#5C584F" "#8B877E" "Formation encadrement club"

# Sorties
gen "sortie-presles-cover" "#3C6068" "#2A464D" "Presles"
gen "sortie-verdon-cover" "#2A464D" "#3C6068" "Gorges du Verdon"
gen "sortie-chartreuse-cover" "#1E343A" "#2A464D" "Chartreuse"
gen "sortie-ecrins-cover" "#3C6068" "#1E343A" "Écrins"
gen "sortie-ecrins-1" "#1E343A" "#3C6068" "Écrins"
gen "sortie-buoux-cover" "#2A464D" "#3C6068" "Buoux"
gen "sortie-buoux-1" "#3C6068" "#2A464D" "Buoux"
gen "sortie-ceuse-cover" "#3C6068" "#2A464D" "Céüse"
gen "sortie-ceuse-1" "#2A464D" "#3C6068" "Céüse"
gen "sortie-annecy-cover" "#96592F" "#7A481F" "Annecy"

# Articles
gen "article-1" "#8B877E" "#5C584F" "Bien choisir son premier baudrier"
gen "article-2" "#5C584F" "#3C6068" "Carnet de sortie — Écrins"
gen "article-3" "#3C6068" "#8B877E" "Grimper en automne"
gen "article-4" "#8B877E" "#2A464D" "Préparer sa première via ferrata"
gen "article-noeud-huit" "#2A464D" "#5C584F" "Le nœud en huit"
gen "article-verification-partenaire" "#5C584F" "#2A464D" "Vérification partenaire"

# Home + About
gen "home-hero" "#17181A" "#3C6068" "Moniteur d'escalade"
gen "about-portrait" "#2A464D" "#3C6068" "Portrait"
gen "about-1" "#3C6068" "#2A464D" "En falaise"
gen "about-2" "#2A464D" "#1E343A" "En montagne"

echo "✓ Images générées dans $OUT_DIR"
