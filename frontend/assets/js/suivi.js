/* =====================================================================
   SUIVI DES ACTIONS DU PROSPECT  (pour statistiques)
   ---------------------------------------------------------------------
   - Enregistre le prospect (nom, tel, mail) et l'historique de ses
     actions dans le navigateur (localStorage).
   - Envoie un récapitulatif par e-mail via EmailJS (envoi automatique).

   Envois prévus (voir les autres fichiers) :
     1) à la connexion (saisie du nom)  -> formulaire.js
     2) au clic sur "Télécharger"       -> catalogue.js
   ===================================================================== */

const SUIVI = (function () {
  const CLE = "cti_suivi";
  const CLE_CONSENTEMENT = "ctmotors-consent";

  function consentementAccorde() {
    try { return localStorage.getItem(CLE_CONSENTEMENT) === "accepted"; }
    catch (e) { return false; }
  }

  /* -------------------------------------------------------------------
     RÉGLAGES EmailJS  (compte gratuit : https://dashboard.emailjs.com/)
     Colle tes 3 identifiants ci-dessous. Tant qu'ils sont vides,
     les actions sont suivies mais AUCUN e-mail n'est envoyé.
     ------------------------------------------------------------------- */
  const CONFIG = {
    PUBLIC_KEY: "d4RQhNOt5DOUu7SQG",
    SERVICE_ID: "service_08vuxxf",
    TEMPLATE_ID: "...",
    TEST_DRIVE_TEMPLATE_ID: "template_ptyzf1q",
    EMAIL_DEST: "PateformeCtmotors@outlook.com"   // utilisé comme {{destinataire}} dans le template
  };

  // Configuration indépendante, réservée aux statistiques de clics catalogue.
  // Renseigner les identifiants d'un service et d'un template EmailJS dédiés.
  const CONFIG_CLICS = {
    // PUBLIC_KEY:  "sEXVuZf2kVWiVMJ9M",
    // SERVICE_ID:  "service_r1dxe4g",
    // TEMPLATE_ID: "template_g4xrrdc",
  };

  const CLE_CLICS_CATALOGUE = "cti_catalogue_clicks_v1";
  const CLE_CLICS_EN_ATTENTE = "cti_catalogue_clicks_pending_since";
  const CLE_CLICS_DERNIER_ESSAI = "cti_catalogue_clicks_last_attempt";
  const DELAI_ENVOI_CLICS = 60 * 1000;
  let minuteurClics = null;
  let envoiClicsEnCours = false;

  const CRENEAUX = { matin: "Matin", "apres-midi": "Après-midi", journee: "Journée" };

  function vide() {
    return {
      prospect: { nom: "", tel: "", mail: "", secteur: "" },
      catalogue: "",
      pdf: "",
      dateConnexion: "",
      cataloguesConsultes: [],
      historique: []
    };
  }

  function charger() {
    if (!consentementAccorde()) return vide();
    try {
      const d = JSON.parse(localStorage.getItem(CLE)) || vide();
      if (!d.prospect) d.prospect = vide().prospect;
      if (!Array.isArray(d.cataloguesConsultes)) d.cataloguesConsultes = [];
      if (!Array.isArray(d.historique)) d.historique = [];
      return d;
    } catch (e) { return vide(); }
  }

  function sauver(d) {
    if (!consentementAccorde()) return;
    localStorage.setItem(CLE, JSON.stringify(d));
  }

  // Enregistre les informations du prospect
  function definirProspect(nom, tel, mail, secteur) {
    if (!consentementAccorde()) return;
    const d = charger();
    d.prospect = { nom: nom || "", tel: tel || "", mail: mail || "", secteur: secteur || "" };
    d.dateConnexion = new Date().toISOString();
    sauver(d);
  }

  function definirCatalogue(catalogue, pdf) {
    if (!consentementAccorde()) return;
    const d = charger();
    d.catalogue = catalogue || "";
    d.pdf = pdf || "";
    if (catalogue && !d.cataloguesConsultes.includes(catalogue)) {
      d.cataloguesConsultes.push(catalogue);
    }
    sauver(d);
  }

  function dateLisible(date) {
    if (!date) return "-";
    const valeur = new Date(date);
    if (Number.isNaN(valeur.getTime())) return date;
    return valeur.toLocaleString("fr-FR", {
      dateStyle: "short",
      timeStyle: "medium"
    });
  }

  // Ajoute une action à l'historique (évite les doublons consécutifs)
  function ajouterAction(texte) {
    if (!consentementAccorde()) return;
    const d = charger();
    if (d.historique[d.historique.length - 1] !== texte) {
      d.historique.push(texte);
      sauver(d);
    }
  }

  // Construit le texte du récapitulatif
  function construireTexte(d) {
    d = d || charger();
    const p = d.prospect;
    let t = "PROSPECT : " + (p.nom || "-") + "\n";
    t += "Nom : " + (p.nom || "-") + "\n";
    t += "Téléphone : " + (p.tel || "-") + "\n";
    t += "E-mail : " + (p.mail || "-") + "\n";
    t += "Secteur : " + (p.secteur || "-") + "\n";
    t += "Catalogue choisi : " + (d.catalogue || "-") + "\n";
    t += "Catalogues consultés : " + (d.cataloguesConsultes.length ? d.cataloguesConsultes.join(", ") : "-") + "\n";
    t += "Date de connexion : " + dateLisible(d.dateConnexion) + "\n";
    t += "Historique\n";
    if (d.historique.length === 0) t += "• (aucune action)\n";
    else d.historique.forEach((a) => { t += "• " + a + "\n"; });
    return t;
  }

  // Petit utilitaire : échappe le HTML pour éviter les problèmes d'affichage
  function html(s) {
    return String(s || "-")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // Construit un e-mail HTML mis en forme (carte + couleurs CT Motors)
  function construireHTML(d) {
    d = d || charger();
    const p = d.prospect;

    const lignes = (d.historique.length === 0)
      ? '<li style="padding:6px 0;color:#888;">(aucune action)</li>'
      : d.historique.map((a) =>
        '<li style="padding:8px 0;border-bottom:1px solid #eef1ee;">' +
        '<span style="color:#3cb54a;font-weight:700;">&#10003;</span> ' +
        '<span style="color:#1c2620;">' + html(a) + '</span></li>'
      ).join("");

    return '' +
      '<div style="margin:0;padding:24px;background:#f4f6f5;font-family:Arial,Helvetica,sans-serif;">' +
      '<div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e9e6;">' +
      '<div style="background:#0d0f0d;padding:22px 26px;">' +
      '<div style="color:#3cb54a;font-weight:700;letter-spacing:3px;font-size:14px;">CT MOTORS</div>' +
      '<div style="color:#ffffff;font-size:20px;margin-top:6px;">Nouveau suivi prospect</div>' +
      '</div>' +
      '<div style="padding:26px;">' +
      '<table style="width:100%;border-collapse:collapse;font-size:15px;color:#1c2620;">' +
      '<tr><td style="padding:6px 0;color:#7a857e;width:120px;">Prospect</td><td style="padding:6px 0;font-weight:700;">' + html(p.nom) + '</td></tr>' +
      '<tr><td style="padding:6px 0;color:#7a857e;">Téléphone</td><td style="padding:6px 0;">' + html(p.tel) + '</td></tr>' +
      '<tr><td style="padding:6px 0;color:#7a857e;">E-mail</td><td style="padding:6px 0;">' + html(p.mail) + '</td></tr>' +
      '<tr><td style="padding:6px 0;color:#7a857e;">Secteur</td><td style="padding:6px 0;font-weight:700;">' + html(p.secteur) + '</td></tr>' +
      '<tr><td style="padding:6px 0;color:#7a857e;">Catalogue</td><td style="padding:6px 0;font-weight:700;">' + html(d.catalogue) + '</td></tr>' +
      '<tr><td style="padding:6px 0;color:#7a857e;">Catalogues consultés</td><td style="padding:6px 0;font-weight:700;">' + html(d.cataloguesConsultes.join(", ")) + '</td></tr>' +
      '<tr><td style="padding:6px 0;color:#7a857e;">Connexion</td><td style="padding:6px 0;">' + html(dateLisible(d.dateConnexion)) + '</td></tr>' +
      '</table>' +
      '<h3 style="margin:22px 0 6px;font-size:13px;letter-spacing:2px;color:#3cb54a;text-transform:uppercase;">Historique</h3>' +
      '<ul style="list-style:none;margin:0;padding:0;font-size:15px;">' + lignes + '</ul>' +
      '</div>' +
      '<div style="padding:14px 26px;background:#f0f2f0;color:#98a29b;font-size:12px;">' +
      'E-mail envoyé automatiquement depuis le catalogue en ligne CT Motors.' +
      '</div>' +
      '</div>' +
      '</div>';
  }

  // Poste des template_params vers l'API EmailJS. Renvoie une Promise<bool>.
  // On utilise fetch({ keepalive:true }) : la requête se termine MÊME si la page
  // change juste après (redirection) -> l'e-mail n'est plus jamais annulé.
  function poster(templateParams, texteSecours, templateId) {
    if (!consentementAccorde()) return Promise.resolve(false);
    const identifiantTemplate = templateId || CONFIG.TEMPLATE_ID;
    if (!CONFIG.PUBLIC_KEY || !CONFIG.SERVICE_ID || !identifiantTemplate) {
      console.warn("EmailJS non configuré — e-mail non envoyé.\n" + (texteSecours || ""));
      return Promise.resolve(false);
    }

    const payload = {
      service_id: CONFIG.SERVICE_ID,
      template_id: identifiantTemplate,
      user_id: CONFIG.PUBLIC_KEY,
      template_params: templateParams
    };

    return fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true
    })
      .then(async (r) => {
        if (r.ok) return true;
        const detail = await r.text();
        console.error("EmailJS a refusé l'envoi :", r.status, detail);
        throw new Error("EmailJS " + r.status + (detail ? " : " + detail : ""));
      })
      .catch((err) => {
        console.error("Échec envoi e-mail :", err);
        throw err;
      });
  }

  function chargerCompteursCatalogue() {
    try {
      const sauvegarde = JSON.parse(localStorage.getItem(CLE_CLICS_CATALOGUE) || "{}");
      if (sauvegarde && typeof sauvegarde === "object" && !Array.isArray(sauvegarde)) {
        return sauvegarde;
      }
    } catch (e) { }
    return {};
  }

  function clicsConfigures() {
    return !!(CONFIG_CLICS.PUBLIC_KEY && CONFIG_CLICS.SERVICE_ID &&
      CONFIG_CLICS.TEMPLATE_ID && CONFIG_CLICS.EMAIL_DEST);
  }

  function envoyerStatistiquesClics() {
    minuteurClics = null;
    if (!consentementAccorde()) return;
    if (envoiClicsEnCours) return;
    const compteurs = chargerCompteursCatalogue();
    const enAttenteDepuis = Number(localStorage.getItem(CLE_CLICS_EN_ATTENTE));
    if (!enAttenteDepuis || !Object.keys(compteurs).length) return;

    const dernierEssai = Number(localStorage.getItem(CLE_CLICS_DERNIER_ESSAI)) || 0;
    const prochainEnvoi = Math.max(
      enAttenteDepuis + DELAI_ENVOI_CLICS,
      dernierEssai + DELAI_ENVOI_CLICS
    );
    if (Date.now() < prochainEnvoi) {
      programmerEnvoiClics();
      return;
    }

    if (!clicsConfigures()) return;

    const instantane = JSON.stringify(compteurs);
    const statistiquesTriees = Object.keys(compteurs)
      .map((nom) => ({ nom, clics: Number(compteurs[nom]) || 0 }))
      .sort((a, b) => a.clics - b.clics || a.nom.localeCompare(b.nom, "fr"));
    const formatStatistique = (statistique) =>
      statistique.nom + " (" + statistique.clics + " clic(s))";
    const statistiquesTexte = statistiquesTriees
      .map((statistique) => formatStatistique(statistique))
      .join("\n");
    const moinsClique = statistiquesTriees[0];
    const plusClique = statistiquesTriees[statistiquesTriees.length - 1];

    const payload = {
      service_id: CONFIG_CLICS.SERVICE_ID,
      template_id: CONFIG_CLICS.TEMPLATE_ID,
      user_id: CONFIG_CLICS.PUBLIC_KEY,
      template_params: {
        sujet: "Statistiques des clics catalogue - CT Motors",
        generated_at: new Date().toLocaleString("fr-FR"),
        most_clicked: plusClique ? formatStatistique(plusClique) : "Aucun clic",
        least_clicked: moinsClique ? formatStatistique(moinsClique) : "Aucun clic",
        stats_text: statistiquesTexte || "Aucun clic enregistré",
        destinataire: CONFIG_CLICS.EMAIL_DEST
      }
    };

    try { localStorage.setItem(CLE_CLICS_DERNIER_ESSAI, String(Date.now())); } catch (e) { }
    envoiClicsEnCours = true;

    fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true
    }).then(async (reponse) => {
      if (reponse.ok) {
        const compteursActuels = JSON.stringify(chargerCompteursCatalogue());
        if (compteursActuels === instantane) {
          localStorage.removeItem(CLE_CLICS_EN_ATTENTE);
        } else {
          localStorage.setItem(CLE_CLICS_EN_ATTENTE, String(Date.now()));
        }
        return;
      }
      const detail = await reponse.text();
      throw new Error("EmailJS clics " + reponse.status + (detail ? " : " + detail : ""));
    }).catch((erreur) => {
      console.error("Échec d'envoi des statistiques de clics :", erreur);
    }).finally(() => {
      envoiClicsEnCours = false;
      programmerEnvoiClics();
    });
  }

  function programmerEnvoiClics() {
    if (!consentementAccorde()) return;
    if (envoiClicsEnCours) return;
    if (minuteurClics !== null) clearTimeout(minuteurClics);
    minuteurClics = null;

    if (!clicsConfigures()) return;

    const enAttenteDepuis = Number(localStorage.getItem(CLE_CLICS_EN_ATTENTE));
    if (!enAttenteDepuis) return;

    const dernierEssai = Number(localStorage.getItem(CLE_CLICS_DERNIER_ESSAI)) || 0;
    const prochainEnvoi = Math.max(
      enAttenteDepuis + DELAI_ENVOI_CLICS,
      dernierEssai + DELAI_ENVOI_CLICS
    );
    minuteurClics = setTimeout(envoyerStatistiquesClics, Math.max(0, prochainEnvoi - Date.now()));
  }

  // Cumule les clics localement; un seul e-mail regroupe chaque fenêtre d'une minute.
  function enregistrerClicCatalogue(nomCatalogue) {
    if (!consentementAccorde()) return;
    if (!nomCatalogue) return;

    const compteurs = chargerCompteursCatalogue();
    compteurs[nomCatalogue] = (Number(compteurs[nomCatalogue]) || 0) + 1;
    try {
      localStorage.setItem(CLE_CLICS_CATALOGUE, JSON.stringify(compteurs));
      if (!localStorage.getItem(CLE_CLICS_EN_ATTENTE)) {
        localStorage.setItem(CLE_CLICS_EN_ATTENTE, String(Date.now()));
      }
    } catch (e) { }

    programmerEnvoiClics();
  }

  // Envoie le récapitulatif de suivi du prospect.
  function envoyer(sujet) {
    if (!consentementAccorde()) return Promise.resolve(false);
    const d = charger();
    return poster({
      sujet: sujet || "Suivi prospect - CT Motors",
      nom: d.prospect.nom,
      tel: d.prospect.tel,
      mail: d.prospect.mail,
      secteur: d.prospect.secteur,
      catalogue: d.catalogue,
      nom_catalogue: d.catalogue,
      catalogues_consultes: d.cataloguesConsultes.join(", "),
      date_connexion: d.dateConnexion,
      date_heure_connexion: dateLisible(d.dateConnexion),
      historique: construireTexte(d),   // version texte (secours)
      message_html: construireHTML(d),    // version HTML (jolie)
      destinataire: CONFIG.EMAIL_DEST
    }, construireTexte(d)).catch(() => false);
  }

  // Construit le récapitulatif texte d'une demande de test drive (secours).
  function construireTexteTestDrive(infos) {
    let t = "DEMANDE DE TEST DRIVE\n";
    t += "Client : " + ((infos.prenom + " " + infos.nom).trim() || "-") + "\n";
    t += "Téléphone : " + (infos.tel || "-") + "\n";
    t += "E-mail : " + (infos.mail || "-") + "\n";
    t += "Marque souhaitée : " + (infos.marqueSouhaitee || "-") + "\n";
    t += "Modèle souhaité : " + (infos.vehiculeSouhaite || "-") + "\n";
    t += "Véhicule actuel : " + (infos.vehiculeActuel || "-") + "\n";
    t += "Date souhaitée : " + (infos.date || "-") + "\n";
    t += "Créneau : " + (CRENEAUX[infos.creneau] || infos.creneau || "-") + "\n";
    t += "Commentaire : " + (infos.commentaire || "-") + "\n";
    return t;
  }

  // Construit l'e-mail HTML d'une demande de test drive (carte CT Motors).
  function construireTestDriveHTML(infos) {
    const ligne = (label, valeur) =>
      '<tr><td style="padding:6px 0;color:#7a857e;width:150px;">' + html(label) + '</td>' +
      '<td style="padding:6px 0;color:#1c2620;">' + html(valeur || "-") + '</td></tr>';

    return '' +
      '<div style="margin:0;padding:24px;background:#f4f6f5;font-family:Arial,Helvetica,sans-serif;">' +
      '<div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e9e6;">' +
      '<div style="background:#0d0f0d;padding:22px 26px;">' +
      '<div style="color:#3cb54a;font-weight:700;letter-spacing:3px;font-size:14px;">CT MOTORS</div>' +
      '<div style="color:#ffffff;font-size:20px;margin-top:6px;">Nouvelle demande de test drive</div>' +
      '</div>' +
      '<div style="padding:26px;">' +
      '<table style="width:100%;border-collapse:collapse;font-size:15px;">' +
      ligne("Client", (infos.prenom + " " + infos.nom).trim()) +
      ligne("Téléphone", infos.tel) +
      ligne("E-mail", infos.mail) +
      ligne("Marque souhaitée", infos.marqueSouhaitee) +
      ligne("Modèle souhaité", infos.vehiculeSouhaite) +
      ligne("Véhicule actuel", infos.vehiculeActuel) +
      ligne("Date souhaitée", infos.date) +
      ligne("Créneau", CRENEAUX[infos.creneau] || infos.creneau) +
      '</table>' +
      (infos.commentaire
        ? '<h3 style="margin:22px 0 6px;font-size:13px;letter-spacing:2px;color:#3cb54a;text-transform:uppercase;">Commentaire</h3>' +
        '<p style="margin:0;font-size:15px;color:#1c2620;line-height:1.6;">' + html(infos.commentaire) + '</p>'
        : '') +
      '</div>' +
      '<div style="padding:14px 26px;background:#f0f2f0;color:#98a29b;font-size:12px;">' +
      'Demande envoyée automatiquement depuis le catalogue en ligne CT Motors.' +
      '</div>' +
      '</div>' +
      '</div>';
  }

  // Envoie une demande de test drive par e-mail. Renvoie une Promise<bool>.
  function envoyerTestDrive(infos) {
    if (!consentementAccorde()) return Promise.resolve(false);
    const vehiculeSouhaite = [infos.marqueSouhaitee, infos.vehiculeSouhaite]
      .filter(Boolean).join(" ");
    return poster({
      sujet: "Demande de test drive - " + (vehiculeSouhaite || "CT Motors"),
      nom: infos.nom,
      prenom: infos.prenom,
      nom_famille: infos.nom,
      tel: infos.tel,
      mail: infos.mail,
      marqueSouhaitee: infos.marqueSouhaitee,
      marque_souhaitee: infos.marqueSouhaitee,
      vehiculeSouhaite: infos.vehiculeSouhaite,
      vehiculeActuel: infos.vehiculeActuel,
      date: infos.date,
      creneau: infos.creneau,
      commentaire: infos.commentaire,
      telephone: infos.tel,
      email: infos.mail,
      vehicule_souhaite: infos.vehiculeSouhaite,
      vehicule_actuel: infos.vehiculeActuel,
      date_souhaitee: infos.date,
      creneau_souhaite: CRENEAUX[infos.creneau] || infos.creneau,
      catalogue: vehiculeSouhaite,
      nom_catalogue: vehiculeSouhaite,
      pdf: "",
      historique: construireTexteTestDrive(infos),   // version texte (secours)
      message_html: construireTestDriveHTML(infos),    // version HTML (jolie)
      destinataire: CONFIG.EMAIL_DEST
    }, construireTexteTestDrive(infos), CONFIG.TEST_DRIVE_TEMPLATE_ID);
  }

  // Vide l'historique (nouvelle visite)
  function reinitialiser() { localStorage.removeItem(CLE); }

  function effacerDonneesSuivi() {
    [CLE, CLE_CLICS_CATALOGUE, CLE_CLICS_EN_ATTENTE, CLE_CLICS_DERNIER_ESSAI]
      .forEach((cle) => localStorage.removeItem(cle));
    if (minuteurClics !== null) clearTimeout(minuteurClics);
    minuteurClics = null;
  }

  programmerEnvoiClics();

  return {
    definirProspect,
    definirCatalogue,
    enregistrerClicCatalogue,
    ajouterAction,
    construireTexte,
    construireHTML,
    envoyer,
    envoyerTestDrive,
    reinitialiser,
    effacerDonneesSuivi,
    charger
  };
})();

// Rend SUIVI accessible partout via window.SUIVI
// (un "const" global n'est pas automatiquement attaché à window)
window.SUIVI = SUIVI;

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const bouton = event.target.closest(".logout-button");
  if (!bouton) return;

  const prospect = SUIVI.charger().prospect;
  SUIVI.envoyer("Déconnexion - " + (prospect.nom || "CT Motors"));
});
