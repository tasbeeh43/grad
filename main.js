const header = document.querySelector(".site-header");
const menuToggle = document.querySelector(".menu-toggle");
const navAnchors = document.querySelectorAll(".site-nav a, .nav-auth a");

if (menuToggle && header) {
  menuToggle.addEventListener("click", () => {
    const isOpen = header.classList.toggle("menu-open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });
}

navAnchors.forEach((link) => {
  link.addEventListener("click", () => {
    if (header?.classList.contains("menu-open")) {
      header.classList.remove("menu-open");
      menuToggle?.setAttribute("aria-expanded", "false");
    }
  });
});
