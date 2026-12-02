// Le temps est relatif à la dernière réplique. La dernière image reste affichée.
export const dureeFeu = 5800;

const fusees = [
  { depart: 0,    x: .20, y: .31, couleur: "#ff92ba", rayon: .18 },
  { depart: 590,  x: .78, y: .19, couleur: "#ffc387", rayon: .17 },
  { depart: 1480, x: .34, y: .13, couleur: "#bcaaff", rayon: .12 },
  { depart: 2270, x: .87, y: .36, couleur: "#ff96ba", rayon: .15 },
  { depart: 3050, x: .14, y: .26, couleur: "#ffcf88", rayon: .20 },
  { depart: 3540, x: .73, y: .20, couleur: "#c5afff", rayon: .19 }
];

const inscription = [
  "00100   01110  10001",
  "01100   10001  11001",
  "00100   10001  11001",
  "00100   11111  10101",
  "00100   10001  10011",
  "00100   10001  10011",
  "01110   10001  10001"
];
const coeur = [
  "0011100011100",
  "0111110111110",
  "1111111111111",
  "1111111111111",
  "0111111111110",
  "0011111111100",
  "0001111111000",
  "0000111110000",
  "0000011100000",
  "0000001000000"
];
const borner = valeur => Math.max(0, Math.min(1, valeur));

function motif(g, grille, centre, haut, pas, couleurs) {
  const gauche = Math.round(centre - grille[0].length * pas / 2);
  const y = Math.round(haut);
  grille.forEach((ligne, rang) => {
    g.fillStyle = couleurs[Math.min(couleurs.length - 1, Math.floor(rang / grille.length * couleurs.length))];
    for (let col = 0; col < ligne.length; col++) {
      if (ligne[col] === "1") g.fillRect(gauche + col * pas, y + rang * pas, pas, pas);
    }
  });
}

function gerbe(g, w, h, fusee, temps, numero) {
  const age = temps - fusee.depart;
  if (age < 0 || age > 2180) return;
  const x = w * fusee.x, y = h * fusee.y;
  g.fillStyle = fusee.couleur;
  if (age < 530) {
    const reste = 1 - age / 530;
    for (let i = 0; i < 5; i++) {
      g.globalAlpha = (1 - i / 5) * borner(age / 110);
      g.fillRect(Math.round(x - reste * h * .06), Math.round(y + reste * reste * h * .42 + i * 2), 1, 2);
    }
    return;
  }
  const t = (age - 530) / 1650;
  const rayon = Math.min(w, h) * fusee.rayon;
  for (let i = 0; i < 28; i++) {
    const angle = i * Math.PI / 14 + numero * .46;
    const vitesse = i % 2 ? .70 : 1;
    for (let j = 0; j < 4; j++) {
      const phase = Math.max(0, t - j * .035);
      const distance = rayon * vitesse * (1 - Math.pow(1 - phase, 3));
      g.globalAlpha = (1 - t * t) * (1 - j / 4);
      g.fillStyle = j === 0 && i % 3 === 0 ? "#fff2cc" : fusee.couleur;
      g.fillRect(Math.round(x + Math.cos(angle) * distance),
        Math.round(y + Math.sin(angle) * distance + phase * phase * rayon * .47), 1, 1);
    }
  }
}

export function dessinerFeu(g, w, h, temps) {
  g.save();
  const crepuscule = g.createLinearGradient(0, 0, 0, h);
  crepuscule.addColorStop(0, "#100d29f5");
  crepuscule.addColorStop(.52, "#1a1034b8");
  crepuscule.addColorStop(1, "#16102d38");
  g.globalAlpha = borner(temps / 850);
  g.fillStyle = crepuscule;
  g.fillRect(0, 0, w, h);
  // Quelques étoiles fixes prolongent les étincelles une fois le ciel calmé.
  g.fillStyle = "#ffdab5";
  for (let i = 1; i <= 43; i++) {
    const x = Math.floor(w * ((i * .618034) % 1));
    const y = Math.floor(h * (.035 + .44 * ((i * i * .137) % 1)));
    g.globalAlpha = borner(temps / 1000) * (.35 + (i % 5) / 10);
    g.fillRect(x, y, 1, 1);
    if (i % 11 === 0) {
      g.fillRect(x - 1, y, 3, 1);
      g.fillRect(x, y - 2, 1, 5);
    }
  }
  fusees.forEach((fusee, i) => gerbe(g, w, h, fusee, temps, i));
  const pas = Math.max(1, Math.floor(Math.min(w * .47 / 20, h * .23 / 7)));
  const centre = w / 2, haut = h * .16;
  g.globalAlpha = borner((temps - 1800) / 700);
  motif(g, inscription, centre + 1, haut + Math.max(1, pas / 2), pas, ["#5e355b"]);
  motif(g, inscription, centre, haut, pas, ["#fff7d9", "#ffe4aa", "#f7ba91"]);
  const tailleCoeur = Math.max(1, Math.round(pas * .56));
  const yCoeur = haut + 7 * pas + tailleCoeur * 3;
  g.globalAlpha = borner((temps - 4330) / 700);
  motif(g, coeur, centre + 1, yCoeur + 1, tailleCoeur, ["#662d59"]);
  motif(g, coeur, centre, yCoeur, tailleCoeur, ["#ffcad6", "#ff8fb2", "#f56b9b", "#d94f83"]);
  g.restore();
}
