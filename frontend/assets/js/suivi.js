/* Suivi local des actions du prospect, uniquement avec consentement. */
const SUIVI = (function () {
  const CLE = "cti_suivi";
  const CLE_CONSENTEMENT = "ctmotors-consent";

  function consentementAccorde() {
    try { return localStorage.getItem(CLE_CONSENTEMENT) === "accepted"; }
    catch (error) { return false; }
  }

  function vide() {
    return {
      prospect: { nom: "", tel: "", mail: "", secteur: "" },
      catalogue: "", pdf: "", dateConnexion: "",
      cataloguesConsultes: [], historique: []
    };
  }

  function charger() {
    if (!consentementAccorde()) return vide();
    try {
      const data = JSON.parse(localStorage.getItem(CLE)) || vide();
      if (!data.prospect) data.prospect = vide().prospect;
      if (!Array.isArray(data.cataloguesConsultes)) data.cataloguesConsultes = [];
      if (!Array.isArray(data.historique)) data.historique = [];
      return data;
    } catch (error) { return vide(); }
  }

  function sauver(data) {
    if (!consentementAccorde()) return;
    try { localStorage.setItem(CLE, JSON.stringify(data)); } catch (error) { }
  }

  function definirProspect(nom, tel, mail, secteur) {
    if (!consentementAccorde()) return;
    const data = charger();
    data.prospect = { nom: nom || "", tel: tel || "", mail: mail || "", secteur: secteur || "" };
    data.dateConnexion = new Date().toISOString();
    sauver(data);
  }

  function definirCatalogue(catalogue, pdf) {
    if (!consentementAccorde()) return;
    const data = charger();
    data.catalogue = catalogue || "";
    data.pdf = pdf || "";
    if (catalogue && !data.cataloguesConsultes.includes(catalogue)) data.cataloguesConsultes.push(catalogue);
    sauver(data);
  }

  function ajouterAction(texte) {
    if (!consentementAccorde() || !texte) return;
    const data = charger();
    if (data.historique[data.historique.length - 1] !== texte) {
      data.historique.push(texte);
      sauver(data);
    }
  }

  function reinitialiser() {
    try { localStorage.removeItem(CLE); } catch (error) { }
  }

  function effacerDonneesSuivi() {
    [CLE, "cti_catalogue_clicks_v1", "cti_catalogue_clicks_pending_since", "cti_catalogue_clicks_last_attempt"]
      .forEach((key) => { try { localStorage.removeItem(key); } catch (error) { } });
  }

  return { definirProspect, definirCatalogue, ajouterAction, reinitialiser, effacerDonneesSuivi, charger };
})();

window.SUIVI = SUIVI;
