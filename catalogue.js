/* =====================================================================
   PAGE D'AFFICHAGE DU CATALOGUE PDF
   ---------------------------------------------------------------------
   URL attendue : catalogue.html?nom=Yamaha&pdf=pdf/catalogue-yamaha.pdf
   ===================================================================== */

const params = new URLSearchParams(window.location.search);
const nom    = params.get("nom") || "Marque";
const pdf    = params.get("pdf");

const EMAIL_CONTACT = "contact@ctimotors.mg";

// Titre de la marque
document.getElementById("brandTitle").textContent = nom;
document.title = "Catalogue " + nom;

const pdfFrame     = document.getElementById("pdfFrame");
const downloadBtn  = document.getElementById("downloadBtn");
const testDriveBtn = document.getElementById("testDriveBtn");
const rdvBtn       = document.getElementById("rdvBtn");
const noPdf        = document.getElementById("noPdf");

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
}
