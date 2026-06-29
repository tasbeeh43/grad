/**
 * Doctor portal sidebar — DOCTORS PORTAL layout with logout at bottom.
 */
(function () {
  const ICONS = {
    dashboard:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    calendar:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="17" rx="3.5"/><path d="M8.5 2.75v3.25M15.5 2.75v3.25"/><path d="M3.5 10.5h17"/></svg>',
    users:
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8.75 10.25a3.25 3.25 0 1 0 0-6.5 3.25 3.25 0 0 0 0 6.5zm-6 9.5V18.5c0-2.6 2.46-4.75 5.5-4.75h.5c3.04 0 5.5 2.15 5.5 4.75v1.25h-11.5z"/><path d="M16.5 10.75a2.75 2.75 0 1 0 0-5.5 2.75 2.75 0 0 0 0 5.5zm-1 8.75v-1.1c0-2.05 1.6-3.85 3.75-3.85h.25c2.15 0 3.75 1.8 3.75 3.85v1.1h-7.75z"/></svg>',
    logout:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/></svg>',
  };

  const NAV = [
    { href: "doctor-dashboard.html", label: "Dashboard", icon: "dashboard" },
    { href: "doctor-appointments.html", label: "Appointments", icon: "calendar" },
    { href: "doctor-patients.html", label: "Patients", icon: "users" },
    { href: "doctor-ai-analysis.html", label: "X-Ray AI", icon: "xray" },
    { href: "doctor-settings.html", label: "Settings", icon: "gear" },
  ];

  function getIconMarkup(icon) {
    if (icon === "xray") {
      return (
        '<span class="nav-icon nav-icon--xray">' +
        '<img src="images/icon-sidebar-xray.png" alt="" width="24" height="18" decoding="async">' +
        "</span>"
      );
    }
    if (icon === "gear") {
      return (
        '<span class="nav-icon nav-icon--settings">' +
        '<img src="images/icon-sidebar-settings.png" alt="" width="24" height="24" decoding="async">' +
        "</span>"
      );
    }
    return '<span class="nav-icon">' + (ICONS[icon] || "") + "</span>";
  }

  function renderSidebar() {
    const root = document.getElementById("sidebar");
    if (!root || root.dataset.dsSidebar === "3") return;
    root.dataset.dsSidebar = "3";
    root.classList.add("doctor-portal-sidebar");

    root.innerHTML =
      '<div class="portal-sidebar__brand">' +
      '<img src="images/logo-forgot-password.png" alt="" width="44" height="44" decoding="async">' +
      "<span>DOCTORS PORTAL</span>" +
      "</div>" +
      '<nav class="portal-sidebar__nav sidebar-nav" aria-label="Doctor portal">' +
      NAV.map(function (item) {
        return (
          '<a href="' +
          item.href +
          '">' +
          getIconMarkup(item.icon) +
          item.label +
          "</a>"
        );
      }).join("") +
      "</nav>" +
      '<a href="doctor-logout.html" class="portal-sidebar__logout logout" data-logout>' +
      '<span class="nav-icon">' +
      ICONS.logout +
      "</span>" +
      "Log out" +
      "</a>";
  }

  function wireMobileDismiss() {
    const sidebar = document.getElementById("sidebar");
    const shell =
      document.querySelector(".doctor-dash-shell") ||
      document.querySelector(".dashboard-shell");
    if (!sidebar || !shell || shell.dataset.dsSidebarDismiss === "1") return;
    shell.dataset.dsSidebarDismiss = "1";

    const syncShell = function () {
      shell.classList.toggle("sidebar-open", sidebar.classList.contains("open"));
    };
    syncShell();
    new MutationObserver(syncShell).observe(sidebar, {
      attributes: true,
      attributeFilter: ["class"],
    });

    document.addEventListener("click", function (event) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (window.matchMedia("(min-width: 1101px)").matches) return;
      if (!sidebar.classList.contains("open")) return;

      const menuBtn = document.getElementById("menuBtn");
      if (sidebar.contains(target) || menuBtn?.contains(target)) return;

      sidebar.classList.remove("open");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      renderSidebar();
      wireMobileDismiss();
    });
  } else {
    renderSidebar();
    wireMobileDismiss();
  }
})();
