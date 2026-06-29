/**
 * Doctor Patient Profile — live data from GET /api/patients/{id}.
 */
(function () {
  "use strict";

  const STORAGE_BASE = "http://127.0.0.1:8000/storage/";
  const main = document.querySelector(".profile-main");
  if (!main) return;

  const tabs = Array.prototype.slice.call(document.querySelectorAll("[data-profile-tab]"));
  const avatar = document.getElementById("profileAvatar");
  const nameEl = document.getElementById("profileName");
  const idEl = document.getElementById("profileId");
  const sourcePill = document.getElementById("profileSourcePill");
  const statusPill = document.getElementById("profileStatusPill");
  const addressEl = document.getElementById("profileAddress");
  const emailField = document.getElementById("profileEmailField");
  const notesField = document.getElementById("doctorNotesField");
  const saveBtn = document.getElementById("saveNotesBtn");
  const deleteBtn = document.getElementById("deleteProfileBtn");
  const historyBody = document.getElementById("treatmentHistoryBody");
  const xrayEmpty = document.getElementById("profileXrayEmpty");

  let currentPatient = null;
  let patientId = null;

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

  const formatGender = (value) => {
    const g = String(value || "").toLowerCase();
    if (g === "male") return "Male";
    if (g === "female") return "Female";
    return value || "—";
  };

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  const getTypeFromUrl = () => {
    try {
      const params = new URLSearchParams(window.location.search);
      const t = (params.get("type") || "").toLowerCase();
      return t === "online" ? "online" : "walkin";
    } catch (_) {
      return "walkin";
    }
  };

  const getPatientIdFromUrl = () => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get("id");
    } catch (_) {
      return null;
    }
  };

  const applyType = (type) => {
    main.setAttribute("data-profile-type", type);

    const lastVisitLabel = document.getElementById("lastVisitLabel");
    if (lastVisitLabel) {
      lastVisitLabel.textContent = type === "walkin" ? "Visit Date" : "Last Visit";
    }

    if (sourcePill) {
      sourcePill.textContent = type === "online" ? "ONLINE" : "WALK-IN";
    }
    if (emailField) {
      emailField.style.display = type === "online" ? "" : "none";
    }

    tabs.forEach((tab) => {
      const active = tab.getAttribute("data-profile-tab") === type;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });

    try {
      const url = new URL(window.location.href);
      url.searchParams.set("type", type);
      if (patientId) url.searchParams.set("id", patientId);
      window.history.replaceState({}, "", url);
    } catch (_) {
      /* ignore */
    }
  };

  const renderAppointments = (patient) => {
    const appointments = Array.isArray(patient.appointments) ? patient.appointments : [];
    const now = Date.now();

    setText("profileLastVisit", formatDate(patient.last_visit));

    const upcoming = appointments
      .filter((item) => {
        const at = new Date(item.appointment_at).getTime();
        return !Number.isNaN(at) && at >= now && String(item.status || "").toLowerCase() !== "cancelled";
      })
      .sort((a, b) => new Date(a.appointment_at).getTime() - new Date(b.appointment_at).getTime());

    const next = upcoming[0];
    setText("profileNextVisit", next ? formatDate(next.appointment_at) : "—");
    const metaEl = document.getElementById("profileNextVisitMeta");
    if (metaEl) {
      metaEl.textContent = next
        ? `${next.type || "Appointment"} · ${next.status || "Pending"}`
        : "No upcoming appointment";
    }
  };

  const renderTreatmentHistory = (patient) => {
    if (!historyBody) return;
    const appointments = Array.isArray(patient.appointments) ? patient.appointments : [];
    const isWalkin = main.getAttribute("data-profile-type") === "walkin";
    const colSpan = isWalkin ? 7 : 6;

    if (!appointments.length) {
      historyBody.innerHTML =
        `<tr><td colspan="${colSpan}" class="history-table__empty">No treatment history yet.</td></tr>`;
      return;
    }

    const sorted = appointments
      .slice()
      .sort((a, b) => new Date(b.appointment_at).getTime() - new Date(a.appointment_at).getTime());

    historyBody.innerHTML = sorted
      .map((item) => {
        const status = String(item.status || "Pending");
        const statusClass =
          status.toLowerCase() === "confirmed"
            ? "history-status--done"
            : status.toLowerCase() === "cancelled"
              ? "history-status--cancelled"
              : "history-status--pending";
        const paymentCell = isWalkin
          ? `<td class="col-payment" data-mode="walkin"><span class="payment-pill payment-pill--paid">—</span></td>`
          : "";

        return (
          `<tr>` +
          `<td class="history-table__date">${formatDate(item.appointment_at)}</td>` +
          `<td>${item.type || "—"}</td>` +
          `<td>—</td>` +
          `<td>Clinic</td>` +
          `<td>—</td>` +
          paymentCell +
          `<td><span class="history-status ${statusClass}">${status}</span></td>` +
          `</tr>`
        );
      })
      .join("");
  };

  const renderScan = (patient) => {
    if (!xrayEmpty) return;
    const textEl = xrayEmpty.querySelector(".xray-empty__text");

    if (!patient.scan_path) {
      if (textEl) textEl.textContent = "No X-rays uploaded for this patient";
      return;
    }

    const scanUrl = `${STORAGE_BASE}${patient.scan_path}`;
    xrayEmpty.innerHTML =
      `<figure class="xray-card xray-card--inline">` +
      `<img class="xray-card__img" src="${scanUrl}" alt="Patient scan">` +
      `<figcaption class="xray-card__date">Uploaded scan</figcaption>` +
      `</figure>`;
  };

  const renderPatient = (patient) => {
    currentPatient = patient;
    patientId = String(patient.id);

    if (avatar) avatar.textContent = initialsFromName(patient.name);
    if (nameEl) nameEl.textContent = patient.name || "Patient";
    if (idEl) idEl.textContent = `#${patient.id}`;
    if (statusPill) statusPill.textContent = (patient.case_status || "Active").toUpperCase();

    setText("profileAge", patient.age ? `${patient.age} Years` : "—");
    setText("profileGender", formatGender(patient.gender));
    setText("profileDob", "—");
    setText("profilePhone", patient.phone || "—");
    setText("profileWhatsapp", patient.phone || "—");
    if (addressEl) addressEl.textContent = "—";

    if (notesField) {
      notesField.value = patient.medical_notes || "";
    }

    const paymentValues = document.querySelectorAll(".payment-card__value");
    if (paymentValues.length >= 2) {
      paymentValues[0].textContent = "Cash";
      paymentValues[1].textContent = patient.case_status || "Walk-in visit";
    }

    renderAppointments(patient);
    renderTreatmentHistory(patient);
    renderScan(patient);

    document.title = `${patient.name || "Patient"} — DentScan`;
  };

  const showLoadError = (message) => {
    if (nameEl) nameEl.textContent = "Patient not found";
    if (idEl) idEl.textContent = "—";
    setText("profileAge", "—");
    setText("profileGender", "—");
    setText("profilePhone", "—");
    if (historyBody) {
      historyBody.innerHTML =
        `<tr><td colspan="7" class="history-table__empty">${message}</td></tr>`;
    }
  };

  const loadPatient = async () => {
    patientId = getPatientIdFromUrl();
    if (!patientId) {
      window.location.replace("doctor-patients.html");
      return;
    }

    if (window.dentScanDoctorAuthReady) {
      await window.dentScanDoctorAuthReady;
    }
    if (typeof getDoctorToken === "function" && !getDoctorToken()) return;

    try {
      const patient = await DoctorWorkflowData.getPatient(patientId);
      applyType(getTypeFromUrl());
      renderPatient(patient);
    } catch (error) {
      showLoadError(error.message || "Could not load patient profile.");
    }
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      applyType(tab.getAttribute("data-profile-tab"));
      if (currentPatient) renderTreatmentHistory(currentPatient);
    });
  });

  if (saveBtn && notesField) {
    saveBtn.addEventListener("click", async () => {
      if (!patientId) return;
      saveBtn.disabled = true;
      try {
        await DoctorWorkflowData.updatePatient(patientId, {
          medical_notes: notesField.value.trim(),
        });
        const original = saveBtn.textContent;
        saveBtn.textContent = "Saved ✓";
        window.setTimeout(() => {
          saveBtn.textContent = original;
          saveBtn.disabled = false;
        }, 1300);
      } catch (error) {
        saveBtn.disabled = false;
        window.alert(error.message || "Failed to save notes.");
      }
    });
  }

  if (deleteBtn) {
    deleteBtn.addEventListener("click", async () => {
      if (!patientId || !currentPatient) return;
      const ok = window.confirm(
        `Delete ${currentPatient.name}? This removes the patient record permanently.`
      );
      if (!ok) return;
      try {
        await DoctorWorkflowData.deletePatient(patientId);
        window.location.href = "doctor-patients.html";
      } catch (error) {
        window.alert(error.message || "Failed to delete patient.");
      }
    });
  }

  const printBtn = document.getElementById("printProfileBtn");
  if (printBtn) {
    printBtn.addEventListener("click", () => window.print());
  }

  document.addEventListener("DOMContentLoaded", loadPatient);
})();
