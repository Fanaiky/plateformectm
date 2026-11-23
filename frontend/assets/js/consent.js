(function () {
  const consentKey = 'ctmotors-consent';
  const trackingKeys = [
    'cti_suivi',
    'cti_catalogue_clicks_v1',
    'cti_catalogue_clicks_pending_since',
    'cti_catalogue_clicks_last_attempt'
  ];

  const style = document.createElement('style');
  style.textContent = `
    .ct-consent-banner {
      position: fixed;
      z-index: 10000;
      inset: auto 1rem 1rem;
      max-width: 720px;
      margin-inline: auto;
      padding: 1.25rem;
      color: #17211b;
      background: #fff;
      border: 1px solid #68756c;
      border-radius: 12px;
      box-shadow: 0 8px 32px rgb(0 0 0 / 24%);
      font: 16px/1.5 system-ui, sans-serif;
    }
    .ct-consent-banner[hidden] { display: none; }
    .ct-consent-banner h2 { margin: 0 0 .5rem; font-size: 1.15rem; }
    .ct-consent-banner p { margin: 0 0 1rem; }
    .ct-consent-actions { display: flex; flex-wrap: wrap; gap: .75rem; }
    .ct-consent-actions button {
      flex: 1 1 10rem;
      min-height: 44px;
      padding: .6rem 1rem;
      color: #17211b;
      background: #fff;
      border: 2px solid #1d5b37;
      border-radius: 8px;
      font: inherit;
      font-weight: 700;
      cursor: pointer;
    }
    .ct-consent-actions button[data-choice="accept"] {
      color: #fff;
      background: #1d5b37;
    }
    .ct-consent-actions button:focus-visible,
    .ct-consent-link:focus-visible { outline: 3px solid #d27600; outline-offset: 3px; }
    .ct-consent-link { margin-inline-end: 1rem; }
    .ct-consent-footer { padding: 1rem; text-align: center; }
    .ct-consent-footer .ct-consent-link { margin: 0; }
    @media (prefers-color-scheme: dark) {
      .ct-consent-banner { color: #f4f7f4; background: #17211b; border-color: #aab7ad; }
      .ct-consent-actions button { color: #f4f7f4; background: #17211b; }
      .ct-consent-actions button[data-choice="accept"] { color: #17211b; background: #9fe0ae; border-color: #9fe0ae; }
    }
  `;
  document.head.appendChild(style);

  const banner = document.createElement('aside');
  banner.className = 'ct-consent-banner';
  banner.setAttribute('role', 'region');
  banner.setAttribute('aria-labelledby', 'ct-consent-title');
  banner.setAttribute('aria-describedby', 'ct-consent-description');
  banner.hidden = true;

  const title = document.createElement('h2');
  title.id = 'ct-consent-title';
  title.textContent = 'Vos choix de suivi';

  const description = document.createElement('p');
  description.id = 'ct-consent-description';
  description.textContent = 'Le suivi facultatif enregistre les pages consultées et certaines actions dans ce navigateur. Accepter autorise ce suivi et les e-mails de suivi via EmailJS. Refuser désactive le suivi et efface les données de suivi enregistrées dans ce navigateur. Les données nécessaires au traitement d’une demande envoyée, comme un essai routier, peuvent toujours être enregistrées pour répondre à cette demande. Consultez la politique de confidentialité pour les détails.';
  const policyLink = document.createElement('a');
  policyLink.href = '/confidentialite.html';
  policyLink.textContent = 'Politique de confidentialité';
  policyLink.style.display = 'inline-block';
  policyLink.style.marginBottom = '1rem';

  const actions = document.createElement('div');
  actions.className = 'ct-consent-actions';

  function appliquerChoix(choix) {
    if (choix === 'accepted') {
      try {
        localStorage.setItem(consentKey, choix);
      } catch (error) {
        description.textContent = 'Le choix n’a pas pu être enregistré. Le suivi reste désactivé dans ce navigateur.';
        banner.hidden = false;
        return;
      }
    } else {
      try { localStorage.setItem(consentKey, choix); } catch (error) { }
      try {
        if (window.SUIVI && typeof window.SUIVI.effacerDonneesSuivi === 'function') {
          window.SUIVI.effacerDonneesSuivi();
        } else {
          trackingKeys.forEach((key) => localStorage.removeItem(key));
        }
      } catch (error) {
        trackingKeys.forEach((key) => {
          try { localStorage.removeItem(key); } catch (removeError) { }
        });
      }
    }

    banner.hidden = true;
    document.dispatchEvent(new CustomEvent('ctmotors-consent-updated', { detail: choix }));
  }

  [
    { label: 'Refuser', choice: 'rejected' },
    { label: 'Accepter', choice: 'accepted' }
  ].forEach(({ label, choice }) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.dataset.choice = choice === 'accepted' ? 'accept' : 'reject';
    button.addEventListener('click', () => appliquerChoix(choice));
    actions.appendChild(button);
  });

  banner.append(title, description, policyLink, actions);
  document.body.appendChild(banner);

  function ouvrirGestion(event) {
    if (event) event.preventDefault();
    banner.hidden = false;
    const rejectButton = banner.querySelector('[data-choice="reject"]');
    if (rejectButton) rejectButton.focus();
  }

  document.querySelectorAll('[data-manage-consent]').forEach((link) => {
    link.addEventListener('click', ouvrirGestion);
  });
  if (!document.querySelector('footer')) {
    const footer = document.createElement('footer');
    footer.className = 'ct-consent-footer';
    const manageLink = document.createElement('a');
    manageLink.className = 'ct-consent-link';
    manageLink.href = '#preferences';
    manageLink.textContent = 'Gérer mes choix';
    manageLink.setAttribute('data-manage-consent', '');
    const policyFooterLink = document.createElement('a');
    policyFooterLink.href = '/confidentialite.html';
    policyFooterLink.textContent = 'Politique de confidentialité';
    const legalFooterLink = document.createElement('a');
    legalFooterLink.href = '/mentions-legales.html';
    legalFooterLink.textContent = 'Mentions légales';
    manageLink.addEventListener('click', ouvrirGestion);
    footer.append(manageLink, document.createTextNode(' · '), policyFooterLink,
      document.createTextNode(' · '), legalFooterLink);
    document.body.appendChild(footer);
  }

  let currentChoice = '';
  try { currentChoice = localStorage.getItem(consentKey) || ''; } catch (error) { }
  if (currentChoice !== 'accepted' && currentChoice !== 'rejected') {
    banner.hidden = false;
  }
})();
