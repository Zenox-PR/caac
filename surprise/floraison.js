import { creerPassage } from "./passage.js";

// Les trois poses sont calées sous le calice. La tige est dessinée une seule fois
// à partir du bouton fermé pour garder les feuilles immobiles pendant l'éclosion.
const planches = {
  pivoine: {
    poses: [[0, 488, 254], [490, 942, 716], [944, 1536, 1240]],
    nom: "Pivoine",
    description: "Bouton de pivoine blanc ivoire qui s’ouvre en une pivoine rose clair."
  },
  rose: {
    poses: [[0, 486, 250], [490, 985, 731], [986, 1536, 1244]],
    nom: "Rose",
    description: "Bouton de rose rouge carmin qui s’ouvre en une rose vieux rose."
  }
};

export async function initialiserFloraison(espece, source) {
  const { poses, nom, description } = planches[espece];
  const cadre = document.querySelector(".fleur");
  cadre.classList.add("floraison");
  cadre.querySelector("img").hidden = true;
  const toile = cadre.querySelector("canvas");
  toile.hidden = false;
  toile.width = 224;
  toile.height = 280;
  const ctx = toile.getContext("2d");
  const planche = new Image();
  planche.src = source;
  try {
    await planche.decode();
  } catch {
    cadre.textContent = "La fleur n’a pas pu être chargée.";
    return;
  }

  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.className = "corolle-interactive";
  bouton.setAttribute("aria-label", nom + " · révéler les pétales au centre");
  bouton.title = description;
  cadre.append(bouton);

  const jonction = espece === "pivoine" ? 474 : 456;
  const echelle = toile.width / 600;
  const centre = toile.width / 2;
  const hauteur = Math.ceil(jonction * echelle);
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  // Le bouton et la corolle sont cadrés autour du même calice : les deux
  // couleurs peuvent cohabiter sous le pinceau sans déplacer la tige.
  const tailles = [1.35, 1.08, .98];
  const tramage = [-.375, .125, .375, -.125];
  const images = poses.map(([gauche, droite, axe], index) => {
    const pose = document.createElement("canvas");
    pose.width = toile.width;
    pose.height = hauteur;
    const g = pose.getContext("2d");
    const zoom = echelle * tailles[index];
    g.drawImage(planche, gauche, 0, droite - gauche, jonction,
      centre + (gauche - axe) * zoom, jonction * (echelle - zoom),
      (droite - gauche) * zoom, jonction * zoom);
    const pixels = g.getImageData(0, 0, pose.width, hauteur);
    for (let y = 0; y < hauteur; y++) {
      for (let x = 0; x < pose.width; x++) {
        const i = (y * pose.width + x) * 4;
        const seuil = tramage[(y % 2) * 2 + x % 2];
        for (let canal = 0; canal < 3; canal++) {
          const valeur = pixels.data[i + canal];
          pixels.data[i + canal] = 9 * Math.round(valeur / 9 + seuil);
        }
      }
    }
    // Une seconde palette sur les mêmes pixels : le pinceau agit sur la
    // couleur uniquement, jamais sur la transparence d’un pétale.
    const repos = new Uint8ClampedArray(pixels.data);
    if (index > 0) {
      for (let i = 0; i < repos.length; i += 4) {
        const [r, v, b] = [repos[i], repos[i + 1], repos[i + 2]];
        if (!repos[i + 3] || v > r || v > b * 1.3) continue;
        const lumiere = .48 * r + .36 * v + .16 * b;
        if (espece === "pivoine") {
          repos[i] = lumiere * 1.07 + 8;
          repos[i + 1] = lumiere * 1.04 + 5;
          repos[i + 2] = lumiere * .99 + 3;
        } else {
          repos[i] = r * .87;
          repos[i + 1] = v * .48;
          repos[i + 2] = b * .61;
        }
      }
    }
    return { pixels, repos };
  });

  const [gauche, droite, axe] = poses[0];
  ctx.drawImage(planche, gauche, jonction, droite - gauche, 750 - jonction,
    centre + (gauche - axe) * echelle, hauteur,
    (droite - gauche) * echelle, (750 - jonction) * echelle);
  ctx.putImageData(images[0].pixels, 0, 0);

  const sortie = ctx.createImageData(toile.width, hauteur);
  let ouverture = 0;
  const passage = creerPassage(cadre, reveiller);
  const masque = passage.masque.getContext("2d");
  let trame = 0;
  let precedent = 0;
  let clavier = false;

  function dessiner(instant) {
    trame = 0;
    const delta = Math.max(0, instant - precedent);
    if (!preference.matches && delta < 32) { reveiller(); return; }
    precedent = instant;
    const actif = passage.avancer(preference.matches);
    const empreinte = masque.getImageData(0, 0, toile.width, hauteur).data;
    // Une seule progression géométrique pour l’ensemble de la corolle.
    // Deux pixels voisins ne peuvent donc pas appartenir à deux silhouettes
    // incompatibles. Le masque conserve indépendamment la trace du geste.
    const boutonFerme = images[0].pixels.data;
    const fleurOuverte = images[2].pixels.data;
    let cible = 0;
    for (let i = 3; i < empreinte.length; i += 4) {
      if (boutonFerme[i] > 128 || (ouverture > .01 && fleurOuverte[i] > 128)) {
        cible = Math.max(cible, empreinte[i] / 255);
        if (cible === 1) break;
      }
    }
    const pas = preference.matches ? 1 : Math.min(delta, 60) / 650;
    ouverture += Math.sign(cible - ouverture) * Math.min(pas, Math.abs(cible - ouverture));
    const position = ouverture * 2;
    const etape = Math.min(1, Math.floor(position));
    const fraction = position - etape;
    const t = fraction * fraction * (3 - 2 * fraction);
    const a = images[etape], b = images[etape + 1];
    const couleurA = a.pixels.data, couleurB = b.pixels.data;
    for (let i = 0; i < sortie.data.length; i += 4) {
      const poidsA = couleurA[i + 3] * (1 - t), poidsB = couleurB[i + 3] * t;
      const alpha = poidsA + poidsB;
      const encre = empreinte[i + 3] / 255;
      for (let c = 0; c < 3; c++) {
        const j = i + c;
        const tonA = a.repos[j] + (couleurA[j] - a.repos[j]) * encre;
        const tonB = b.repos[j] + (couleurB[j] - b.repos[j]) * encre;
        sortie.data[j] = alpha ? (tonA * poidsA + tonB * poidsB) / alpha : 0;
      }
      sortie.data[i + 3] = alpha;
    }
    ctx.putImageData(sortie, 0, 0);
    if (!preference.matches && (actif || ouverture !== cible)) reveiller();
  }
  function reveiller() {
    if (!trame && !document.hidden) trame = requestAnimationFrame(dessiner);
  }
  function quitterClavier() {
    if (!clavier) return;
    clavier = false;
    bouton.setAttribute("aria-pressed", "false");
    passage.quitter();
  }
  bouton.setAttribute("aria-pressed", "false");
  bouton.addEventListener("click", e => {
    if (e.detail !== 0) return;
    if (clavier) quitterClavier();
    else {
      clavier = true;
      bouton.setAttribute("aria-pressed", "true");
      passage.tracer(.5, .37);
    }
  });
  bouton.addEventListener("blur", quitterClavier);
  preference.addEventListener("change", reveiller);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) reveiller();
  });
}
