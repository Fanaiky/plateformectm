/* =====================================================================
   PAGE DEMANDE DE TEST DRIVE
   ---------------------------------------------------------------------
   Formulaire dédié (test-drive.html).
   - Récupère : nom, prénom, téléphone, e-mail, véhicule actuel,
     véhicule souhaité, date souhaitée, créneau souhaité, commentaire.
   - Pré-remplit les coordonnées si le prospect est déjà identifié
     (données mémorisées par SUIVI lors de la connexion) et le véhicule
     consulté (transmis via sessionStorage "testdrive" ou l'URL).
   - Envoie la demande par e-mail via SUIVI.envoyerTestDrive().
   Chargé après suivi.js (voir test-drive.html).
   ===================================================================== */

(function () {
  const form = document.getElementById("tdForm");
  if (!form) return;

  const btnEnvoyer = document.getElementById("tdSubmit");
  const erreur     = document.getElementById("tdError");
  const feedback   = document.getElementById("tdFeedback");
  const titreVehicule = document.getElementById("tdVehiculeTitre");

  const champs = {
    nom:              document.getElementById("tdNom"),
    prenom:           document.getElementById("tdPrenom"),
    tel:              document.getElementById("tdTel"),
    mail:             document.getElementById("tdMail"),
    marqueActuelle:   document.getElementById("tdMarqueActuelle"),
    vehiculeActuel:   document.getElementById("tdVehiculeActuel"),
    marqueSouhaitee:  document.getElementById("tdMarqueSouhaitee"),
    vehiculeSouhaite: document.getElementById("tdVehiculeSouhaite"),
    date:             document.getElementById("tdDate"),
    creneau:          document.getElementById("tdCreneau"),
    commentaire:      document.getElementById("tdCommentaire")
  };
  const imageVehicule = document.getElementById("tdCarImage");
  const imageVehiculeDefaut = imageVehicule?.getAttribute("src") || "";
  const params = new URLSearchParams(window.location.search);
  let contexteTestDrive = {};
  try {
    contexteTestDrive = JSON.parse(sessionStorage.getItem("testdrive") || "{}");
  } catch (error) {
    console.warn("Le contexte du test drive enregistré est invalide.", error);
  }

  const mailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  // URL de l'API PHP qui enregistre la demande dans MySQL
  const API_URL = "../backend/test-drive.php";

  // Enregistre la demande en base de données. Renvoie une Promise (rejetée si échec).
  function enregistrerEnBase(infos) {
    return fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(infos),
      keepalive: true
    }).then(async (r) => {
      let data = {};
      try { data = await r.json(); } catch (e) {}
      if (!r.ok || !data.ok) {
        throw new Error(data.erreur || ("Serveur " + r.status));
      }
      return data;
    });
  }

  // Champs facultatifs (jamais bloquants)
  const FACULTATIFS = ["marqueActuelle", "vehiculeActuel", "marqueSouhaitee", "commentaire"];

  /* ---------- UTILITAIRES ---------- */

  // Date du jour au format AAAA-MM-JJ en heure LOCALE
  // (toISOString() renvoie l'heure UTC et peut décaler d'un jour)
  function dateLocaleISO() {
    const auj = new Date();
    return auj.getFullYear() + "-" +
      String(auj.getMonth() + 1).padStart(2, "0") + "-" +
      String(auj.getDate()).padStart(2, "0");
  }

  /* ---------- VÉHICULE CONSULTÉ ---------- */

  // Le véhicule souhaité arrive de la page catalogue via sessionStorage,
  // avec repli sur l'URL (?vehicule=...) puis sur le dernier catalogue suivi.
  function vehiculeConsulte() {
    const modele = params.get("modele") || contexteTestDrive.modele || "";
    if (modele) return modele;
    if (params.get("marque") || params.get("modeleRequis") === "0") return "";
    if (params.get("vehicule")) return params.get("vehicule");
    if (contexteTestDrive.vehicule) return contexteTestDrive.vehicule;
    try { return (window.SUIVI && SUIVI.charger().catalogue) || ""; } catch (e) { return ""; }
  }

  function marqueSouhaitee() {
    return params.get("marque") || contexteTestDrive.marque || "";
  }

  function modeleRequis() {
    const parametre = params.get("modeleRequis");
    if (parametre === "0") return false;
    if (parametre === "1") return true;
    return typeof contexteTestDrive.modeleRequis === "boolean"
      ? contexteTestDrive.modeleRequis
      : true;
  }

  /* ---------- PRÉ-REMPLISSAGE ---------- */

  function prefill() {
    let prospect = { nom: "", tel: "", mail: "" };
    try { prospect = (window.SUIVI && SUIVI.charger().prospect) || prospect; } catch (e) {}

    // Le formulaire de connexion enregistre "Nom et prénom" ensemble :
    // 1er mot -> nom, le reste -> prénom.
    if (prospect.nom && !champs.nom.value) {
      const mots = prospect.nom.trim().split(/\s+/);
      champs.nom.value = mots.shift() || "";
      champs.prenom.value = mots.join(" ");
    }
    if (prospect.tel  && !champs.tel.value)  champs.tel.value  = prospect.tel;
    if (prospect.mail && !champs.mail.value) champs.mail.value = prospect.mail;

    const marque = marqueSouhaitee();
    if (marque) {
      let optionMarque = [...champs.marqueSouhaitee.options].find((option) => option.value === marque);
      if (!optionMarque) {
        optionMarque = document.createElement("option");
        optionMarque.value = marque;
        optionMarque.textContent = marque;
        champs.marqueSouhaitee.appendChild(optionMarque);
      }
      champs.marqueSouhaitee.value = marque;
    }
    mettreAJourDisponibiliteBosch();

    const vehicule = vehiculeConsulte();
    const modeleExistant = params.get("modele") || contexteTestDrive.modele || vehicule;
    if (vehicule && !champs.vehiculeSouhaite.value) champs.vehiculeSouhaite.value = vehicule;
    champs.vehiculeSouhaite.required = modeleRequis();
    champs.vehiculeSouhaite.setAttribute("aria-required", String(modeleRequis()));
    if (titreVehicule) {
      titreVehicule.textContent = [marque, modeleExistant].filter(Boolean).join(" ") || "votre prochain véhicule";
    }
    if (imageVehicule) {
      imageVehicule.src = contexteTestDrive.image || imageVehiculeDefaut;
      imageVehicule.alt = modeleExistant
        ? "Véhicule " + modeleExistant
        : marque ? "Véhicule " + marque : "Véhicule CT Motors";
    }

    // Empêche de choisir une date passée (heure locale)
    champs.date.min = dateLocaleISO();
  }

  function mettreAJourDisponibiliteBosch() {
    const estBosch = champs.marqueSouhaitee.value.trim().toUpperCase() === "BOSCH";
    btnEnvoyer.disabled = estBosch;
    if (estBosch) {
      erreur.textContent = "Le test drive n’est pas disponible pour Bosch.";
      erreur.hidden = false;
    } else {
      erreur.textContent = "Merci de remplir correctement les champs obligatoires.";
      erreur.hidden = true;
    }
    return !estBosch;
  }

  /* ---------- VALIDATION ---------- */

  function champValide(cle, valeur) {
    if (cle === "mail") return mailRegex.test(valeur.trim());
    if (FACULTATIFS.includes(cle)) return true;
    if (cle === "vehiculeSouhaite" && !modeleRequis()) return true;
    return valeur.trim() !== "";
  }

  function valider() {
    let ok = true;
    Object.keys(champs).forEach((cle) => {
      const el = champs[cle];
      const valide = champValide(cle, el.value);
      el.classList.toggle("invalid", !valide);
      if (!valide) ok = false;
    });
    erreur.hidden = ok;
    return ok;
  }

  // Retire l'état d'erreur dès que l'utilisateur corrige un champ
  Object.values(champs).forEach((el) => {
    el.addEventListener("input", () => el.classList.remove("invalid"));
    el.addEventListener("change", () => el.classList.remove("invalid"));
  });
  champs.marqueSouhaitee.addEventListener("change", mettreAJourDisponibiliteBosch);

  /* ---------- SOUMISSION ---------- */

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    feedback.hidden = true;

    if (!mettreAJourDisponibiliteBosch()) return;
    if (!valider()) return;

    const marqueActuelle = champs.marqueActuelle.value.trim();
    const modeleActuel   = champs.vehiculeActuel.value.trim();

    const infos = {
      nom:              champs.nom.value.trim(),
      prenom:           champs.prenom.value.trim(),
      tel:              champs.tel.value.trim(),
      mail:             champs.mail.value.trim(),
      marqueActuelle:   marqueActuelle,
      modeleActuel:     modeleActuel,
      // marque + modèle du véhicule actuel regroupés
      vehiculeActuel:   [marqueActuelle, modeleActuel].filter(Boolean).join(" "),
      marqueSouhaitee:  champs.marqueSouhaitee.value.trim(),
      vehiculeSouhaite: champs.vehiculeSouhaite.value.trim(),
      date:             champs.date.value,
      creneau:          champs.creneau.value,
      commentaire:      champs.commentaire.value.trim()
    };

    btnEnvoyer.disabled = true;
    btnEnvoyer.classList.add("loading");

    // Mémorise les coordonnées et trace l'action
    if (window.SUIVI) {
      const nomComplet = (infos.prenom + " " + infos.nom).trim();
      const actuel = SUIVI.charger();
      SUIVI.definirProspect(
        nomComplet || actuel.prospect.nom,
        infos.tel  || actuel.prospect.tel,
        infos.mail || actuel.prospect.mail,
        actuel.prospect.secteur            // conserve le secteur existant
      );
      SUIVI.ajouterAction(
        "Test drive demandé - " +
        [infos.marqueSouhaitee, infos.vehiculeSouhaite].filter(Boolean).join(" ")
      );
    }

    const envoiEmail = (window.SUIVI && SUIVI.envoyerTestDrive)
      ? SUIVI.envoyerTestDrive(infos)
      : Promise.reject(new Error("SUIVI indisponible"));

    // Base de données + e-mail en parallèle
    Promise.allSettled([enregistrerEnBase(infos), Promise.resolve(envoiEmail)])
      .then(([bdd, email]) => {
        const bddOk   = bdd.status === "fulfilled";
        const emailOk = email.status === "fulfilled" && email.value !== false;

        if (!bddOk)   console.error("Échec de l'enregistrement en base :", bdd.reason);
        if (!emailOk) console.error("Échec de l'e-mail :", email.reason || "EmailJS non configuré");

        // Succès si au moins un des deux a fonctionné
        if (!bddOk && !emailOk) {
          const raison = bdd.reason && bdd.reason.message ? bdd.reason.message : "";
          throw new Error(raison || "Enregistrement et e-mail impossibles.");
        }
        // E-mail parti mais base de données en échec : on l'affiche au lieu de masquer
        if (!bddOk) {
          const raisonBdd = bdd.reason && bdd.reason.message ? bdd.reason.message : "erreur inconnue";
          feedback.textContent = "Votre demande a été envoyée par e-mail, mais son enregistrement en base a échoué (" + raisonBdd + ").";
          feedback.className = "td-feedback is-error";
          feedback.hidden = false;
          return;
        }
        feedback.textContent = "Votre demande de test drive a bien été envoyée. Nous vous recontacterons rapidement.";
        feedback.className = "td-feedback is-success";
        feedback.hidden = false;
        form.reset();
        prefill();
      })
      .catch((err) => {
        console.error("Échec de l'envoi du test drive :", err);
        const detail = err && err.message ? " (" + err.message + ")" : "";
        feedback.textContent = "L'envoi de la demande a échoué. Veuillez réessayer." + detail;
        feedback.className = "td-feedback is-error";
        feedback.hidden = false;
      })
      .finally(() => {
        btnEnvoyer.classList.remove("loading");
        // Réactive le bouton, sauf si la marque est Bosch
        mettreAJourDisponibiliteBosch();
      });
  });

  prefill();
})();