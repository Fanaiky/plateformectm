(function () {
  const pagePath = window.location.pathname || '/';
  const consentKey = 'ctmotors-consent';
  let trackingStarted = false;
  let visibleSince = null;
  let untrackedMilliseconds = 0;

  function consentementAccorde() {
    try { return localStorage.getItem(consentKey) === 'accepted'; }
    catch (error) { return false; }
  }

  function envoyer(action, payload, keepalive = false) {
    if (!consentementAccorde()) return;
    fetch('../backend/dashboard-api.php?action=' + action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive
    }).catch((error) => {
      console.error('Échec de l’enregistrement du suivi :', error);
    });
  }

  function trackView() {
    envoyer('visit', { page: pagePath });
  }

  function trackTimeSpent() {
    if (!consentementAccorde()) {
      visibleSince = null;
      untrackedMilliseconds = 0;
      return;
    }
    if (visibleSince === null) return;

    untrackedMilliseconds += Date.now() - visibleSince;
    visibleSince = null;
    const timeSpentSeconds = Math.floor(untrackedMilliseconds / 1000);
    if (timeSpentSeconds <= 0) return;
    untrackedMilliseconds -= timeSpentSeconds * 1000;
    envoyer('time', { page: pagePath, timeSpent: timeSpentSeconds }, true);
  }

  function startTracking() {
    if (!consentementAccorde() || pagePath.includes('dashboard.html')) return;

    if (!trackingStarted) {
      trackingStarted = true;
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden') {
          trackTimeSpent();
        } else if (consentementAccorde() && visibleSince === null) {
          visibleSince = Date.now();
        }
      });
      window.addEventListener('pagehide', trackTimeSpent);
    }

    visibleSince = Date.now();
    window.CTTrackEvent = function (type, subject) {
      if (!consentementAccorde()) return;
      envoyer('event', {
        type,
        page: pagePath,
        subject: typeof subject === 'string' ? subject.slice(0, 200) : ''
      });
    };
    trackView();
  }

  document.addEventListener('ctmotors-consent-updated', function () {
    if (!consentementAccorde()) {
      visibleSince = null;
      untrackedMilliseconds = 0;
      return;
    }
    startTracking();
  });

  startTracking();
})();