import { attendreOuverture } from "./ouverture.js";

attendreOuverture(() => {
  const date = document.getElementById("invitation-surprise");
  const lien = document.createElement("a");
  lien.id = date.id;
  lien.href = "surprise/";
  lien.textContent = date.textContent;
  date.replaceWith(lien);
});
