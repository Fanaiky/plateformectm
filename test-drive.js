/* =====================================================================
   DEMANDE DE TEST DRIVE
   ---------------------------------------------------------------------
   Formulaire affiché en fenêtre (modal) depuis la page catalogue.
   - Récupère : nom, prénom, téléphone, e-mail, véhicule actuel,
     véhicule souhaité, date souhaitée, créneau souhaité, commentaire.
   - Pré-remplit les coordonnées si le prospect est déjà identifié
     (données mémorisées par SUIVI lors de la connexion).
   - Associe automatiquement le véhicule consulté (window.CATALOGUE_NOM).
   - Envoie la demande par e-mail via SUIVI.envoyerTestDrive().
   Chargé après suivi.js et catalogue.js (voir catalogue.html).
   ===================================================================== */

(function () {
  const btnOuvrir = document.getElementById("testDriveBtn");
  const modal     = document.getElementById("testDriveModal");
  const form      = document.getElementById("tdForm");
  if (!btnOuvrir || !modal || !form) return;

  const btnFermer  = document.getElementById("tdClose");
  const btnAnnuler = document.getElementById("tdCancel");
  const btnEnvoyer = document.getElementById("tdSubmit");
  const erreur     = document.getElementById("tdError");
  const feedback   = document.getElementById("tdFeedback");

  const champs = {
    nom:              document.getElementById("tdNom"),
    prenom:           document.getElementById("tdPrenom"),
    tel:              document.getElementById("tdTel"),
    mail:             document.getElementById("tdMail"),
    vehiculeActuel:   document.getElementById("tdVehiculeActuel"),
    vehiculeSouhaite: document.getElementById("tdVehiculeSouhaite"),
    date:             document.getElementById("tdDate"),
    creneau:          document.getElementById("tdCreneau"),
    commentaire:      document.getElementById("tdCommentaire")
  };

  const mailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /* ---------- PRÉ-REMPLISSAGE ---------- */

  function prefill() {
    // Coordonnées du prospect déjà identifié (mémorisées à la connexion)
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

    // Véhicule consulté associé automatiquement à la demande
    if (window.CATALOGUE_NOM && !champs.vehiculeSouhaite.value) {
      champs.vehiculeSouhaite.value = window.CATALOGUE_NOM;
    }

    // Empêche de choisir une date passée
    champs.date.min = new Date().toISOString().slice(0, 10);
  }

  /* ---------- OUVERTURE / FERMETURE ---------- */

  function ouvrir(e) {
    if (e) e.preventDefault();
    prefill();
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    (champs.prenom.value ? champs.tel : champs.nom).focus();
    window.SUIVI && SUIVI.ajouterAction("Formulaire test drive ouvert - " + (window.CATALOGUE_NOM || ""));
  }

  function fermer() {
    modal.hidden = true;
    document.body.style.overflow = "";
  }

  btnOuvrir.addEventListener("click", ouvrir);
  btnFermer.addEventListener("click", fermer);
  btnAnnuler.addEventListener("click", fermer);
  modal.addEventListener("click", (e) => { if (e.target === modal) fermer(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) fermer();
  });

  /* ---------- VALIDATION ---------- */

  function champValide(cle, valeur) {
    if (cle === "mail") return mailRegex.test(valeur);
    if (cle === "vehiculeActuel" || cle === "commentaire") return true; // facultatifs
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

  /* ---------- SOUMISSION ---------- */

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    feedback.hidden = true;

    if (!valider()) return;

    const infos = {
      nom:              champs.nom.value.trim(),
      prenom:           champs.prenom.value.trim(),
      tel:              champs.tel.value.trim(),
      mail:             champs.mail.value.trim(),
      vehiculeActuel:   champs.vehiculeActuel.value.trim(),
      vehiculeSouhaite: champs.vehiculeSouhaite.value.trim(),
      date:             champs.date.value,
      creneau:          champs.creneau.value,
      commentaire:      champs.commentaire.value.trim()
    };

    btnEnvoyer.disabled = true;
    const texteInitial = btnEnvoyer.textContent;
    btnEnvoyer.textContent = "Envoi en cours…";

    // Mémorise les coordonnées et trace l'action
    if (window.SUIVI) {
      const nomComplet = (infos.prenom + " " + infos.nom).trim();
      const actuel = SUIVI.charger();
      SUIVI.definirProspect(
        nomComplet || actuel.prospect.nom,
        infos.tel  || actuel.prospect.tel,
        infos.mail || actuel.prospect.mail
      );
      SUIVI.ajouterAction("Test drive demandé - " + infos.vehiculeSouhaite);
    }

    const envoi = (window.SUIVI && SUIVI.envoyerTestDrive)
      ? SUIVI.envoyerTestDrive(infos)
      : Promise.reject(new Error("SUIVI indisponible"));

    Promise.resolve(envoi)
      .then((res) => {
        if (res && res.ok === false) throw new Error("HTTP " + res.status);
        feedback.textContent = "Votre demande de test drive a bien été envoyée. Nous vous recontacterons rapidement.";
        feedback.className = "td-feedback is-success";
        feedback.hidden = false;
        form.reset();
        setTimeout(fermer, 2500);
      })
      .catch(() => {
        feedback.textContent = "L'envoi a échoué. Vérifiez votre connexion et réessayez.";
        feedback.className = "td-feedback is-error";
        feedback.hidden = false;
      })
      .finally(() => {
        btnEnvoyer.disabled = false;
        btnEnvoyer.textContent = texteInitial;
      });
  });
})();
