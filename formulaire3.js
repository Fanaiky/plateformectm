/* =====================================================================
   FORMULAIRE DE CONNEXION - CT Motors
   ---------------------------------------------------------------------
   Ajusté pour correspondre exactement à formulaire.html :
   form.auth-form, #nom, #mail, #tel, #errNom, #errMail, #errTel,
   .primary-button, #successMessage.
   Téléphone : saisie internationale via intl-tel-input (choix du pays,
   indicatif, format et validation adaptés automatiquement).
   Chargé après suivi.js (voir les balises <script> du HTML).
   ===================================================================== */

/* ---------- ÉLÉMENTS ---------- */

const nomInput  = document.getElementById('nom');
const mailInput = document.getElementById('mail');
const telInput  = document.getElementById('tel');
const secteurInput = document.getElementById('secteur');

const errNom  = document.getElementById('errNom');
const errMail = document.getElementById('errMail');
const errTel  = document.getElementById('errTel');
const errSecteur = document.getElementById('errSecteur');

/* ---------- TÉLÉPHONE INTERNATIONAL (intl-tel-input) ---------- */

const iti = window.intlTelInput(telInput, {
  initialCountry: "mg",        // Madagascar par défaut, l'utilisateur peut changer
  separateDialCode: true,      // affiche l'indicatif (+261, +33, ...) séparément
  utilsScript: "https://cdnjs.cloudflare.com/ajax/libs/intl-tel-input/23.0.9/js/utils.js"
});

/* intl-tel-input insère un <div class="iti"> entre le <label> et l'<input>,
   ce qui casse le sélecteur CSS "input + label" utilisé pour faire flotter
   le label. On pilote donc son état manuellement avec une classe sur .field. */
const telField = telInput.closest('.field');

function updateTelFieldState() {
  telField.classList.toggle('tel-filled', telInput.value.trim() !== '');
}

telInput.addEventListener('input', updateTelFieldState);
telInput.addEventListener('countrychange', updateTelFieldState);
telInput.addEventListener('focus', () => telField.classList.add('tel-focused'));
telInput.addEventListener('blur', () => telField.classList.remove('tel-focused'));

/* ---------- RÈGLES DE VALIDITÉ ---------- */

function isNomValid(nom) {
  const nomRegex = /^[A-Za-zÀ-ÖØ-öø-ÿ\s-]+$/;
  return nom.trim().length >= 3 && nomRegex.test(nom);
}

function isMailValid(mail) {
  const mailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return mailRegex.test(mail);
}

function isTelValid() {
  // utilise la validation propre à intl-tel-input (dépend du pays choisi)
  return telInput.value.trim() !== '' && iti.isValidNumber();
}
function isSecteurValid(secteur) {
  return secteur.trim().length >= 3;
}

/* ---------- HELPER : bascule erreur (message + bordure rouge) ---------- */

/* Tant que l'utilisateur n'a pas cliqué « Confirmer » une première fois,
   on n'affiche AUCUNE erreur rouge (seulement la coche verte quand c'est bon).
   Après une tentative d'envoi, la validation devient live pour guider la
   correction. */
let formSubmitted = false;

function setFieldState(input, errEl, valid) {
  const hasValue = input.value.trim() !== '';

  // coche verte : dès qu'un champ est valide ET rempli, quel que soit le moment
  input.classList.toggle('valid', valid && hasValue);

  // erreur rouge : uniquement après une première tentative de soumission
  const showError = formSubmitted && !valid;
  errEl.style.display = showError ? 'block' : 'none';
  input.classList.toggle('invalid', showError);
}

/* ---------- CHAMP NOM : masque + validation dynamique ---------- */

nomInput.addEventListener('input', function (e) {
  e.target.value = e.target.value.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ\s-]/g, '');
  if (isNomValid(nomInput.value)) {
    setFieldState(nomInput, errNom, true);
  }
});

nomInput.addEventListener('blur', function () {
  setFieldState(nomInput, errNom, isNomValid(nomInput.value));
});

/* ---------- CHAMP EMAIL : validation dynamique ---------- */

mailInput.addEventListener('input', function () {
  if (isMailValid(mailInput.value)) {
    setFieldState(mailInput, errMail, true);
  }
});

mailInput.addEventListener('blur', function () {
  setFieldState(mailInput, errMail, isMailValid(mailInput.value));
});

/* ---------- CHAMP TÉLÉPHONE : validation dynamique (international) ---------- */

telInput.addEventListener('input', function () {
  if (isTelValid()) {
    setFieldState(telInput, errTel, true);
  }
});

secteurInput.addEventListener('input', function () {
  if (isSecteurValid(secteurInput.value)) {
    setFieldState(secteurInput, errSecteur, true);
  }
});

secteurInput.addEventListener('blur', function () {
  setFieldState(secteurInput, errSecteur, isSecteurValid(secteurInput.value));
});

// intl-tel-input déclenche cet événement quand le pays change
telInput.addEventListener('countrychange', function () {
  if (telInput.value.trim() !== '') {
    setFieldState(telInput, errTel, isTelValid());
  }
});

telInput.addEventListener('blur', function () {
  setFieldState(telInput, errTel, isTelValid());
});

/* ---------- VALIDATION GLOBALE (au submit) ---------- */

function validateForm(nom, mail) {
  const nomOk  = isNomValid(nom);
  const mailOk = isMailValid(mail);
  const telOk  = isTelValid();
  const secteurOk = isSecteurValid(secteurInput.value);

  setFieldState(nomInput, errNom, nomOk);
  setFieldState(mailInput, errMail, mailOk);
  setFieldState(telInput, errTel, telOk);
  setFieldState(secteurInput, errSecteur, secteurOk);

  return nomOk && mailOk && telOk;
}

/* ---------- SOUMISSION DU FORMULAIRE (via SUIVI) ---------- */

const form = document.querySelector('.auth-form');
const submitBtn = form.querySelector('.primary-button');
const successMessage = document.getElementById('successMessage');

form.addEventListener('submit', function (e) {
  e.preventDefault();

  const nom  = nomInput.value.trim();
  const mail = mailInput.value.trim();
  const tel  = iti.getNumber(); // numéro complet au format international, ex: +33612345678
  const secteur = secteurInput.value.trim();
  // À partir d'ici, on autorise l'affichage des erreurs (validation live ensuite)
  formSubmitted = true;

  if (!validateForm(nom, mail)) {
    return;
  }

  submitBtn.disabled = true;
  submitBtn.classList.add('loading');
  successMessage.style.display = 'block';
  successMessage.style.color = '#3fae4e';
  successMessage.textContent = 'Connexion en cours...';

  // Nouvelle visite : on repart d'un historique propre
  SUIVI.reinitialiser();
  SUIVI.definirProspect(nom, tel, mail, secteur);
  SUIVI.ajouterAction("Connexion au catalogue");

  // Envoi (non bloquant, survit à la redirection) puis on passe à la suite
  SUIVI.envoyer("Nouveau prospect - " + (nom || "sans nom"));

  form.reset();

  if (window.CTLoader) CTLoader.show("Connexion en cours…");
  window.location.href = "liste-pole.html";
});
