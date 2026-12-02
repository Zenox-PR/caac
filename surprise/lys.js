import { creerRendu } from "./lumiere.js";
import { creerPassage } from "./passage.js";

export function initialiserLys(image) {
  let versionPixel;
  const fleur = image.parentElement;
  const canvas = fleur.querySelector("canvas");
  const bouton = document.querySelector(".mouvement");
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  let pause = false;
  let visible = true;
  let dessiner;
  let trame;
  let secondes = 0;
  let precedent = 0;
  const passage = creerPassage(fleur, () => {
    if (pause || preference.matches) dessiner?.(secondes, passage.avancer(true));
  });

  function animer(instant) {
    if (instant - precedent >= 32) {
      secondes += precedent ? Math.min((instant - precedent) / 1000, .1) : 0;
      precedent = instant;
      dessiner(secondes, passage.avancer(false));
    }
    trame = requestAnimationFrame(animer);
  }

  function actualiser() {
    cancelAnimationFrame(trame);
    precedent = 0;
    const immobile = pause || preference.matches || document.hidden || !visible;
    bouton.hidden = preference.matches;
    bouton.setAttribute("aria-label", pause ? "Reprendre l’animation" : "Mettre l’animation en pause");
    bouton.firstElementChild.textContent = pause ? "▷" : "Ⅱ";
    fleur.classList.toggle("pause", immobile);
    if (dessiner) {
      dessiner(secondes, passage.avancer(immobile));
      if (!immobile) trame = requestAnimationFrame(animer);
    }
  }

  function creerVersionPixel(original) {
    const planche = document.createElement("canvas");
    planche.width = 560;
    planche.height = 700;
    const ctx = planche.getContext("2d");
    ctx.drawImage(original, 0, 0, planche.width, planche.height);
    const pixels = ctx.getImageData(0, 0, planche.width, planche.height);
    // Une petite grille fournit les aplats. La texture fine du même pétale
    // conserve les nervures, le pollen et la transparence entre les étamines.
    const grille = document.createElement("canvas");
    grille.width = 140;
    grille.height = 175;
    const g = grille.getContext("2d");
    g.drawImage(original, 0, 0, grille.width, grille.height);
    const aplats = g.getImageData(0, 0, grille.width, grille.height).data;
    const palette = [[30, 7, 31], [113, 24, 53], [216, 64, 32], [255, 143, 57], [255, 223, 157]];
    const trame = [0, .5, .75, .25];
    for (let y = 0; y < planche.height; y++) {
      for (let x = 0; x < planche.width; x++) {
        const i = (y * planche.width + x) * 4;
        if (!pixels.data[i + 3]) continue;
        const colonne = Math.floor(x / 4), ligne = Math.floor(y / 4);
        const k = (ligne * grille.width + colonne) * 4;
        const relief = Math.max(pixels.data[i], pixels.data[i + 1], pixels.data[i + 2]);
        const ton = aplats[k + 3] ? Math.max(aplats[k], aplats[k + 1], aplats[k + 2]) : relief;
        const seuil = trame[(ligne % 2) * 2 + colonne % 2];
        const niveau = Math.min(1, Math.floor(ton / 255 * 16 + seuil) / 16) * 4;
        const debut = Math.min(3, Math.floor(niveau));
        const fraction = niveau - debut;
        for (let canal = 0; canal < 3; canal++) {
          pixels.data[i + canal] = palette[debut][canal] * (1 - fraction)
            + palette[debut + 1][canal] * fraction + (relief - ton) * .44;
        }
      }
    }
    ctx.putImageData(pixels, 0, 0);
    return planche;
  }

  function utiliserRepli() {
    canvas.hidden = true;
    fleur.classList.add("repli");
    const couche = document.createElement("canvas");
    couche.setAttribute("aria-hidden", "true");
    couche.width = 560;
    couche.height = 700;
    const rendu = couche.getContext("2d");
    const decoupe = document.createElement("canvas");
    decoupe.width = couche.width;
    decoupe.height = couche.height;
    const pinceau = decoupe.getContext("2d");
    const { width, height } = couche;
    dessiner = (_, changement) => {
      if (!changement) return;
      rendu.clearRect(0, 0, width, height);
      rendu.drawImage(image, 0, 0, width, height);
      rendu.globalCompositeOperation = "destination-out";
      rendu.drawImage(passage.masque, 0, 0, width, height);
      pinceau.clearRect(0, 0, width, height);
      pinceau.drawImage(versionPixel, 0, 0, width, height);
      pinceau.globalCompositeOperation = "destination-in";
      pinceau.drawImage(passage.masque, 0, 0, width, height);
      pinceau.globalCompositeOperation = "source-over";
      rendu.globalCompositeOperation = "lighter";
      rendu.drawImage(decoupe, 0, 0);
      rendu.globalCompositeOperation = "source-over";
    };
    dessiner(0, true);
    fleur.append(couche);
    image.style.opacity = "0";
  }

  async function initialiser() {
    await image.decode();
    versionPixel = creerVersionPixel(image);
    dessiner = creerRendu(canvas, image, versionPixel, 0, passage.masque);
    if (dessiner) {
      canvas.hidden = false;
      image.style.opacity = "0";
    } else {
      utiliserRepli();
    }
    actualiser();
  }
  bouton.addEventListener("click", () => { pause = !pause; actualiser(); });
  preference.addEventListener("change", actualiser);
  document.addEventListener("visibilitychange", actualiser);
  window.addEventListener("resize", actualiser);
  new IntersectionObserver(([entree]) => { visible = entree.isIntersecting; actualiser(); }).observe(fleur);
  canvas.addEventListener("webglcontextlost", () => {
    utiliserRepli();
    actualiser();
  });
  initialiser().catch(() => { fleur.classList.add("repli"); actualiser(); });
}
