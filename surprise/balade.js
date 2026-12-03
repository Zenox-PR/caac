import { dessinerFeu, dureeFeu } from "./finale.js";
import { lecture } from "./poeme.js";

// Les positions décrivent la marche. Ensuite, les personnages restent côte à côte.
const balade = [
  { voix: "Rose", texte: "Hé, viens voir ! Il y a de la neige toute fraîche.", moi: .31, rose: .48 },
  { voix: "Moi", texte: "Bouge pas… Je veux voir si j’arrive à marcher pile dans tes pas.", moi: .40, rose: .62 },
  { voix: "Rose", texte: "D’accord. Mais celui-là, il va falloir le sauter !", moi: .47, rose: .74 },
  { voix: "Moi", texte: "Raté. Tu me donnes la main pour la suite ?", moi: .62, rose: .74 },
  { voix: "Rose", texte: "Viens là. On fera nos traces ensemble." },
  { voix: "Moi", texte: "Attends, Rose… Tu te souviens de la lettre que je t’ai écrite pour ton anniversaire ?" },
  { voix: "Rose", texte: "Celle où tu m’as dit de revenir le 4 décembre ? Eh bien, je suis là." },
  { voix: "Moi", texte: "J’avais gardé quelque chose à te dire pour aujourd’hui. Cette première année avec toi, c’est la plus belle chose qui me soit arrivée." },
  { voix: "Moi", texte: "Je chéris tous nos souvenirs, Rose. Des fois, j’ouvre notre galerie pour une seule photo et je finis par les regarder toutes." },
  { voix: "Moi", texte: "Et puis il y a tout ce qu’on n’a pas pris en photo. Ta main dans la mienne. Ta tête quand tu essaies de rester sérieuse et que je me mets à rire." },
  { voix: "Moi", texte: "Tu es la première personne à qui j’ai envie de raconter ma journée. Même quand il ne s’est rien passé, j’ai quand même envie d’entendre ta voix." },
  { voix: "Moi", texte: "Je suis tellement heureux d’être avec toi. Dans un an, j’ai envie qu’on revienne ici et qu’on se rappelle tout ce qu’on aura encore vécu ensemble." },
  ...lecture.map(page => ({ voix: "Moi", ...page })),
  { voix: "Moi", texte: "En attendant, garde ma main dans la tienne. Je t’aime, Rose. Joyeux premier anniversaire, mon amour." }
];

