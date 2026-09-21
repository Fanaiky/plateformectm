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

const EMAIL_CONTACT = "contact@ctimotors.mg";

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

const pdfFrame     = document.getElementById("pdfFrame");
const downloadBtn  = document.getElementById("downloadBtn");
const testDriveBtn = document.getElementById("testDriveBtn");
const rdvBtn       = document.getElementById("rdvBtn");
const noPdf        = document.getElementById("noPdf");
const ctLoader     = document.getElementById("ctLoader");

// Masque l'écran de chargement (fondu géré en CSS via .is-hidden)
function masquerLoader() {
  if (ctLoader) ctLoader.classList.add("is-hidden");
}

function nomDuPdf(url) {
  try {
    return decodeURIComponent(url.split("/").pop().split("?")[0]) || url;
  } catch (e) {
    return url;
  }
}

// Boutons "Test drive" / "Rendez-vous" -> email pré-rempli avec la marque
testDriveBtn.href = "mailto:" + EMAIL_CONTACT +
  "?subject=" + encodeURIComponent("Demande de test drive - " + nom);
rdvBtn.href = "mailto:" + EMAIL_CONTACT +
  "?subject=" + encodeURIComponent("Demande de rendez-vous - " + nom);

testDriveBtn.addEventListener("click", () => {
  window.SUIVI && SUIVI.ajouterAction("Test drive demandé - " + nom);
});
rdvBtn.addEventListener("click", () => {
  window.SUIVI && SUIVI.ajouterAction("Rendez-vous demandé - " + nom);
});

if (pdf) {
  const pdfNom = nomDuPdf(pdf);
  window.SUIVI && SUIVI.definirCatalogue(nom, pdfNom);

  // #toolbar=0&navpanes=0&scrollbar=0 : cache la barre d'outils / zoom du PDF
  pdfFrame.src = pdf + "#toolbar=0&navpanes=0&scrollbar=0&view=FitH";
  downloadBtn.href = pdf;

  // Cacher le loader dès que le PDF est chargé ; repli de sécurité au cas où
  // l'événement "load" de l'iframe ne se déclenche pas (visionneuse native).
  pdfFrame.addEventListener("load", masquerLoader);
  setTimeout(masquerLoader, 6000);

  window.SUIVI && SUIVI.ajouterAction("Catalogue " + nom + " ouvert");

  const telecharger = () => {
    const lien = document.createElement("a");
    lien.href = pdf;
    lien.download = "catalogue-" + nom + ".pdf";
    document.body.appendChild(lien);
    lien.click();
    lien.remove();
  };

  // Clic "Télécharger" : téléchargement IMMÉDIAT, e-mail de suivi en arrière-plan.
  downloadBtn.addEventListener("click", (e) => {
    e.preventDefault();
    telecharger();

    if (window.SUIVI) {
      SUIVI.definirCatalogue(nom, pdfNom);
      SUIVI.enregistrerTelechargement();
      SUIVI.ajouterAction("Catalogue " + nom + " téléchargé");
      SUIVI.envoyer("Téléchargement catalogue - " + nom);   // non bloquant
    }
  });
} else {
  // Aucun PDF fourni : on masque la zone et on affiche un message
  pdfFrame.classList.add("hidden");
  downloadBtn.classList.add("hidden");
  noPdf.classList.remove("hidden");
  masquerLoader();
}
