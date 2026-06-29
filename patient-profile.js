(function () {
  "use strict";

  const DEFAULT_PATIENT = {
    name: "Tasbeeh",
    displayName: "Tasbeeh",
    phone: "+1 (555) 234-8901",
    email: "tasbeeh@email.com",
  };

  function getPatient() {
    try {
      const stored = sessionStorage.getItem("dentscan:patient");
      if (stored) {
        const parsed = JSON.parse(stored);
        return Object.assign({}, DEFAULT_PATIENT, parsed);
      }
    } catch (_) {
      /* ignore */
    }
    return DEFAULT_PATIENT;
  }

  function toTelHref(phone) {
    const digits = String(phone).replace(/\D/g, "");
    return digits ? `tel:+${digits}` : "#";
  }

  function formatDisplayName(patient) {
    if (patient.displayName) return patient.displayName;
    if (patient.fullName) return patient.fullName.replace(/\s+/g, "");
    return patient.name || DEFAULT_PATIENT.displayName;
  }

  function applyProfile(patient) {
    const displayName = formatDisplayName(patient);
    const nameEl = document.getElementById("profileDisplayName");
    const phoneEl = document.getElementById("profilePhone");
    const emailEl = document.getElementById("profileEmail");

    if (nameEl) nameEl.textContent = displayName;
    if (phoneEl) {
      phoneEl.textContent = patient.phone || DEFAULT_PATIENT.phone;
      phoneEl.href = toTelHref(patient.phone || DEFAULT_PATIENT.phone);
    }
    if (emailEl) {
      emailEl.textContent = patient.email || DEFAULT_PATIENT.email;
      emailEl.href = `mailto:${patient.email || DEFAULT_PATIENT.email}`;
    }
  }

  function wireActions() {
    const settings = document.getElementById("accountSettingsLink");
    const notifications = document.getElementById("notificationPrefsLink");
    const signOut = document.getElementById("signOutBtn");
    const editPhoto = document.querySelector(".profile-identity__edit");

    if (settings) {
      settings.addEventListener("click", (event) => {
        event.preventDefault();
        alert("Account settings will be available soon.");
      });
    }

    if (notifications) {
      notifications.addEventListener("click", (event) => {
        event.preventDefault();
        alert("Notification preferences will be available soon.");
      });
    }

    if (editPhoto) {
      editPhoto.addEventListener("click", () => {
        alert("Profile photo upload will be available soon.");
      });
    }

    if (signOut) {
      signOut.addEventListener("click", async () => {
        try {
          if (typeof patientApiRequest === "function") {
            await patientApiRequest("/patient/auth/logout", { method: "POST" }).catch(function () {});
          }
        } catch (_) { /* ignore */ }
        try {
          sessionStorage.removeItem("dentscan:patient");
          if (typeof clearPatientToken === "function") clearPatientToken();
        } catch (_) { /* ignore */ }
        window.location.href = "login.html";
      });
    }
  }

  function init() {
    applyProfile(getPatient());
    wireActions();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
