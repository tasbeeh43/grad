(function () {
  "use strict";

  const ICONS = {
    upcoming: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M12 11v4M10 13h4"/></svg>',
    done: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M5 12l4 4L19 6"/></svg>',
    cancelled: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  };
  const DOCTOR_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><path d="M6 8h12v11H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>';

  function classifyStatus(status) {
    const s = (status || "").toLowerCase();
    if (s === "cancelled") return "cancelled";
    if (s === "confirmed" || s === "completed" || s === "done") return "completed";
    return "upcoming";
  }

  function badgeInfo(status) {
    const s = (status || "").toLowerCase();
    if (s === "cancelled") return { label: "Cancelled", cls: "visit-card__badge--cancelled" };
    if (s === "confirmed" || s === "completed" || s === "done") return { label: "Done", cls: "visit-card__badge--done" };
    return { label: "Upcoming", cls: "visit-card__badge--upcoming" };
  }

  function iconVariant(status) {
    const s = (status || "").toLowerCase();
    if (s === "cancelled") return { html: ICONS.cancelled, cls: "visit-card__icon--cancelled" };
    if (s === "confirmed" || s === "completed" || s === "done") return { html: ICONS.done, cls: "visit-card__icon--done" };
    return { html: ICONS.upcoming, cls: "visit-card__icon--calendar" };
  }

  function formatDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
      + " · " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
  }

  function renderCard(appt) {
    const cat = classifyStatus(appt.status);
    const badge = badgeInfo(appt.status);
    const icon = iconVariant(appt.status);
    const doctorName = appt.doctor?.name ? "Dr. " + appt.doctor.name : "";

    const li = document.createElement("li");
    li.className = "visit-card";
    li.dataset.status = cat;

    li.innerHTML =
      '<span class="visit-card__icon ' + icon.cls + '" aria-hidden="true">' + icon.html + '</span>' +
      '<div class="visit-card__body">' +
        '<p class="visit-card__datetime">' + formatDate(appt.appointment_at) + '</p>' +
        '<p class="visit-card__treatment">' + (appt.type || "Appointment") + '</p>' +
        (doctorName ? '<p class="visit-card__doctor">' + DOCTOR_ICON + ' ' + doctorName + '</p>' : '') +
      '</div>' +
      '<span class="visit-card__badge ' + badge.cls + '">' + badge.label + '</span>';

    return li;
  }

  let allAppointments = [];

  function applyFilter(filter) {
    const list = document.getElementById("visitHistoryList");
    const empty = document.getElementById("visitHistoryEmpty");
    if (!list) return;
    list.innerHTML = "";

    const filtered = allAppointments.filter((a) => {
      if (filter === "all") return true;
      return classifyStatus(a.status) === filter;
    });

    filtered.forEach((a) => list.appendChild(renderCard(a)));
    if (empty) empty.hidden = filtered.length > 0;
  }

  function wireFilters() {
    const buttons = Array.prototype.slice.call(document.querySelectorAll(".visit-filter"));
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        buttons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-selected", active ? "true" : "false");
        });
        applyFilter(btn.dataset.filter || "all");
      });
    });
  }

  async function loadFromAPI() {
    const empty = document.getElementById("visitHistoryEmpty");
    if (typeof patientApiRequest !== "function") {
      if (empty) empty.hidden = false;
      return;
    }
    try {
      const data = await patientApiRequest("/patient/appointments");
      allAppointments = Array.isArray(data) ? data : [];
    } catch (err) {
      console.error("Failed to load visit history:", err);
      allAppointments = [];
    }
    applyFilter("all");
  }

  function init() {
    wireFilters();
    loadFromAPI();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
