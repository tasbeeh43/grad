(function () {
  const active = document.body.dataset.patientNav;
  if (!active) return;

  document.querySelectorAll(".patient-bottom-nav__item").forEach((item) => {
    const isMatch = item.dataset.nav === active;
    item.classList.toggle("is-active", isMatch);
    if (isMatch) {
      item.setAttribute("aria-current", "page");
    } else {
      item.removeAttribute("aria-current");
    }
  });
})();
