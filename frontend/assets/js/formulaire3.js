const nomInput = document.getElementById('nom');
const prenomInput = document.getElementById('prenom');
const mailInput = document.getElementById('mail');
const telInput = document.getElementById('tel');
const telCountryInput = document.getElementById('telCountry');
const telCountryFlag = document.getElementById('telCountryFlag');
const telDialCode = document.getElementById('telDialCode');
const secteurInput = document.getElementById('secteur');
const registrationPassword = document.getElementById('registrationPassword');
const privacyConsent = document.getElementById('privacyConsent');
const errPrivacyConsent = document.getElementById('errPrivacyConsent');
const errNom = document.getElementById('errNom');
const errPrenom = document.getElementById('errPrenom');
const errMail = document.getElementById('errMail');
const errTel = document.getElementById('errTel');
const errSecteur = document.getElementById('errSecteur');
const errPassword = document.getElementById('errPassword');

privacyConsent.addEventListener('change', function () {
  if (privacyConsent.checked) errPrivacyConsent.style.display = 'none';
});

function updateTelCountryDisplay() {
  const selectedCountry = telCountryInput.selectedOptions[0];
  telCountryFlag.textContent = selectedCountry.dataset.flag;
  telCountryFlag.classList.toggle('phone-country-flag--mg', telCountryInput.value === '261');
  telDialCode.textContent = '+' + telCountryInput.value;
}

updateTelCountryDisplay();
telCountryInput.addEventListener('change', () => {
  updateTelCountryDisplay();
  if (telInput.value.trim() !== '') setFieldState(telInput, errTel, isTelValid());
});