export async function initialiserBalade(source) {
  const section = document.getElementById("balade");
  const ecran = section.querySelector(".balade-ecran");
  const toile = section.querySelector(".clairiere");
  const portrait = section.querySelector(".visage");
  const voix = section.querySelector(".voix");
  const titre = section.querySelector("h2");
  const titreBalade = titre.textContent;
  const dessins = section.querySelector(".lecture-dessins");
  const paroles = section.querySelector(".paroles");
  const precedente = section.querySelector(".precedente");
  const suivante = section.querySelector(".suivante");
  const consigne = section.querySelector(".consigne");
  const annonce = section.querySelector(".annonce-finale");
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  section.style.setProperty("--repliques", balade.length);
  for (const ligne of balade) {
    const li = document.createElement("li");
    li.textContent = ligne.voix + " — " + ligne.texte;
    section.querySelector(".transcription").append(li);
  }
  // La transcription expose chaque réplique entière, même pendant la frappe.
  voix.parentElement.setAttribute("aria-hidden", "true");
  const charger = async nom => {
    const image = new Image();
    image.src = source("balade-" + nom);
    await image.decode();
    return image;
  };
  let images;
  try {
    images = await Promise.all(["clairiere", "moi", "rose"].map(charger));
  } catch {
    // Le dialogue reste lisible même si une illustration ne se charge pas.
    portrait.hidden = true;
  }
  const g = toile.getContext("2d");
  let indice = -1;
  let debutTexte = 0;
  let longueur = -1;
  let trame = 0;

  function montrerPortrait(personne) {
    if (!images) return;
    const pinceau = portrait.getContext("2d");
    pinceau.clearRect(0, 0, portrait.width, portrait.height);
    pinceau.imageSmoothingEnabled = false;
    pinceau.drawImage(images[personne], personne === 1 ? 34 : 24, 37, 135, 135, 0, 0, 56, 56);
  }

  function paysage(etape, fraction, tempsFeu) {
    const w = Math.max(180, Math.round(toile.clientWidth / 2));
    const h = Math.max(70, Math.round(toile.clientHeight / 2));
    if (toile.width !== w || toile.height !== h) { toile.width = w; toile.height = h; }
    g.imageSmoothingEnabled = false;
    if (!images) {
      g.clearRect(0, 0, w, h);
      if (tempsFeu >= 0) dessinerFeu(g, w, h, tempsFeu);
      return;
    }
    const [fond, lui, elle] = images;
    const zoom = Math.max(w / fond.width, h / fond.height);
    g.drawImage(fond, Math.round((w - fond.width * zoom) / 2), Math.round((h - fond.height * zoom) / 2),
      Math.ceil(fond.width * zoom), Math.ceil(fond.height * zoom));
    if (tempsFeu >= 0) dessinerFeu(g, w, h, tempsFeu);
    const demiEcart = h * .34 * .21 / w;
    const ensemble = { moi: .70 - demiEcart, rose: .70 + demiEcart };
    const precedentePosition = balade[etape - 1] || { moi: .14, rose: .43 };
    const avant = precedentePosition.moi === undefined ? ensemble : precedentePosition;
    const apres = balade[etape].moi === undefined ? ensemble : balade[etape];
    const t = preference.matches ? 1 : Math.min(1, fraction / .83);
    const trajet = t * t * (3 - 2 * t);
    const xMoi = avant.moi + (apres.moi - avant.moi) * trajet;
    const xRose = avant.rose + (apres.rose - avant.rose) * trajet;
    const sol = Math.round(h * .83);
    g.fillStyle = "#746ba3";
    for (let x = .14, i = 0; x < xMoi - .025; x += .027, i++) {
      g.fillRect(Math.round(w * x), sol + i % 2, 3, 1);
    }
    for (let x = .43, i = 0; x < xRose - .025; x += .03, i++) {
      g.fillRect(Math.round(w * x), sol - 3 + i % 2, 2, 1);
    }
    function personnage(sprite, x, distance, retournement, saut) {
      const marche = !preference.matches && t > .02 && t < .99 && Math.abs(distance) > .015;
      const pose = marche ? [0, 1, 0, 2][Math.floor(trajet * 15) % 4] : 0;
      const taille = Math.round(h * .34);
      const largeur = Math.round(taille * 192 / 308);
      g.save();
      g.translate(Math.round(w * x), sol);
      g.fillStyle = "#50446f80";
      g.fillRect(-Math.round(largeur * .27), -1, Math.round(largeur * .54), 2);
      if (retournement) g.scale(-1, 1);
      g.drawImage(sprite, pose * 192, 34, 192, 308, -Math.round(largeur / 2),
        -taille - saut - (pose ? 1 : 0), largeur, taille);
      g.restore();
    }
    const saut = etape === 2 && !preference.matches ? Math.round(Math.sin(Math.PI * t) * h * .12) : 0;
    personnage(elle, xRose, apres.rose - avant.rose, etape === 1 || etape === 2, saut);
    personnage(lui, xMoi, apres.moi - avant.moi, false, 0);
  }

  function afficher(maintenant) {
    trame = 0;
    const cadre = section.getBoundingClientRect();
    if (cadre.top > innerHeight || cadre.bottom < 0) return;
    const course = Math.max(1, section.offsetHeight - ecran.offsetHeight);
    const position = Math.max(0, Math.min(balade.length - .00001, -cadre.top / course * balade.length));
    const etape = Math.floor(position);
    const derniere = etape === balade.length - 1;
    const ligne = balade[etape];
    if (etape !== indice) {
      indice = etape;
      longueur = -1;
      debutTexte = maintenant;
      voix.textContent = ligne.voix;
      titre.textContent = ligne.dessin ? "La dernière ligne" : titreBalade;
      dessins.hidden = !ligne.dessin;
      toile.hidden = Boolean(ligne.dessin);
      if (ligne.dessin) {
        for (const pose of dessins.children) {
          if (!pose.hasAttribute("src")) pose.src = source("balade-" + pose.dataset.pose);
          const active = pose.dataset.pose === ligne.dessin;
          pose.classList.toggle("active", active);
          pose.setAttribute("aria-hidden", String(!active));
        }
      }
      montrerPortrait(ligne.voix === "Rose" ? 2 : 1);
      precedente.disabled = etape === 0;
      suivante.textContent = derniere ? "Revoir la balade ↺" : "Suite ↓";
      consigne.hidden = derniere;
      annonce.textContent = "";
    }
    const lettres = preference.matches ? ligne.texte.length
      : Math.min(ligne.texte.length, 1 + Math.floor((maintenant - debutTexte) / 24));
    if (longueur !== lettres) {
      paroles.textContent = ligne.texte.slice(0, lettres);
      longueur = lettres;
    }
    const tempsFeu = !derniere ? -1 : preference.matches ? dureeFeu
      : Math.min(dureeFeu, maintenant - debutTexte - ligne.texte.length * 24 - 450);
    if (!ligne.dessin) paysage(etape, position - etape, tempsFeu);
    if (tempsFeu === dureeFeu && !annonce.textContent) {
      annonce.textContent = "Le feu d’artifice illumine la clairière. Dans le ciel, « 1 AN » et un cœur rose.";
    }
    if (lettres < ligne.texte.length || (derniere && tempsFeu < dureeFeu)) demanderImage();
  }
  function demanderImage() {
    if (!trame) trame = requestAnimationFrame(afficher);
  }
  function aller(etape) {
    const course = section.offsetHeight - ecran.offsetHeight;
    const y = section.getBoundingClientRect().top + scrollY + (etape + .12) * course / balade.length;
    window.scrollTo({top: y, behavior: preference.matches ? "instant" : "smooth"});
  }
  precedente.addEventListener("click", () => aller(Math.max(0, indice - 1)));
  suivante.addEventListener("click", () => aller((indice + 1) % balade.length));
  window.addEventListener("scroll", demanderImage, { passive: true });
  window.addEventListener("resize", demanderImage);
  preference.addEventListener("change", demanderImage);
  demanderImage();
}
