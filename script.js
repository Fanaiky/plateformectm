/* =====================================================================
   DONNÉES DU CATALOGUE
   ---------------------------------------------------------------------
   Pour modifier le catalogue, il suffit d'éditer la liste ci-dessous.
   - Ajouter un pôle    : ajoutez un bloc { nom: "...", marques: [...] }

   - Ajouter une marque, DEUX manières possibles :
       1) Texte simple  -> "Yamaha"   (logo par défaut, pas de catalogue)
       2) Objet complet -> {
              nom:  "Yamaha",
              logo: "images/yamaha.png",         // image dans le dossier "images/"
              pdf:  "pdf/catalogue-yamaha.pdf"    // catalogue dans le dossier "pdf/"
          }

   - Cliquer sur une carte OUVRE le PDF ; le bouton "Télécharger" enregistre le PDF.
   - Si une marque n'a pas de "pdf", la carte n'est pas cliquable (aucun bouton).
   - Si le logo est absent ou introuvable, le logo par défaut s'affiche.
   Aucune base de données, aucun enregistrement : tout est ici.
   ===================================================================== */

// Logo utilisé quand une marque n'a pas d'image propre
// const LOGO_PAR_DEFAUT = "images/Kaiyi-Logo.png";

// PDF utilisé par défaut pour TOUTES les marques (temporaire : catalogue Yamaha)
// -> quand chaque marque aura son PDF, mettez-le dans son bloc "pdf: ..."
const PDF_PAR_DEFAUT = "none";

const POLES = [
  {
    nom: "AUTO",
    marques: [
      { nom: "Kaiyi", logo: "images/Images myctmotors/Images myctmotors/Kaiyi.webp", pdf: "pdf/290908 - Catalogue - Auto - Kaiyi-V2.pdf"},
      { nom: "GWM",   logo: "images/Images myctmotors/Images myctmotors/GWM.webp",   pdf: "pdf/290908 - Catalogue - Auto - GWM.pdf"}
    ]
  },
  
  {
    nom: "MOTO",
    marques: [
      { nom: "Kawasaki",      logo: "images/Images myctmotors/Images myctmotors/Kawasaki. fond blancwebp.webp", logoDark: "images/Images myctmotors/Images myctmotors/Kawasaki.webp", pdf: "pdf/catalogue kawasaki.pdf"},
      { nom: "Royal Enfield", logo: "images/Images myctmotors/Images myctmotors/Poyal Enfield.webp", pdf: "pdf/catalogue RE.pdf"},
      { nom: "Kymco",         logo: "images/Images myctmotors/Images myctmotors/Kymco.webp",        pdf: "pdf/catalogue KYMCO.pdf"},
      { nom: "Horwin",        logo: "images/Images myctmotors/Images myctmotors/Horwin clair.webp", logoDark: "images/Images myctmotors/Images myctmotors/Horwin.webp", pdf: "pdf/catalogue HORWIN.pdf"},
      { nom: "Motomorini",    logo: "images/Images myctmotors/Images myctmotors/Motomorini.webp",   pdf: "pdf/catalogue Motomorini.pdf"},
      { nom: "Hero",          logo: "images/Images myctmotors/Images myctmotors/Hero.webp", logoDark: "images/Images myctmotors/Images myctmotors/Hero.webp", pdf: "pdf/catalogue HERO.pdf"}
    ]
  },

  {
    nom: "QUAD & SSV",
    marques: [
      { nom: "T Motor", logo: "images/Images myctmotors/Images myctmotors/Tmotor.webp",  pdf: ""},
      { nom: "Polaris", logo: "images/Images myctmotors/Images myctmotors/Polaris noir.webp", logoDark: "images/Images myctmotors/Images myctmotors/Polaris.webp", pdf: "pdf/260917 - Catalogue - POLARIS.pdf"},
      { nom: "Kymco",   logo: "images/Images myctmotors/Images myctmotors/Kymco.webp",   pdf: "pdf/catalogue KYMCO.pdf"}
    ]
  },
  {
    nom: "TRICYCLE",
    marques: [
      { nom: "Toyomax", logo: "images/Images myctmotors/Images myctmotors/Toyomax.webp", logoDark: "images/Images myctmotors/Images myctmotors/Toyomax blanxc.webp", pdf: "pdf/catalogue tricycles.pdf"},
      { nom: "Piaggio", logo: "images/Images myctmotors/Images myctmotors/Piaggio.webp", logoDark: "images/Images myctmotors/Images myctmotors/Piaggio fond blanc.webp", pdf: "pdf/catalogue tricycles.pdf"}
    ]
  }
];

