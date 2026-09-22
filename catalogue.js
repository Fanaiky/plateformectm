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

const pdfFrame     = document.getElementById("pdfFrame");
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

  // Masque le loader une fois le PDF affiché, avec un filet de sécurité au cas
  // où l'événement "load" ne se déclencherait pas (PDF bloqué, réseau lent...).
  pdfFrame.addEventListener("load", masquerLoader);
  setTimeout(masquerLoader, 15000);

  // Ajuste la page à la largeur : la hauteur reste défilable verticalement.
  pdfFrame.src = pdf + "#toolbar=0&navpanes=0&scrollbar=0&view=FitH";

  window.SUIVI && SUIVI.ajouterAction("Catalogue " + nom + " ouvert");
} else {
  // Aucun PDF fourni : on masque la zone (et son loader) et on affiche un message
  pdfFrame.classList.add("hidden");
  const pdfLoader = document.getElementById("pdfLoader");
  if (pdfLoader) pdfLoader.classList.add("is-hidden");
  noPdf.classList.remove("hidden");
}
