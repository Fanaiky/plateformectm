/* =====================================================================
   PAGE D'AFFICHAGE DU CATALOGUE PDF
   ---------------------------------------------------------------------
   URL attendue : catalogue.html?nom=Yamaha&pdf=pdf/catalogue-yamaha.pdf
   ===================================================================== */

const params = new URLSearchParams(window.location.search);

// Le PDF et le logo sont transmis via sessionStorage pour garder une URL simple
// (ex : catalogue.html?nom=Kaiyi). On garde un repli sur l'URL au cas où.
let stored = {};
try { stored = JSON.parse(sessionStorage.getItem("catalogue") || "{}"); } catch (e) {}

const nom  = params.get("nom") || stored.nom || "Marque";
const pdf  = stored.pdf  || params.get("pdf");
const logo = stored.logo || params.get("logo");

// Logo de la marque (image seule, sans texte)
const brandLogo = document.getElementById("brandLogo");
brandLogo.alt = nom;
if (logo) {
  brandLogo.src = logo;
  if (nom === "Polaris") {
    brandLogo.dataset.themeLogoLight = "images/Images myctmotors/Images myctmotors/Polaris noir.webp";
    brandLogo.dataset.themeLogoDark = "images/Images myctmotors/Images myctmotors/Polaris.webp";
  } else if (nom === "Toyomax") {
    brandLogo.dataset.themeLogoLight = "images/Images myctmotors/Images myctmotors/Toyomax.webp";
    brandLogo.dataset.themeLogoDark = "images/Images myctmotors/Images myctmotors/Toyomax blanxc.webp";
  } else if (nom === "Kawasaki") {
    brandLogo.dataset.themeLogoLight = "images/Images myctmotors/Images myctmotors/Kawasaki. fond blancwebp.webp";
    brandLogo.dataset.themeLogoDark = "images/Images myctmotors/Images myctmotors/Kawasaki.webp";
  } else if (nom === "Horwin") {
    brandLogo.dataset.themeLogoLight = "images/Images myctmotors/Images myctmotors/Horwin clair.webp";
    brandLogo.dataset.themeLogoDark = "images/Images myctmotors/Images myctmotors/Horwin.webp";
  } else if (nom === "Hero") {
    brandLogo.dataset.themeLogoLight = "images/Images myctmotors/Images myctmotors/Hero.webp";
    brandLogo.dataset.themeLogoDark = "images/Images myctmotors/Images myctmotors/Hero.webp";
  } else if (nom === "Piaggio") {
    brandLogo.dataset.themeLogoLight = "images/Images myctmotors/Images myctmotors/Piaggio.webp";
    brandLogo.dataset.themeLogoDark = "images/Images myctmotors/Images myctmotors/Piaggio fond blanc.webp";
  }
  brandLogo.onerror = () => { brandLogo.onerror = null; brandLogo.style.display = "none"; };
} else {
  brandLogo.style.display = "none";
}
document.title = "Catalogue " + nom;

const pdfCanvas    = document.getElementById("pdfCanvas");
const testDriveBtn = document.getElementById("testDriveBtn");
const noPdf        = document.getElementById("noPdf");

function nomDuPdf(url) {
  try {
    return decodeURIComponent(url.split("/").pop().split("?")[0]) || url;
  } catch (e) {
    return url;
  }
}

// Bouton "Test drive" -> page dédiée (véhicule transmis via sessionStorage).
testDriveBtn.href = "test-drive.html?vehicule=" + encodeURIComponent(nom);

testDriveBtn.addEventListener("click", (e) => {
  e.preventDefault();
  sessionStorage.setItem("testdrive", JSON.stringify({ vehicule: nom }));
  window.SUIVI && SUIVI.ajouterAction("Test drive demandé - " + nom);
  if (window.CTLoader) CTLoader.show("Ouverture du formulaire de test drive");
  window.location.href = testDriveBtn.href;
});

