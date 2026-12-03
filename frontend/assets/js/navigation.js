const productsDropdown = document.querySelector(".nav-dropdown");
const productsToggle = productsDropdown?.querySelector(".nav-dropdown-toggle");
const productsMenu = productsDropdown?.querySelector(".nav-dropdown-menu");

if (productsDropdown && productsToggle && productsMenu) {
  function closeProductsMenu(returnFocus = false) {
    productsMenu.hidden = true;
    productsToggle.setAttribute("aria-expanded", "false");
    if (returnFocus) productsToggle.focus();
  }

  productsToggle.addEventListener("click", () => {
    const isOpen = productsToggle.getAttribute("aria-expanded") === "true";
    productsToggle.setAttribute("aria-expanded", String(!isOpen));
    productsMenu.hidden = isOpen;
  });

  productsMenu.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeProductsMenu();
  });

  document.addEventListener("click", (event) => {
    if (!productsDropdown.contains(event.target)) closeProductsMenu();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && productsToggle.getAttribute("aria-expanded") === "true") {
      closeProductsMenu(true);
    }
  });
}
