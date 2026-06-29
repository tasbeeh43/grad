/**
 * Doctor Patients page — live list from GET /api/patients + search.
 */
(function () {
  "use strict";

  const menuBtn = document.getElementById("menuBtn");
  const sidebar = document.getElementById("sidebar");
  const searchInput = document.getElementById("patientsSearchInput");
  const listEl = document.getElementById("patientsRecentList");
  const totalCountEl = document.getElementById("patientsTotalCount");
  const totalStatEl = document.getElementById("patientsTotalStat");
  const totalBadgeEl = document.getElementById("patientsTotalBadge");

  const avatarClasses = ["", " patients-recent__avatar--green", " patients-recent__avatar--orange"];
  let searchTimer = null;
  let allPatients = [];

  const initialsFromName = (name = "") => {
    const parts = String(name).trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "PT";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const formatDate = (value) => {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  };

  const formatRelative = (value) => {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    const diffMs = Date.now() - date.getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins} min ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} hr ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
    return formatDate(value);
  };

  const setText = (el, text) => {
    if (el) el.textContent = text;
  };

  const renderCounts = (count) => {
    const value = String(count);
    setText(totalCountEl, value);
    setText(totalStatEl, value);
    if (totalBadgeEl) totalBadgeEl.hidden = count === 0;
  };

  const renderEmpty = (message) => {
    if (!listEl) return;
    listEl.innerHTML =
      `<li class="patients-recent__item patients-recent__item--empty">` +
      `<p class="patients-recent__empty">${message}</p></li>`;
  };

  const renderPatientRow = (patient, index) => {
    const avatarClass = avatarClasses[index % avatarClasses.length];
    const detail = [
      patient.case_status || "Under Treatment",
      patient.phone || "No phone",
      patient.last_visit ? `Last visit ${formatDate(patient.last_visit)}` : null,
    ]
      .filter(Boolean)
      .join(" · ");
    const when = formatRelative(patient.created_at || patient.last_visit);
    const href = `doctor-patient-profile.html?type=walkin&id=${patient.id}`;

    return (
      `<li class="patients-recent__item">` +
      `<a class="patients-recent__link" href="${href}">` +
      `<span class="patients-recent__avatar${avatarClass}" aria-hidden="true">${initialsFromName(patient.name)}</span>` +
      `<div class="patients-recent__body">` +
      `<p class="patients-recent__name">${patient.name || "Patient"}</p>` +
      `<p class="patients-recent__detail">${detail}</p>` +
      `</div>` +
      `<time class="patients-recent__time">${when}</time>` +
      `</a></li>`
    );
  };

  const renderList = (patients) => {
    if (!listEl) return;
    if (!patients.length) {
      const query = (searchInput?.value || "").trim();
      renderEmpty(
        query
          ? `No patients match "${query}". Try another name.`
          : 'No patients yet. Click "+ Add Patient" to register your first walk-in.'
      );
      return;
    }
    listEl.innerHTML = patients.map(renderPatientRow).join("");
  };

  const loadPatients = async (search = "") => {
    const filters = {};
    const trimmed = search.trim();
    if (trimmed) filters.search = trimmed;

    const patients = await DoctorWorkflowData.getPatients(filters);
    allPatients = Array.isArray(patients) ? patients : [];

    if (!trimmed) renderCounts(allPatients.length);
    renderList(allPatients);
  };

  const scheduleSearch = () => {
    if (searchTimer) window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => {
      loadPatients(searchInput?.value || "").catch(() => {
        renderEmpty("Could not load patients. Check that Laravel is running.");
      });
    }, 300);
  };

  if (menuBtn && sidebar) {
    menuBtn.addEventListener("click", () => sidebar.classList.toggle("open"));
  }

  searchInput?.addEventListener("input", scheduleSearch);

  document.addEventListener("DOMContentLoaded", async () => {
    if (window.dentScanDoctorAuthReady) {
      await window.dentScanDoctorAuthReady;
    }
    if (typeof getDoctorToken === "function" && !getDoctorToken()) return;

    try {
      await loadPatients();
      DoctorWorkflowData.getAppointments()
        .then((appointments) => {
          const upcomingEl = document.getElementById("patientsUpcomingStat");
          const count = Array.isArray(appointments) ? appointments.length : 0;
          if (upcomingEl) upcomingEl.textContent = String(count);
        })
        .catch(() => {});
    } catch (_) {
      renderEmpty("Could not load patients. Check that Laravel is running.");
    }
  });
})();
