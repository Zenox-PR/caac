// Le 4 décembre, Europe/Paris est à UTC+1. Aucun calcul en heure locale.
const minuitParis = Date.parse("2026-12-04T00:00:00+01:00");

export function attendreOuverture(ouvrir, informer = () => {}) {
  let minuteur;
  let enCours = false;
  let ouvert = false;

  async function verifier() {
    if (ouvert || enCours) return;
    clearTimeout(minuteur);
    enCours = true;
    let delai = 15000;
    const controle = new AbortController();
    const limite = setTimeout(() => controle.abort(), 8000);
    try {
      const url = new URL(import.meta.url);
      url.searchParams.set("heure", Math.random().toString(36).slice(2));
      const reponse = await fetch(url, { method: "HEAD", cache: "no-store", signal: controle.signal });
      const maintenant = Date.parse(reponse.headers.get("Date"));
      if (!reponse.ok || !Number.isFinite(maintenant)) throw new Error();
      ouvert = maintenant >= minuitParis;
      if (!ouvert) {
        informer("Rendez-vous le 4 décembre.");
        delai = Math.min(minuitParis - maintenant, 86400000);
      }
    } catch {
      informer("En attente d’une connexion pour vérifier l’heure…");
    } finally {
      clearTimeout(limite);
      enCours = false;
    }
    if (ouvert) {
      window.removeEventListener("pageshow", verifier);
      window.removeEventListener("online", verifier);
      document.removeEventListener("visibilitychange", auRetour);
      ouvrir();
    } else {
      minuteur = setTimeout(verifier, delai);
    }
  }

  function auRetour() {
    if (!document.hidden) verifier();
  }
  window.addEventListener("pageshow", verifier);
  window.addEventListener("online", verifier);
  document.addEventListener("visibilitychange", auRetour);
  verifier();
}
