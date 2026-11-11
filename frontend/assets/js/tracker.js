(function () {
  const pagePath = window.location.pathname || '/';

  // 1. Exclure la page d'administration du tracking
  if (pagePath.includes('dashboard.html')) {
    return; // Interrompt l'exécution du script
  }

  let visibleSince = Date.now();
  let untrackedMilliseconds = 0;

  window.CTTrackEvent = function (type, subject) {
    const payload = {
      type,
      page: pagePath,
      subject: typeof subject === 'string' ? subject.slice(0, 200) : ''
    };
    fetch('../backend/dashboard-api.php?action=event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).catch((error) => {
      console.error('Échec de l’enregistrement de l’activité du dashboard :', error);
    });
  };

  // 3. Enregistrer immédiatement la visite au chargement
  function trackView() {
    fetch('../backend/dashboard-api.php?action=visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ page: pagePath })
    }).catch(() => {
      console.error('Échec de l’enregistrement de la visite.');
    });
  }

  // 4. Comptabiliser uniquement le temps passé à consulter la page.
  function trackTimeSpent() {
    if (visibleSince === null) return;

    untrackedMilliseconds += Date.now() - visibleSince;
    visibleSince = null;
    const timeSpentSeconds = Math.floor(untrackedMilliseconds / 1000);
    if (timeSpentSeconds <= 0) return;
    untrackedMilliseconds -= timeSpentSeconds * 1000;

    fetch('../backend/dashboard-api.php?action=time', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ page: pagePath, timeSpent: timeSpentSeconds }),
      keepalive: true
    }).catch((error) => {
      console.error('Échec de l’enregistrement du temps passé :', error);
    });
  }

  // Lancer le suivi de la visite initiale
  trackView();

  // Écouter le changement de visibilité (fermeture/changement d'onglet)
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') {
      trackTimeSpent();
    } else if (visibleSince === null) {
      visibleSince = Date.now();
    }
  });
  window.addEventListener('pagehide', trackTimeSpent);
})();