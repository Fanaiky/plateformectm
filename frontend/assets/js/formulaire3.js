const nomInput = document.getElementById('nom');
const prenomInput = document.getElementById('prenom');
const mailInput = document.getElementById('mail');
const telInput = document.getElementById('tel');
const telCountryInput = document.getElementById('telCountry');
const telCountryFlag = document.getElementById('telCountryFlag');
const telDialCode = document.getElementById('telDialCode');
const secteurInput = document.getElementById('secteur');
const registrationPassword = document.getElementById('registrationPassword');
const errNom = document.getElementById('errNom');
const errPrenom = document.getElementById('errPrenom');
const errMail = document.getElementById('errMail');
const errTel = document.getElementById('errTel');
const errSecteur = document.getElementById('errSecteur');
const errPassword = document.getElementById('errPassword');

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
const loginCodeForm = document.getElementById('loginCodeForm');
const activationForm = document.getElementById('activationForm');
const activationEmailField = document.getElementById('activationEmailField');
const activationCodeField = document.getElementById('activationCodeField');
const activationPasswordField = document.getElementById('activationPasswordField');
const activationSubmit = document.getElementById('activationSubmit');
const resendActivationCode = document.getElementById('resendActivationCode');
const activationEmail = document.getElementById('activationEmail');

function setPanel(panel) {
  const showRegistration = panel === 'registration';
  registrationPanel.hidden = !showRegistration;
  loginPanel.hidden = showRegistration;
  if (!showRegistration) resetLoginSteps();
}

function resetLoginSteps() {
  loginForm.hidden = false;
  loginCodeForm.hidden = true;
  activationForm.hidden = true;
  resetActivationSteps();
}

function resetActivationSteps() {
  activationEmailField.hidden = false;
  activationEmail.required = true;
  activationCodeField.hidden = true;
  activationPasswordField.hidden = true;
  document.getElementById('activationCode').value = '';
  document.getElementById('activationPassword').value = '';
  document.getElementById('activationCode').required = false;
  document.getElementById('activationPassword').required = false;
  activationSubmit.textContent = 'Envoyer un code';
  resendActivationCode.hidden = true;
}

showRegistrationButton.addEventListener('click', () => setPanel('registration'));
showLoginButton.addEventListener('click', () => setPanel('login'));
document.getElementById('showActivation').addEventListener('click', () => {
  loginForm.hidden = true;
  activationForm.hidden = false;
  activationEmail.value = document.getElementById('loginEmail').value.trim();
});
document.getElementById('backToLogin').addEventListener('click', () => {
  resetActivationSteps();
  activationForm.hidden = true;
  loginForm.hidden = false;
});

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

  setFieldState(nomInput, errNom, nameValid);
  setFieldState(prenomInput, errPrenom, firstNameValid);
  setFieldState(mailInput, errMail, mailValid);
  setFieldState(telInput, errTel, phoneValid);
  setFieldState(secteurInput, errSecteur, sectorValid);
  errPassword.style.display = passwordValid ? 'none' : 'block';
  registrationPassword.classList.toggle('invalid', !passwordValid);
  return nameValid && firstNameValid && mailValid && phoneValid && sectorValid && passwordValid;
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
      password: registrationPassword.value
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
    if (!data.code_required) {
      finishLogin(data, 'Connexion client');
      return;
    }

    document.getElementById('loginCodeEmail').value = email;
    loginForm.hidden = true;
    loginCodeForm.hidden = false;
    showMessage(document.getElementById('loginCodeMessage'), 'Code envoyé. Vérifiez votre messagerie.', 'success');
  } catch (error) {
    showMessage(message, error.message || 'Connexion impossible.', 'error');
  } finally {
    setBusy(button, false);
  }
});

loginCodeForm.addEventListener('submit', async function (event) {
  event.preventDefault();
  const button = loginCodeForm.querySelector('.primary-button');
  setBusy(button, true);
  try {
    const data = await postForm('../backend/verifier-client.php', {
      action: 'verify_code',
      mail: document.getElementById('loginCodeEmail').value,
      code: document.getElementById('loginCode').value.trim()
    });
    finishLogin(data, 'Connexion client');
  } catch (error) {
    showMessage(document.getElementById('loginCodeMessage'), error.message || 'Code invalide.', 'error');
  } finally {
    setBusy(button, false);
  }
});

activationForm.addEventListener('submit', async function (event) {
  event.preventDefault();
  const message = document.getElementById('activationMessage');
  const email = activationEmail.value.trim();
  const button = activationForm.querySelector('.primary-button');
  if (!isMailValid(email)) {
    showMessage(message, 'Veuillez saisir une adresse e-mail valide.', 'error');
    return;
  }

  setBusy(button, true);
  try {
    if (activationCodeField.hidden) {
      await postForm('../backend/verifier-client.php', {
        action: 'send_activation_code',
        mail: email
      });
      activationEmailField.hidden = true;
      activationEmail.required = false;
      activationCodeField.hidden = false;
      activationPasswordField.hidden = false;
      document.getElementById('activationCode').required = true;
      document.getElementById('activationPassword').required = true;
      activationSubmit.textContent = 'Activer mon compte';
      resendActivationCode.hidden = false;
      showMessage(message, 'Si cette adresse est associée à un compte, un code lui a été envoyé.', 'success');
      return;
    }

    const data = await postForm('../backend/verifier-client.php', {
      action: 'activate_account',
      mail: email,
      code: document.getElementById('activationCode').value.trim(),
      password: document.getElementById('activationPassword').value
    });
    finishLogin(data, 'Activation du compte client');
  } catch (error) {
    showMessage(message, error.message || "Impossible de vérifier le compte.", 'error');
  } finally {
    setBusy(button, false);
  }
});

async function resendCode(email, messageElement, button) {
  setBusy(button, true);
  try {
    await postForm('../backend/verifier-client.php', {
      action: 'resend_code',
      mail: email
    });
    showMessage(messageElement, 'Un nouveau code vous a été envoyé.', 'success');
  } catch (error) {
    showMessage(messageElement, error.message || "Impossible d'envoyer un nouveau code.", 'error');
  } finally {
    setBusy(button, false);
  }
}

document.getElementById('resendLoginCode').addEventListener('click', function () {
  resendCode(
    document.getElementById('loginCodeEmail').value,
    document.getElementById('loginCodeMessage'),
    this
  );
});
resendActivationCode.addEventListener('click', function () {
  resendCode(activationEmail.value.trim(), document.getElementById('activationMessage'), this);
});
