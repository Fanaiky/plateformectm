(function () {
  const storageKey = "ctmotors-theme";
  const savedTheme = localStorage.getItem(storageKey);
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const initialTheme = savedTheme || (prefersDark ? "dark" : "light");

  document.documentElement.dataset.theme = initialTheme;

  function updateLogos() {
    const isDark = document.documentElement.dataset.theme === "dark";

    document.querySelectorAll("[data-theme-logo]").forEach(function (logo) {
      logo.src = isDark
        ? "assets/images/Logo CTmotors Fond Noir.webp"
        : "assets/images/Logo CTmotors Fond Blanc.webp";
    });
    document.querySelectorAll("[data-theme-logo-light]").forEach(function (logo) {
      logo.src = isDark ? logo.dataset.themeLogoDark : logo.dataset.themeLogoLight;
    });
  }

  function updateButton(button) {
    const isDark = document.documentElement.dataset.theme === "dark";
    button.childNodes.forEach(function (node) {
      if (node.nodeType === Node.TEXT_NODE) node.remove();
    });
    button.setAttribute("aria-pressed", String(isDark));
    button.setAttribute("aria-label", isDark ? "Activer le mode clair" : "Activer le mode sombre");
    button.title = isDark ? "Activer le mode clair" : "Activer le mode sombre";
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
      document.dispatchEvent(new CustomEvent("ctmotors-theme-change"));
      updateButton(button);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupThemeToggle);
  } else {
    setupThemeToggle();
  }
})();
