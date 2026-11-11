(function () {
  const params = new URLSearchParams(window.location.search);
  const nomMarque = params.get("marque") || "";
  const nomPole = params.get("pole") || "";
  const titre = document.getElementById("modelPageTitle");
  const description = document.getElementById("modelPageDescription");
  const grid = document.getElementById("modelsGrid");
  const back = document.getElementById("backToBrands");

  if (nomPole) {
    back.href = "liste-pole.html?pole=" + encodeURIComponent(nomPole);
  }

  function lireSelectionEnregistree() {
    try {
      const selection = JSON.parse(sessionStorage.getItem("modelesSelection") || "{}");
      return selection.marque === nomMarque && selection.pole === nomPole ? selection : null;
    } catch (error) {
      console.warn("Les informations de modèles enregistrées sont invalides.", error);
      return null;
    }
  }

  function afficherMessage(texte, erreur = false) {
    grid.replaceChildren();
    const message = document.createElement("p");
    message.className = "model-page__status";
    message.textContent = texte;
    if (erreur) message.setAttribute("role", "alert");
    grid.appendChild(message);
  }

  function ouvrirTestDrive(marque, modele) {
    if (marque.nom.trim().toUpperCase() === "BOSCH") return;
    const imageMarque = marque.imageReference || marque.logo || "";
    const contexte = {
      marque: marque.nom,
      modele: modele?.nom || "",
      image: modele?.image || imageMarque,
      modeleRequis: Boolean(modele),
      vehicule: modele?.nom || ""
    };
    sessionStorage.setItem("testdrive", JSON.stringify(contexte));
    if (window.SUIVI) {
      SUIVI.ajouterAction(
        "Test drive demandé - " +
        [contexte.marque, contexte.modele].filter(Boolean).join(" ")
      );
    }
    if (window.CTLoader) CTLoader.show("Ouverture du formulaire de test drive");

    const destination = new URLSearchParams({
      marque: contexte.marque,
      modeleRequis: contexte.modeleRequis ? "1" : "0"
    });
    if (contexte.modele) destination.set("modele", contexte.modele);
    window.location.href = "test-drive.html?" + destination.toString();
  }

  function creerCarteModele(modele, marque) {
    const carte = document.createElement("article");
    carte.className = "brand-card model-page__card";

    const sourceImage = modele.image || marque.imageReference || marque.logo || "";
    if (sourceImage) {
      const image = document.createElement("img");
      image.className = "brand-card__background";
      image.src = sourceImage;
      image.alt = "";
      image.setAttribute("aria-hidden", "true");
      image.onerror = () => {
        image.remove();
        carte.classList.remove("brand-card--has-background");
      };
      carte.classList.add("brand-card--has-background");
      carte.appendChild(image);
    } else {
      carte.classList.add("model-page__card--no-image");
    }

    const contenu = document.createElement("div");
    contenu.className = "model-page__card-content";
    const nom = document.createElement("h2");
    nom.className = "brand-model__name";
    nom.textContent = modele.nom;
    contenu.appendChild(nom);

    if (modele.description) {
      const texte = document.createElement("p");
      texte.className = "brand-model__description";
      texte.textContent = modele.description;
      contenu.appendChild(texte);
    }
    carte.appendChild(contenu);

    const action = document.createElement("button");
    action.type = "button";
    action.className = "brand-card__cta";
    if (marque.nom.trim().toUpperCase() === "BOSCH") {
      action.textContent = "Test drive indisponible";
      action.disabled = true;
      action.title = "Le test drive n’est pas disponible pour Bosch.";
      action.setAttribute("aria-label", "Test drive indisponible pour Bosch");
    } else {
      action.textContent = "Réserver un test drive";
      action.addEventListener("click", () => ouvrirTestDrive(marque, modele));
    }
    carte.appendChild(action);
    return carte;
  }

  function afficherModeles(marque) {
    marque.nom = marque.nom || marque.marque;
    titre.textContent = "Modèles " + marque.nom;
    description.textContent = marque.description || "Choisissez un modèle pour demander un test drive.";
    document.title = "Modèles " + marque.nom + " - CT Motors";
    grid.replaceChildren();

    const types = Array.isArray(marque.types) ? marque.types : [];
    if (types.length === 0) {
      afficherMessage("Aucun modèle n’est renseigné pour cette marque.");
      return;
    }

    types.forEach((modele) => {
      if (!modele || typeof modele.nom !== "string" || modele.nom.trim() === "") return;
      grid.appendChild(creerCarteModele(modele, marque));
    });
    if (!grid.children.length) afficherMessage("Aucun modèle valide n’est disponible pour cette marque.");
  }

  async function chargerMarque() {
    if (!nomMarque) {
      afficherMessage("La marque demandée est introuvable. Revenez à la liste des marques.", true);
      return;
    }

    const selection = lireSelectionEnregistree();
    if (selection) {
      afficherModeles(selection);
      return;
    }

    try {
      const response = await fetch("../backend/catalogues-api.php", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Erreur HTTP " + response.status);
      const poles = Array.isArray(data.poles) ? data.poles : [];
      const pole = poles.find((item) => !nomPole || item.nom === nomPole);
      const marque = pole?.marques?.find((item) => item.nom === nomMarque);
      if (!marque) {
        afficherMessage("Cette marque n’est plus disponible. Revenez à la liste des marques.", true);
        return;
      }
      afficherModeles({ ...marque, pole: pole.nom });
    } catch (error) {
      console.error("Impossible de charger les modèles :", error);
      afficherMessage("Impossible de charger les modèles. " + error.message, true);
    }
  }

  chargerMarque();
})();
