import { attendreOuverture } from "./ouverture.js";

const etat = document.getElementById("etat");

attendreOuverture(async () => {
  let scene;
  try {
    scene = await import("./scene.js");
  } catch {
    etat.textContent = "Le chargement a été interrompu. Actualise la page pour réessayer.";
    return;
  }
  const chapitre = document.getElementById("anniversaire");
  document.getElementById("attente").replaceWith(chapitre.content);
  chapitre.remove();
  document.title = "Notre premier anniversaire • Rose";
  scene.ouvrirScene();
}, message => { etat.textContent = message; });
