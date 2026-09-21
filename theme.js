(function () {
  const storageKey = "ctmotors-theme";
  const savedTheme = localStorage.getItem(storageKey);
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const initialTheme = savedTheme || (prefersDark ? "dark" : "light");

  document.documentElement.dataset.theme = initialTheme;

  function updateLogos() {
    const isDark = document.documentElement.dataset.theme === "dark";
    const logoPath = isDark
      ? "images/Logo CTmotors Fond Noir.webp"
      : "images/Logo CTmotors Fond Blanc.webp";

    document.querySelectorAll("[data-theme-logo]").forEach(function (logo) {
      logo.src = logoPath;
    });
  }

  function updateButton(button) {
    const isDark = document.documentElement.dataset.theme === "dark";
    button.textContent = isDark ? "☀ Mode clair" : "☾ Mode sombre";
    button.setAttribute("aria-pressed", String(isDark));
    button.setAttribute("aria-label", isDark ? "Activer le mode clair" : "Activer le mode sombre");
  }

  function setupThemeToggle() {
    const button = document.querySelector(".theme-toggle");
    if (!button) return;

    updateLogos();
    updateButton(button);
    button.addEventListener("click", function () {
      const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = nextTheme;
      localStorage.setItem(storageKey, nextTheme);
      updateLogos();
      updateButton(button);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupThemeToggle);
  } else {
    setupThemeToggle();
  }
})();
