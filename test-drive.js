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
    vehiculeActuel:   document.getElementById("tdVehiculeActuel"),
    vehiculeSouhaite: document.getElementById("tdVehiculeSouhaite"),
    date:             document.getElementById("tdDate"),
    creneau:          document.getElementById("tdCreneau"),
    commentaire:      document.getElementById("tdCommentaire")
  };

  const mailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /* ---------- VÉHICULE CONSULTÉ ---------- */

  // Le véhicule souhaité arrive de la page catalogue via sessionStorage,
  // avec repli sur l'URL (?vehicule=...) puis sur le dernier catalogue suivi.
  function vehiculeConsulte() {
    try {
      const td = JSON.parse(sessionStorage.getItem("testdrive") || "{}");
      if (td.vehicule) return td.vehicule;
    } catch (e) {}
    const params = new URLSearchParams(window.location.search);
    if (params.get("vehicule")) return params.get("vehicule");
    try { return (window.SUIVI && SUIVI.charger().catalogue) || ""; } catch (e) { return ""; }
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

    const vehicule = vehiculeConsulte();
    if (vehicule && !champs.vehiculeSouhaite.value) champs.vehiculeSouhaite.value = vehicule;
    if (titreVehicule) titreVehicule.textContent = vehicule || "votre prochain véhicule";

    // Empêche de choisir une date passée
    champs.date.min = new Date().toISOString().slice(0, 10);
  }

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
    btnEnvoyer.classList.add("loading");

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
      .then((ok) => {
        if (ok === false) throw new Error("Envoi refusé");
        feedback.textContent = "Votre demande de test drive a bien été envoyée. Nous vous recontacterons rapidement.";
        feedback.className = "td-feedback is-success";
        feedback.hidden = false;
        form.reset();
        prefill();
      })
      .catch((err) => {
        console.error("Échec de l'envoi du test drive :", err);
        const detail = err && err.message ? " " + err.message : "";
        feedback.textContent = "Le service d'envoi a refusé la demande." + detail;
        feedback.className = "td-feedback is-error";
        feedback.hidden = false;
      })
      .finally(() => {
        btnEnvoyer.disabled = false;
        btnEnvoyer.classList.remove("loading");
      });
  });

  prefill();
})();
