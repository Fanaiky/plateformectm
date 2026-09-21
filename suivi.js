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

  /* -------------------------------------------------------------------
     RÉGLAGES EmailJS  (compte gratuit : https://dashboard.emailjs.com/)
     Colle tes 3 identifiants ci-dessous. Tant qu'ils sont vides,
     les actions sont suivies mais AUCUN e-mail n'est envoyé.
     ------------------------------------------------------------------- */
  const CONFIG = {
    PUBLIC_KEY:  "2f0qqXgwHhH-j52kU",   // Account > API Keys > Public Key
    SERVICE_ID:  "service_hno9y8q",   // Email Services > Service ID (service testé avec succès)
    TEMPLATE_ID: "template_bldmh2d",   // Email Templates > Template ID (ex. "template_xxx")
    EMAIL_DEST:  "fiaro.loyola.andria@gmail.com"  // adresse qui recevra les stats
  };

  function vide()  {
    return {
      prospect: { nom: "", tel: "", mail: "" },
      catalogue: "",
      pdf: "",
      dateConnexion: "",
      dateTelechargement: "",
      historique: []
    };
  }
  function charger() {
    try { return JSON.parse(localStorage.getItem(CLE)) || vide(); }
    catch (e) { return vide(); }
  }
  function sauver(d) { localStorage.setItem(CLE, JSON.stringify(d)); }

  // Enregistre les informations du prospect
  function definirProspect(nom, tel, mail) {
    const d = charger();
    d.prospect = { nom: nom || "", tel: tel || "", mail: mail || "" };
    d.dateConnexion = new Date().toISOString();
    sauver(d);
  }

  function definirCatalogue(catalogue, pdf) {
    const d = charger();
    d.catalogue = catalogue || "";
    d.pdf = pdf || "";
    sauver(d);
  }

  function enregistrerTelechargement() {
    const d = charger();
    d.dateTelechargement = new Date().toISOString();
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
    t += "Catalogue choisi : " + (d.catalogue || "-") + "\n";
    t += "PDF téléchargé : " + (d.pdf || "-") + "\n";
    t += "Date de connexion : " + dateLisible(d.dateConnexion) + "\n";
    t += "Date de téléchargement : " + dateLisible(d.dateTelechargement) + "\n";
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
            '<tr><td style="padding:6px 0;color:#7a857e;">Catalogue</td><td style="padding:6px 0;font-weight:700;">' + html(d.catalogue) + '</td></tr>' +
            '<tr><td style="padding:6px 0;color:#7a857e;">PDF téléchargé</td><td style="padding:6px 0;">' + html(d.pdf) + '</td></tr>' +
            '<tr><td style="padding:6px 0;color:#7a857e;">Connexion</td><td style="padding:6px 0;">' + html(dateLisible(d.dateConnexion)) + '</td></tr>' +
            '<tr><td style="padding:6px 0;color:#7a857e;">Téléchargement</td><td style="padding:6px 0;">' + html(dateLisible(d.dateTelechargement)) + '</td></tr>' +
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

  // Envoie le récapitulatif par e-mail via l'API EmailJS.
  // fetch({ keepalive:true }) : la requête se termine MÊME si la page change
  // juste après (redirection) -> l'e-mail n'est jamais annulé.
  function envoyer(sujet) {
    const d = charger();
    const p = d.prospect;

    return fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method:    "POST",
      headers:   { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        service_id:  CONFIG.SERVICE_ID,
        template_id: CONFIG.TEMPLATE_ID,
        user_id:     CONFIG.PUBLIC_KEY,
        template_params: {
          sujet:         sujet || "Suivi prospect - CT Motors",
          nom:           p.nom,
          tel:           p.tel,
          mail:          p.mail,
          catalogue:     d.catalogue,
          pdf:           d.pdf,
          nom_catalogue: d.catalogue,
          nom_pdf:       d.pdf,
          date_connexion:            d.dateConnexion,
          date_heure_connexion:      dateLisible(d.dateConnexion),
          date_telechargement:       d.dateTelechargement,
          date_heure_telechargement: dateLisible(d.dateTelechargement),
          historique:    construireTexte(d),   // version texte (secours)
          message_html:  construireHTML(d),     // version HTML (jolie)
          destinataire:  CONFIG.EMAIL_DEST
        }
      })
    });
  }

  // Construit l'e-mail HTML d'une demande de test drive (carte CT Motors)
  function construireHTMLTestDrive(infos) {
    const ligne = (label, valeur) =>
      '<tr>' +
        '<td style="padding:6px 0;color:#7a857e;width:150px;">' + html(label) + '</td>' +
        '<td style="padding:6px 0;color:#1c2620;">' + html(valeur) + '</td>' +
      '</tr>';

    const commentaire = infos.commentaire
      ? '<h3 style="margin:22px 0 6px;font-size:13px;letter-spacing:2px;color:#3cb54a;text-transform:uppercase;">Commentaire</h3>' +
        '<p style="margin:0;font-size:15px;color:#1c2620;white-space:pre-wrap;">' + html(infos.commentaire) + '</p>'
      : '';

    return '' +
    '<div style="margin:0;padding:24px;background:#f4f6f5;font-family:Arial,Helvetica,sans-serif;">' +
      '<div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e9e6;">' +
        '<div style="background:#0d0f0d;padding:22px 26px;">' +
          '<div style="color:#3cb54a;font-weight:700;letter-spacing:3px;font-size:14px;">CT MOTORS</div>' +
          '<div style="color:#ffffff;font-size:20px;margin-top:6px;">Nouvelle demande de test drive</div>' +
        '</div>' +
        '<div style="padding:26px;">' +
          '<table style="width:100%;border-collapse:collapse;font-size:15px;">' +
            ligne('Nom', infos.nom) +
            ligne('Prénom', infos.prenom) +
            ligne('Téléphone', infos.tel) +
            ligne('E-mail', infos.mail) +
            ligne('Véhicule actuel', infos.vehiculeActuel) +
            ligne('Véhicule souhaité', infos.vehiculeSouhaite) +
            ligne('Date souhaitée', infos.date) +
            ligne('Créneau souhaité', infos.creneau) +
          '</table>' +
          commentaire +
        '</div>' +
        '<div style="padding:14px 26px;background:#f0f2f0;color:#98a29b;font-size:12px;">' +
          'Demande envoyée automatiquement depuis le catalogue en ligne CT Motors.' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  // Envoie une demande de test drive par e-mail (réutilise EmailJS / CONFIG).
  // Le véhicule souhaité est associé automatiquement à la demande par l'appelant.
  function envoyerTestDrive(infos) {
    infos = infos || {};
    const nomComplet = [infos.prenom, infos.nom].filter(Boolean).join(" ").trim();
    const sujet = "Demande de test drive - " +
      (infos.vehiculeSouhaite || "CT Motors") +
      (nomComplet ? " (" + nomComplet + ")" : "");

    return fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method:    "POST",
      headers:   { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        service_id:  CONFIG.SERVICE_ID,
        template_id: CONFIG.TEMPLATE_ID,
        user_id:     CONFIG.PUBLIC_KEY,
        template_params: {
          sujet:        sujet,
          nom:          nomComplet || infos.nom || "-",
          tel:          infos.tel || "-",
          mail:         infos.mail || "-",
          catalogue:    infos.vehiculeSouhaite || "-",
          pdf:          "-",
          message_html: construireHTMLTestDrive(infos),
          destinataire: CONFIG.EMAIL_DEST
        }
      })
    });
  }

  // Vide l'historique (nouvelle visite)
  function reinitialiser() { localStorage.removeItem(CLE); }

  return {
    definirProspect,
    definirCatalogue,
    enregistrerTelechargement,
    ajouterAction,
    construireTexte,
    construireHTML,
    envoyer,
    envoyerTestDrive,
    reinitialiser,
    charger
  };
})();

// Rend SUIVI accessible partout via window.SUIVI
// (un "const" global n'est pas automatiquement attaché à window)
window.SUIVI = SUIVI;
