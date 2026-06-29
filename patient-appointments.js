(function () {
  "use strict";

  const STATUS_PRESETS = {
    confirmed: { label: "Approved", className: "appt-status--approved" },
    approved:  { label: "Approved", className: "appt-status--approved" },
    pending:   { label: "Waiting",  className: "appt-status--waiting"  },
    waiting:   { label: "Waiting",  className: "appt-status--waiting"  },
    cancelled: { label: "Cancel",   className: "appt-status--cancel"   },
    canceled:  { label: "Cancel",   className: "appt-status--cancel"   },
  };

  const DAY_NAMES = [
    "Sunday", "Monday", "Tuesday", "Wednesday",
    "Thursday", "Friday", "Saturday",
  ];

  function formatDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    return d.getDate() + "-" + (d.getMonth() + 1) + "-" + d.getFullYear();
  }

  function formatTime(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
  }

  function getStatusPreset(status) {
    const key = String(status || "").toLowerCase();
    return STATUS_PRESETS[key] || STATUS_PRESETS.pending;
  }

  function isFuture(appt) {
    const d = new Date(appt.appointment_at);
    return d.getTime() >= Date.now();
  }

  function renderCard(appt) {
    const d = new Date(appt.appointment_at);
    const dayName = DAY_NAMES[d.getDay()] || "";
    const dateText = formatDate(appt.appointment_at);
    const timeText = formatTime(appt.appointment_at);
    const type = appt.type || "Appointment";
    const status = getStatusPreset(appt.status);

    const card = document.createElement("article");
    card.className = "appt-card";
    card.dataset.id = appt.id || "";

    card.innerHTML =
      '<p class="appt-label">Date and time</p>' +
      '<p class="appt-datetime">' +
        '<span>' + dayName + ' <strong>' + dateText + '</strong> at</span>' +
        '<span class="appt-time">' + timeText + '</span>' +
      '</p>' +
      '<p class="appt-label">Type of examinations</p>' +
      '<p class="appt-reason">' + type + '</p>' +
      '<span class="appt-status ' + status.className + '">' + status.label + '</span>';

    return card;
  }

  function render(filter, allAppointments) {
    const grid = document.querySelector("[data-appointments-grid]");
    const empty = document.querySelector("[data-appointments-empty]");
    if (!grid) return;

    const filtered = (allAppointments || [])
      .filter(function (a) { return filter === "future" ? isFuture(a) : !isFuture(a); })
      .sort(function (a, b) {
        var da = new Date(a.appointment_at).getTime();
        var db = new Date(b.appointment_at).getTime();
        return filter === "future" ? da - db : db - da;
      });

    grid.innerHTML = "";
    filtered.forEach(function (appt) { grid.appendChild(renderCard(appt)); });

    if (empty) {
      var isEmpty = filtered.length === 0;
      empty.hidden = !isEmpty;
      grid.style.display = isEmpty ? "none" : "";
    }
  }

  function wireTabs(allAppointments) {
    var tabs = Array.prototype.slice.call(document.querySelectorAll(".appointments-tab"));
    if (!tabs.length) return;

    function setActive(tab) {
      tabs.forEach(function (t) {
        var isActive = t === tab;
        t.classList.toggle("is-active", isActive);
        t.setAttribute("aria-selected", isActive ? "true" : "false");
      });
      render(tab.dataset.filter || "future", allAppointments);
    }

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () { setActive(tab); });
    });
  }

  async function init() {
    var appointments = [];

    if (typeof patientApiRequest === "function") {
      try {
        var data = await patientApiRequest("/patient/appointments");
        appointments = Array.isArray(data) ? data : [];
      } catch (err) {
        console.error("Failed to load appointments:", err);
      }
    }

    wireTabs(appointments);
    render("future", appointments);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
