import { initialiserLys } from "./lys.js";
import { initialiserFloraison } from "./floraison.js";
import { initialiserBalade } from "./balade.js";

export function ouvrirScene() {
  const sourceFleur = nom => "./assets/" + nom + ".webp";
  initialiserBalade(sourceFleur);
  const url = new URL(location.href);
  const anciensNoms = { diffraction: "lys", braise: "pivoine", nacre: "rose" };
  const choix = url.searchParams.get("fleur") || url.searchParams.get("lys");
  const espece = ["lys", "pivoine", "rose"].includes(choix) ? choix : (Object.hasOwn(anciensNoms, choix) ? anciensNoms[choix] : "lys");
  document.documentElement.dataset.fleur = espece;
  const menu = document.getElementById("version");
  menu.value = espece;
  menu.addEventListener("change", () => {
    url.searchParams.delete("lys");
    url.searchParams.set("fleur", menu.value);
    url.hash = "";
    location.assign(url.href);
  });

  const image = document.querySelector("#image-lys");
  if (espece === "lys") {
    image.src = sourceFleur("diffraction");
    initialiserLys(image);
  } else {
    initialiserFloraison(espece, sourceFleur(espece + "-floraison"));
  }
}