if (pdf) {
  const pdfNom = nomDuPdf(pdf);
  window.SUIVI && SUIVI.definirCatalogue(nom, pdfNom);

  // Petit loader CT Motors dans la zone PDF, masqué une fois le PDF affiché.
  const pdfLoader = document.getElementById("pdfLoader");
  let pdfPret = false;
  const masquerLoader = () => {
    if (pdfPret) return;
    pdfPret = true;
    if (pdfLoader) pdfLoader.classList.add("is-hidden");
  };

  // Filet de sécurité : on masque le loader au bout de 15 s même si le rendu
  // n'est pas terminé (réseau lent, PDF volumineux...).
  const filet = setTimeout(masquerLoader, 15000);

  // Deux modes selon le contexte :
  //  - Servi par un serveur (http/https) : rendu PDF.js en images, donc pas
  //    de bouton "Télécharger" (protection des catalogues confidentiels).
  //  - Ouvert en local par double-clic (file://) : les navigateurs bloquent
  //    fetch()/PDF.js, on affiche donc le PDF via son chemin dans une iframe
  //    pour qu'il reste consultable sur la machine.
  if (location.protocol === "file:") {
    afficherPdfLocal(pdf, masquerLoader);
  } else {
    // On empêche le clic droit sur la zone (menu "Enregistrer l'image sous...").
    pdfCanvas.addEventListener("contextmenu", (e) => e.preventDefault());

    afficherPdf(pdf, masquerLoader).catch((err) => {
      console.error("Échec du rendu PDF :", err);
      clearTimeout(filet);
      masquerLoader();
      pdfCanvas.classList.add("hidden");
      noPdf.textContent = "Impossible d'afficher le catalogue.";
      noPdf.classList.remove("hidden");
    });
  }

  window.SUIVI && SUIVI.ajouterAction("Catalogue " + nom + " ouvert");
} else {
  // Aucun PDF fourni : on masque la zone (et son loader) et on affiche un message
  pdfCanvas.classList.add("hidden");
  const pdfLoader = document.getElementById("pdfLoader");
  if (pdfLoader) pdfLoader.classList.add("is-hidden");
  noPdf.classList.remove("hidden");
}

// ---------------------------------------------------------------------------
// Affichage local (file://) : le lecteur PDF natif via une iframe.
// C'est le seul moyen d'afficher un PDF en double-cliquant sur le HTML, car
// les navigateurs bloquent fetch()/PDF.js sur file://. Sur un serveur, on
// utilise afficherPdf() ci-dessous (protégé contre le téléchargement).
// ---------------------------------------------------------------------------
function afficherPdfLocal(url, onCharge) {
  const frame = document.createElement("iframe");
  frame.className = "pdf-frame";
  frame.title = "Catalogue PDF";
  frame.addEventListener("load", onCharge);
  frame.src = url + "#toolbar=0&navpanes=0&scrollbar=0&view=FitH";
  pdfCanvas.classList.add("pdf-canvas--native");
  pdfCanvas.appendChild(frame);
}

// ---------------------------------------------------------------------------
// Rend toutes les pages du PDF en images (canvas) via PDF.js.
// Le loader est masqué dès que la première page est visible.
// ---------------------------------------------------------------------------
async function afficherPdf(url, onPremierePage) {
  const pdfjsLib = window.pdfjsLib;
  if (!pdfjsLib) throw new Error("PDF.js non chargé");

  // Le worker tourne dans un thread séparé (rendu fluide).
  pdfjsLib.GlobalWorkerOptions.workerSrc = "vendor/pdfjs/pdf.worker.min.js";

  // On récupère nous-mêmes les octets par fetch() (requête AJAX consommée en
  // mémoire), puis on les donne à PDF.js. Le PDF n'est donc jamais chargé comme
  // un "fichier" navigable : les gestionnaires type IDM n'ont rien à intercepter.
  const reponse = await fetch(url, { credentials: "same-origin" });
  if (!reponse.ok) throw new Error("HTTP " + reponse.status);
  const octets = await reponse.arrayBuffer();

  const doc = await pdfjsLib.getDocument({ data: octets }).promise;

  // Largeur cible = largeur du conteneur ; on plafonne le zoom pour la netteté.
  const dispo = pdfCanvas.clientWidth || pdfCanvas.offsetWidth || 800;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const base = page.getViewport({ scale: 1 });
    const scale = dispo / base.width;
    const viewport = page.getViewport({ scale: scale * dpr });

    const canvas = document.createElement("canvas");
    canvas.className = "pdf-page";
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    // Affichage à la largeur du conteneur (le dpr sert juste à la netteté).
    canvas.style.width = "100%";
    canvas.style.height = "auto";

    pdfCanvas.appendChild(canvas);

    await page.render({
      canvasContext: canvas.getContext("2d"),
      viewport: viewport
    }).promise;

    if (n === 1 && typeof onPremierePage === "function") onPremierePage();
  }
}