/* =====================================================================
   AFFICHAGE (ne pas modifier sauf besoin)
   ===================================================================== */

// Récupération des éléments de la page
const polesContainer   = document.getElementById("polesContainer");
const brandsSection    = document.getElementById("brandsSection");
const brandsContainer  = document.getElementById("brandsContainer");
const selectedPoleTitle = document.getElementById("selectedPoleTitle");
const backButton       = document.getElementById("backButton");

// 1) Créer un bouton pour chaque pôle
POLES.forEach((pole) => {
  const bouton = document.createElement("button");
  bouton.className = "pole-button";
  bouton.textContent = pole.nom;
  bouton.addEventListener("click", () => afficherMarques(pole));
  polesContainer.appendChild(bouton);
});

// 2) Afficher les marques d'un pôle choisi
function afficherMarques(pole) {
  selectedPoleTitle.textContent = pole.nom;
  brandsContainer.innerHTML = ""; // on vide l'ancienne liste

  // Suivi : pôle consulté
  if (window.SUIVI) SUIVI.ajouterAction(pole.nom + " consulté");

  pole.marques.forEach((marque) => {
    // Une marque peut être un texte "Yamaha" OU un objet { nom, logo, pdf }
    const nomMarque  = typeof marque === "string" ? marque : marque.nom;
    const logoMarque = typeof marque === "string" ? LOGO_PAR_DEFAUT
                                                   : (marque.logo || LOGO_PAR_DEFAUT);
    // PDF de la marque : le sien s'il existe, sinon le PDF par défaut (Yamaha)
    const pdfMarque  = typeof marque === "string" ? PDF_PAR_DEFAUT
                                                  : (marque.pdf || PDF_PAR_DEFAUT);

    const carte = document.createElement("div");
    carte.className = "brand-card";

    // Logo de la marque (repli sur le logo par défaut si l'image est introuvable)
    const logo = document.createElement("img");
    logo.className = "brand-logo";
    logo.src = logoMarque;
    logo.alt = nomMarque;
    if (typeof marque === "object" && marque.logoDark) {
      logo.dataset.themeLogoLight = logoMarque;
      logo.dataset.themeLogoDark = marque.logoDark;
      logo.src = document.documentElement.dataset.theme === "dark"
        ? marque.logoDark
        : logoMarque;
      document.addEventListener("ctmotors-theme-change", () => {
        logo.src = document.documentElement.dataset.theme === "dark"
          ? logo.dataset.themeLogoDark
          : logo.dataset.themeLogoLight;
      });
    }
    logo.onerror = () => { logo.onerror = null; logo.src = LOGO_PAR_DEFAUT; };

    // Nom de la marque sous le logo
    const nom = document.createElement("span");
    nom.className = "brand-name";
    nom.textContent = nomMarque;

    carte.appendChild(logo);
    carte.appendChild(nom);

    // Si la marque a un catalogue PDF : carte cliquable + bouton
    if (pdfMarque) {
      // URL simple : seulement le nom de la marque.
      // Le PDF et le logo sont transmis via sessionStorage (pas dans l'URL).
      const lienCatalogue = "catalogue.html?nom=" + encodeURIComponent(nomMarque);

      carte.classList.add("has-pdf");
      carte.title = "Voir le catalogue " + nomMarque;
      // Clic sur la carte -> suivi (marque sélectionnée) + ouvre la page PDF
      carte.addEventListener("click", () => {
        sessionStorage.setItem("catalogue", JSON.stringify({
          nom: nomMarque, pdf: pdfMarque, logo: logoMarque
        }));
        if (window.SUIVI) {
          SUIVI.enregistrerClicCatalogue(nomMarque);
          SUIVI.definirCatalogue(nomMarque, pdfMarque);
          SUIVI.ajouterAction(nomMarque + " sélectionné");
        }
        if (window.CTLoader) CTLoader.show("Ouverture du catalogue " + nomMarque);
        window.location.href = lienCatalogue;
      });
    }

    brandsContainer.appendChild(carte);
  });

  // On cache la liste des pôles et on montre les marques
  polesContainer.classList.add("hidden");
  document.querySelector(".hero").classList.add("hidden");
  brandsSection.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// 3) Bouton "Retour" : revenir à la liste des pôles
backButton.addEventListener("click", () => {
  brandsSection.classList.add("hidden");
  polesContainer.classList.remove("hidden");
  document.querySelector(".hero").classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
});
