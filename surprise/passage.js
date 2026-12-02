// Le masque conserve le chemin parcouru entre deux événements du pointeur.
// Ses dimensions suivent les proportions du lys pour garder une brosse ronde.
export function creerPassage(fleur, rafraichir) {
  const masque = document.createElement("canvas");
  masque.width = 224;
  masque.height = 280;
  const ctx = masque.getContext("2d");
  const rayon = 56;
  const brosse = document.createElement("canvas");
  brosse.width = brosse.height = rayon * 2;
  const pinceau = brosse.getContext("2d");
  const halo = pinceau.createRadialGradient(rayon, rayon, 0, rayon, rayon, rayon);
  halo.addColorStop(0, "white");
  halo.addColorStop(.68, "white");
  halo.addColorStop(1, "transparent");
  pinceau.fillStyle = halo;
  pinceau.fillRect(0, 0, brosse.width, brosse.height);
  let point;
  let dernierPassage = -Infinity;
  let derniereImage = performance.now();
  let encre = false;

  function marquer(x, y) {
    ctx.drawImage(brosse, x - rayon, y - rayon);
    encre = true;
  }
  function tracer(u, v) {
    const x = u * masque.width, y = v * masque.height;
    if (x < 0 || y < 0 || x > masque.width || y > masque.height) { quitter(); return; }
    if (point) {
      const pas = Math.ceil(Math.hypot(x - point.x, y - point.y) / (rayon * .35));
      for (let i = 1; i < pas; i++) {
        marquer(point.x + (x - point.x) * i / pas, point.y + (y - point.y) * i / pas);
      }
    }
    point = {x, y};
    marquer(x, y);
    dernierPassage = performance.now();
    rafraichir();
  }
  function suivre(e) {
    if (!e.isPrimary || (e.pointerType === "touch" && e.type === "pointermove" && !e.buttons)) return;
    const cadre = fleur.getBoundingClientRect();
    tracer((e.clientX - cadre.left) / cadre.width, (e.clientY - cadre.top) / cadre.height);
  }
  function quitter() {
    if (!point) return;
    point = undefined;
    dernierPassage = performance.now();
    rafraichir();
  }
  fleur.addEventListener("pointermove", suivre);
  fleur.addEventListener("pointerdown", suivre);
  fleur.addEventListener("pointerleave", quitter);
  fleur.addEventListener("pointercancel", quitter);
  fleur.addEventListener("pointerup", e => { if (e.pointerType !== "mouse") quitter(); });
  window.addEventListener("blur", quitter);
  return {
    masque,
    tracer,
    quitter,
    avancer(immobile) {
      const instant = performance.now();
      const delta = Math.min(instant - derniereImage, 2800);
      derniereImage = instant;
      if (encre || point) {
        if (immobile || instant - dernierPassage >= 2800) {
          ctx.clearRect(0, 0, masque.width, masque.height);
          encre = false;
        } else {
          ctx.globalCompositeOperation = "destination-out";
          ctx.fillStyle = "rgba(0,0,0," + (1 - Math.exp(-delta / 850)) + ")";
          ctx.fillRect(0, 0, masque.width, masque.height);
          ctx.globalCompositeOperation = "source-over";
        }
        if (point) marquer(point.x, point.y);
        return true;
      }
      return false;
    }
  };
}
