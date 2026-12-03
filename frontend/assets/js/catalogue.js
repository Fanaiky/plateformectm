if (document.body.classList.contains("catalogue-page")) {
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

const nom = params.get("nom") || stored.nom || "Marque";
const storedCatalogue = stored.nom === nom ? stored : {};
const pole = params.get("pole") || storedCatalogue.pole;
const pdf = params.get("pdf") || storedCatalogue.pdf;
const logo = params.get("logo") || storedCatalogue.logo;
const logoDark = params.get("logoDark") || storedCatalogue.logoDark;
const description = storedCatalogue.description || "";
const imageReference = storedCatalogue.imageReference || "";

// Logo de la marque (image seule, sans texte)
const brandLogo = document.getElementById("brandLogo");
brandLogo.alt = nom;
if (imageReference) {
  const showcase = document.querySelector(".brand-showcase");
  const image = document.createElement("img");
  image.className = "brand-showcase__background";
  image.src = imageReference;
  image.alt = "";
  image.setAttribute("aria-hidden", "true");
  image.onerror = () => {
    image.remove();
    showcase.classList.remove("brand-showcase--has-background");
  };
  showcase.classList.add("brand-showcase--has-background");
  showcase.prepend(image);
}
if (logo) {
  brandLogo.src = logo;
  if (logoDark) {
    brandLogo.dataset.themeLogoLight = logo;
    brandLogo.dataset.themeLogoDark = logoDark;
  }
  brandLogo.onerror = () => { brandLogo.onerror = null; brandLogo.style.display = "none"; };
} else {
  brandLogo.style.display = "none";
}
document.title = "Catalogue " + nom;
const catalogueDescription = document.getElementById("catalogueDescription");
if (description) {
  catalogueDescription.textContent = description;
  catalogueDescription.classList.remove("hidden");
}

const pdfCanvas    = document.getElementById("pdfCanvas");
const testDriveBtn = document.getElementById("testDriveBtn");
const noPdf        = document.getElementById("noPdf");
const downloadPdf  = document.getElementById("downloadPdf");
const retourCatalogue = document.querySelector(".viewer-head .back-button");
if (pole && retourCatalogue) {
  retourCatalogue.href = "liste-pole.html?pole=" + encodeURIComponent(pole);
}

function nomDuPdf(url) {
  try {
    return decodeURIComponent(url.split("/").pop().split("?")[0]) || url;
  } catch (e) {
    return url;
  }
}

// Bouton "Test drive" -> page dédiée (véhicule transmis via sessionStorage).
const isBosch = nom.trim().toUpperCase() === "BOSCH";

const testDriveParams = new URLSearchParams({
  marque: nom,
  modeleRequis: "0"
});
testDriveBtn.href = "test-drive.html?" + testDriveParams.toString();

if (isBosch) {
  testDriveBtn.classList.add("is-disabled");
  testDriveBtn.setAttribute("aria-disabled", "true");
  testDriveBtn.title = "Le test drive n'est pas disponible pour ce catalogue.";
}

testDriveBtn.addEventListener("click", (e) => {
  if (isBosch) {
    e.preventDefault();
    return;
  }

  e.preventDefault();
  sessionStorage.setItem("testdrive", JSON.stringify({
    marque: nom,
    modele: "",
    vehicule: "",
    modeleRequis: false,
    image: imageReference || logo || ""
  }));
  window.SUIVI && SUIVI.ajouterAction("Test drive demandé - " + nom);
  if (window.CTLoader) CTLoader.show("Ouverture du formulaire de test drive");
  window.location.href = testDriveBtn.href;
});

if (pdf) {
  const pdfNom = nomDuPdf(pdf);
  window.SUIVI && SUIVI.definirCatalogue(nom, pdfNom);
  downloadPdf.href = urlPdf("download");   // repli sans JavaScript
  downloadPdf.download = nom + " - Catalogue.pdf";
  downloadPdf.classList.remove("hidden");
  initialiserTelechargement();             // limite de téléchargements (voir en bas du fichier)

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

  // En local, PDF.js ne peut pas récupérer le fichier via fetch().
  if (location.protocol === "file:") {
    afficherPdfLocal(pdf, masquerLoader);
  } else {
    // On empêche le clic droit sur la zone (menu "Enregistrer l'image sous...").
    pdfCanvas.addEventListener("contextmenu", (e) => e.preventDefault());

    afficherPdf(urlPdf("view"), masquerLoader).catch((err) => {
      console.error("Échec du rendu PDF :", err);
      clearTimeout(filet);
      if (err.status === 401) {
        window.location.href = "formulaire.html";
        return;
      }
      pdfCanvas.replaceChildren();
      noPdf.classList.add("hidden");
      afficherPdfLocal(urlPdf("view"), masquerLoader);
    });
  }

  window.SUIVI && SUIVI.ajouterAction("Catalogue " + nom + " ouvert");
  if (window.CTTrackEvent) window.CTTrackEvent("catalogue_view", nom);
} else {
  // Aucun PDF fourni : on masque la zone (et son loader) et on affiche un message
  pdfCanvas.classList.add("hidden");
  const pdfLoader = document.getElementById("pdfLoader");
  if (pdfLoader) pdfLoader.classList.add("is-hidden");
  noPdf.classList.remove("hidden");
}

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
async function afficherPdf(url, onPremierePage, conteneur = pdfCanvas) {
  const pdfjsLib = window.pdfjsLib;
  if (!pdfjsLib) throw new Error("PDF.js non chargé");

  // Le worker tourne dans un thread séparé (rendu fluide).
  pdfjsLib.GlobalWorkerOptions.workerSrc = "assets/vendor/pdfjs/pdf.worker.min.js";

  const doc = await pdfjsLib.getDocument({
    url,
    withCredentials: true,
    disableStream: true,
    disableAutoFetch: true
  }).promise;

  // Largeur cible = largeur du conteneur ; on plafonne le zoom pour la netteté.
  const dispo = conteneur.clientWidth || conteneur.offsetWidth || 800;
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

    conteneur.appendChild(canvas);

    await page.render({
      canvasContext: canvas.getContext("2d"),
      viewport: viewport
    }).promise;

    if (n === 1 && typeof onPremierePage === "function") onPremierePage();
  }
}


