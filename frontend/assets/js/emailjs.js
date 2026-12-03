/* Shared EmailJS client for contact and test-drive requests. */
(function () {
  const CONFIG = {
    publicKey: "d4RQhNOt5DOUu7SQG",
    serviceId: "service_08vuxxf",
    templateId: "template_ptyzf1q",
    contactTemplateId: "template_m88iwtv",
    recipient: "PateformeCtmotors@outlook.com"
  };
  const CRENEAUX = { matin: "Matin", "apres-midi": "Après-midi", journee: "Journée" };

  function escapeHtml(value) {
    return String(value || "-").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function textBody(infos) {
    return [
      "DEMANDE DE TEST DRIVE",
      "Client : " + [infos.prenom, infos.nom].filter(Boolean).join(" "),
      "Téléphone : " + (infos.tel || "-"),
      "E-mail : " + (infos.mail || "-"),
      "Marque souhaitée : " + (infos.marqueSouhaitee || "-"),
      "Modèle souhaité : " + (infos.vehiculeSouhaite || "-"),
      "Véhicule actuel : " + (infos.vehiculeActuel || "-"),
      "Date souhaitée : " + (infos.date || "-"),
      "Créneau : " + (CRENEAUX[infos.creneau] || infos.creneau || "-"),
      "Commentaire : " + (infos.commentaire || "-")
    ].join("\n");
  }

  function htmlBody(infos) {
    const row = (label, value) => "<tr><th align=\"left\">" + escapeHtml(label)
      + "</th><td>" + escapeHtml(value) + "</td></tr>";
    return "<div style=\"font-family:Arial,sans-serif;color:#17231d\"><h2>Nouvelle demande d’essai MyCT Motors</h2>"
      + "<table cellpadding=\"6\" cellspacing=\"0\">"
      + row("Client", [infos.prenom, infos.nom].filter(Boolean).join(" "))
      + row("Téléphone", infos.tel) + row("E-mail", infos.mail)
      + row("Marque souhaitée", infos.marqueSouhaitee)
      + row("Modèle souhaité", infos.vehiculeSouhaite)
      + row("Véhicule actuel", infos.vehiculeActuel)
      + row("Date souhaitée", infos.date)
      + row("Créneau", CRENEAUX[infos.creneau] || infos.creneau)
      + "</table>" + (infos.commentaire
        ? "<h3>Commentaire</h3><p>" + escapeHtml(infos.commentaire).replace(/\n/g, "<br>") + "</p>"
        : "") + "</div>";
  }

  async function sendTemplate(templateId, templateParams) {
    if (!templateId) return false;
    try {
      const response = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: CONFIG.serviceId,
          template_id: templateId,
          user_id: CONFIG.publicKey,
          template_params: templateParams
        })
      });
      return response.ok;
    } catch (error) {
      return false;
    }
  }

  async function envoyer(infos) {
    const vehicle = [infos.marqueSouhaitee, infos.vehiculeSouhaite].filter(Boolean).join(" ");
    const plainText = textBody(infos);
    const templateParams = {
      sujet: "Demande de test drive - " + (vehicle || "CT Motors"),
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
      catalogue: vehicle,
      nom_catalogue: vehicle,
      pdf: "",
      historique: plainText,
      message_html: htmlBody(infos),
      destinataire: CONFIG.recipient
    };

    return sendTemplate(CONFIG.templateId, templateParams);
  }

  function envoyerContact(fields) {
    const messageHtml = escapeHtml(fields.message).replace(/\n/g, "<br>");
    return sendTemplate(CONFIG.contactTemplateId, {
      sujet: "Contact MyCT Motors - " + fields.sujet,
      nom: fields.nom,
      email: fields.email,
      mail: fields.email,
      telephone: fields.telephone || "Non renseigné",
      tel: fields.telephone || "Non renseigné",
      message: fields.message,
      message_html: "<h2>Nouveau message de contact</h2><p><strong>Nom :</strong> "
        + escapeHtml(fields.nom) + "</p><p><strong>E-mail :</strong> "
        + escapeHtml(fields.email) + "</p><p><strong>Téléphone :</strong> "
        + escapeHtml(fields.telephone || "Non renseigné") + "</p><p><strong>Sujet :</strong> "
        + escapeHtml(fields.sujet) + "</p><p><strong>Message :</strong><br>"
        + messageHtml + "</p>",
      destinataire: CONFIG.recipient
    });
  }

  window.CTEmailJS = { envoyerContact };
  window.CTEmailTestDrive = { envoyer };
})();