function isNomValid(value) {
  return value.trim().length >= 2 && value.trim().length <= 100
    && /^[A-Za-zÀ-ÖØ-öø-ÿ\s'-]+$/.test(value);
}

function isMailValid(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isTelValid() {
  const value = telInput.value.trim();
  if (!value || !/^[+\d\s().-]+$/.test(value)) return false;
  const internationalDigits = getInternationalPhone().replace(/\D/g, '');
  return internationalDigits.length >= 8 && internationalDigits.length <= 15;
}

function getInternationalPhone() {
  const value = telInput.value.trim();
  const digits = value.replace(/\D/g, '');
  if (value.startsWith('+')) return '+' + digits;
  if (digits.startsWith('00')) return '+' + digits.slice(2);
  const countryCode = telCountryInput.value;
  if (digits.startsWith(countryCode)) return '+' + digits;
  return '+' + countryCode + (digits.startsWith('0') ? digits.slice(1) : digits);
}

function isSecteurValid(value) {
  return value.trim().length >= 3;
}

let formSubmitted = false;

function setFieldState(input, errorElement, valid) {
  const hasValue = input.value.trim() !== '';
  input.classList.toggle('valid', valid && hasValue);
  const showError = formSubmitted && !valid;
  errorElement.style.display = showError ? 'block' : 'none';
  input.classList.toggle('invalid', showError);
}

nomInput.addEventListener('input', function (event) {
  event.target.value = event.target.value.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ\s'-]/g, '');
  if (isNomValid(nomInput.value)) setFieldState(nomInput, errNom, true);
});
nomInput.addEventListener('blur', () => setFieldState(nomInput, errNom, isNomValid(nomInput.value)));
prenomInput.addEventListener('input', function (event) {
  event.target.value = event.target.value.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ\s'-]/g, '');
  if (isNomValid(prenomInput.value)) setFieldState(prenomInput, errPrenom, true);
});
prenomInput.addEventListener('blur', () => setFieldState(prenomInput, errPrenom, isNomValid(prenomInput.value)));
mailInput.addEventListener('input', () => {
  if (isMailValid(mailInput.value)) setFieldState(mailInput, errMail, true);
});
mailInput.addEventListener('blur', () => setFieldState(mailInput, errMail, isMailValid(mailInput.value)));
telInput.addEventListener('input', () => {
  if (isTelValid()) setFieldState(telInput, errTel, true);
});
telInput.addEventListener('blur', () => setFieldState(telInput, errTel, isTelValid()));
secteurInput.addEventListener('input', () => {
  if (isSecteurValid(secteurInput.value)) setFieldState(secteurInput, errSecteur, true);
});
secteurInput.addEventListener('blur', () => {
  setFieldState(secteurInput, errSecteur, isSecteurValid(secteurInput.value));
});

const registrationPanel = document.getElementById('registrationPanel');
const loginPanel = document.getElementById('loginPanel');
const showRegistrationButton = document.getElementById('showRegistration');
const showLoginButton = document.getElementById('showLogin');
const registrationForm = document.querySelector('#registrationPanel form');
const loginForm = document.getElementById('loginForm');

function setPanel(panel) {
  const showRegistration = panel === 'registration';
  registrationPanel.hidden = !showRegistration;
  loginPanel.hidden = showRegistration;
}

showRegistrationButton.addEventListener('click', () => setPanel('registration'));
showLoginButton.addEventListener('click', () => setPanel('login'));

function showMessage(element, message, state) {
  element.textContent = message;
  element.dataset.state = state;
  element.hidden = false;
}

function setBusy(button, busy) {
  button.disabled = busy;
  button.classList.toggle('loading', busy);
}

async function postForm(url, values) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'X-Requested-With': 'XMLHttpRequest',
      'Accept': 'application/json'
    },
    body: new URLSearchParams(values)
  });
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('Réponse invalide du serveur.');
  }
  if (!response.ok || !data.success) {
    const error = new Error(data.message || 'La demande a échoué.');
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

function validateRegistration() {
  formSubmitted = true;
  const nameValid = isNomValid(nomInput.value);
  const firstNameValid = isNomValid(prenomInput.value);
  const mailValid = isMailValid(mailInput.value);
  const phoneValid = isTelValid();
  const sectorValid = isSecteurValid(secteurInput.value);
  const passwordValid = registrationPassword.value.length >= 10
    && new TextEncoder().encode(registrationPassword.value).length <= 72;
  const privacyConsentValid = privacyConsent.checked;

  setFieldState(nomInput, errNom, nameValid);
  setFieldState(prenomInput, errPrenom, firstNameValid);
  setFieldState(mailInput, errMail, mailValid);
  setFieldState(telInput, errTel, phoneValid);
  setFieldState(secteurInput, errSecteur, sectorValid);
  errPassword.style.display = passwordValid ? 'none' : 'block';
  registrationPassword.classList.toggle('invalid', !passwordValid);
  errPrivacyConsent.style.display = privacyConsentValid ? 'none' : 'block';
  return nameValid && firstNameValid && mailValid && phoneValid && sectorValid
    && passwordValid && privacyConsentValid;
}

function finishLogin(data, trackingLabel) {
  const fullName = [data.nom, data.prenom].filter(Boolean).join(' ');
  SUIVI.reinitialiser();
  SUIVI.definirProspect(fullName, data.tel, data.email, data.secteur);
  SUIVI.ajouterAction('Connexion au catalogue');
  SUIVI.envoyer(trackingLabel + ' - ' + data.email);
  if (window.CTTrackEvent) window.CTTrackEvent('connection', trackingLabel);
  if (window.CTLoader) CTLoader.show('Connexion en cours…');
  window.location.href = 'liste-pole.html';
}

registrationForm.addEventListener('submit', async function (event) {
  event.preventDefault();
  if (!validateRegistration()) return;

  const button = registrationForm.querySelector('.primary-button');
  const message = document.getElementById('registrationMessage');
  setBusy(button, true);
  try {
    const data = await postForm('../backend/enregistrer.php', {
      nom: nomInput.value.trim(),
      prenom: prenomInput.value.trim(),
      mail: mailInput.value.trim(),
      secteur: secteurInput.value.trim(),
      tel: getInternationalPhone(),
      password: registrationPassword.value,
      privacy_consent: privacyConsent.checked ? '1' : ''
    });
    SUIVI.reinitialiser();
    const fullName = [nomInput.value.trim(), prenomInput.value.trim()].join(' ');
    SUIVI.definirProspect(fullName, getInternationalPhone(), mailInput.value.trim(), secteurInput.value.trim());
    SUIVI.ajouterAction('Connexion au catalogue');
    SUIVI.envoyer('Nouveau prospect - ' + fullName);
    if (window.CTTrackEvent) window.CTTrackEvent('connection', 'Inscription au catalogue');
    if (window.CTLoader) CTLoader.show('Connexion en cours…');
    window.location.href = 'liste-pole.html';
  } catch (error) {
    if (error.data && error.data.existingClient) {
      setPanel('login');
      document.getElementById('loginEmail').value = mailInput.value.trim();
      showMessage(document.getElementById('loginMessage'), error.message, 'error');
    } else {
      showMessage(message, error.message || "Impossible de créer le compte. Réessayez.", 'error');
    }
  } finally {
    setBusy(button, false);
  }
});

loginForm.addEventListener('submit', async function (event) {
  event.preventDefault();
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const button = loginForm.querySelector('.primary-button');
  const message = document.getElementById('loginMessage');
  if (!isMailValid(email) || password === '') {
    showMessage(message, 'Saisissez une adresse e-mail et un mot de passe valides.', 'error');
    return;
  }

  setBusy(button, true);
  try {
    const data = await postForm('../backend/verifier-client.php', {
      action: 'login',
      mail: email,
      password: password
    });
    finishLogin(data, 'Connexion client');
  } catch (error) {
    showMessage(message, error.message || 'Connexion impossible.', 'error');
  } finally {
    setBusy(button, false);
  }
});