// ---------------------------------------------------------------------------
// LIMITE DE TÉLÉCHARGEMENTS (comptée par personne dans la base de données)
// Le PDF n'est plus accessible directement : tout passe par pdf.php, qui
// vérifie la connexion et le quota avant d'envoyer le fichier.
// ---------------------------------------------------------------------------

function urlPdf(mode) {
  return "../backend/pdf.php?mode=" + mode + "&f=" + encodeURIComponent(nomDuPdf(pdf));
}

// Petit message temporaire en bas de l'écran
function afficherMessage(texte, erreur) {
  const boite = document.createElement("div");
  boite.setAttribute("role", "status");
  boite.textContent = texte;
  boite.style.cssText =
    "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9999;" +
    "max-width:90vw;padding:12px 18px;border-radius:8px;color:#fff;font-size:15px;" +
    "box-shadow:0 4px 14px rgba(0,0,0,.25);background:" + (erreur ? "#c0392b" : "#2e7d32");
  document.body.appendChild(boite);
  setTimeout(() => boite.remove(), 6000);
}

// Texte du bouton selon le nombre de téléchargements restants
function majBoutonTelechargement(restant, limite) {
  const epuise = restant <= 0;
  downloadPdf.textContent = epuise
    ? "Limite atteinte : " + limite + " téléchargements au total"
    : "Télécharger le PDF (" + restant + " téléchargement" + (restant > 1 ? "s" : "") + " au total)";
  downloadPdf.style.opacity = epuise ? "0.6" : "";
  downloadPdf.style.cursor = epuise ? "not-allowed" : "";
  downloadPdf.dataset.epuise = epuise ? "1" : "";
  downloadPdf.dataset.limite = String(limite);
}

function initialiserTelechargement() {
  const actualiserQuota = () => fetch("../backend/statut.php", {
    credentials: "same-origin",
    headers: { Accept: "application/json" }
  })
    .then((r) => (r.ok ? r.json() : null))
    .then((s) => {
      if (!s || !s.success) return false;
      majBoutonTelechargement(s.restant, s.limite);
      return true;
    })
    .catch(() => false);

  actualiserQuota();

  let enCours = false;
  downloadPdf.addEventListener("click", (e) => {
    if (enCours || downloadPdf.dataset.epuise === "1") {
      e.preventDefault();
    }
    if (downloadPdf.dataset.epuise === "1") {
      afficherMessage("Vous avez atteint la limite de " + downloadPdf.dataset.limite
        + " téléchargements tous catalogues confondus. Vous pouvez toujours consulter les catalogues en ligne.", true);
      return;
    }
    if (enCours) return;

    enCours = true;
    const libelle = downloadPdf.textContent;
    downloadPdf.textContent = "Téléchargement…";
    window.SUIVI && SUIVI.ajouterAction("Téléchargement du catalogue " + nom);

    // Le navigateur télécharge directement le fichier au lieu de le mettre
    // en mémoire dans un Blob, ce qui évite les échecs sur les PDF volumineux.
    setTimeout(() => {
      enCours = false;
      actualiserQuota().then((actualise) => {
        if (!actualise) downloadPdf.textContent = libelle;
      });
    }, 1500);
  });
}



  // API partagée avec liste-pole.html : même moteur PDF.js et même endpoint protégé.
  window.CTCatalogue = {
    afficherPdf,
    urlFor(mode, nomFichier) {
      return "../backend/pdf.php?mode=" + encodeURIComponent(mode) + "&f=" + encodeURIComponent(nomFichier);
    }
  };
}

// Lecteur PDF.js partageable par les pages qui intègrent un catalogue.
// Les fichiers restent servis exclusivement par backend/pdf.php.
window.CTCatalogue = window.CTCatalogue || {};
window.CTCatalogue.urlFor = function (mode, nomFichier) {
  return "../backend/pdf.php?mode=" + encodeURIComponent(mode) + "&f=" + encodeURIComponent(nomFichier);
};
window.CTCatalogue.afficherPdf = async function (url, onPremierePage, conteneur) {
  const pdfjsLib = window.pdfjsLib;
  if (!pdfjsLib) throw new Error("PDF.js non chargé");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "assets/vendor/pdfjs/pdf.worker.min.js";
  const doc = await pdfjsLib.getDocument({
    url,
    withCredentials: true,
    disableStream: true,
    disableAutoFetch: true
  }).promise;
  const largeur = conteneur.clientWidth || conteneur.offsetWidth || 800;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  for (let numero = 1; numero <= doc.numPages; numero++) {
    const page = await doc.getPage(numero);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: (largeur / base.width) * dpr });
    const canvas = document.createElement("canvas");
    canvas.className = "pdf-page";
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    canvas.style.width = "100%";
    canvas.style.height = "auto";
    conteneur.appendChild(canvas);
    await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
    if (numero === 1 && typeof onPremierePage === "function") onPremierePage();
  }
};
