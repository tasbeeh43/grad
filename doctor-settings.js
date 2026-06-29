/**
 * Doctor Settings page.
 * Persists profile settings to the backend API.
 */
(function () {
  "use strict";

  const PROFILE_FIELDS = {
    profileFullName: "name",
    profileEmail: "email",
    clinicName: "clinic_name",
    clinicPhone: "phone",
  };

  const PREFERENCE_TOGGLES = [
    "twoFactorToggle",
    "notifyAppointments",
    "notifyMessages",
    "notifyAi",
    "notifyWeekly",
    "autoReminders",
    "ehrSync",
  ];

  const menuBtn = document.getElementById("menuBtn");
  const sidebar = document.getElementById("sidebar");
  if (menuBtn && sidebar) {
    menuBtn.addEventListener("click", () => sidebar.classList.toggle("is-open"));
  }

  async function loadFromAPI() {
    if (typeof apiRequest !== "function" || typeof getDoctorToken !== "function") return;
    if (!getDoctorToken()) return;

    try {
      const doctor = await apiRequest("/auth/me");
      if (!doctor) return;

      const fieldMap = {
        name: "profileFullName",
        email: "profileEmail",
        clinic_name: "clinicName",
        phone: "clinicPhone",
      };

      Object.entries(fieldMap).forEach(([apiKey, fieldId]) => {
        const el = document.getElementById(fieldId);
        if (el && doctor[apiKey]) el.value = doctor[apiKey];
      });

      const prefs = doctor.preferences || {};
      PREFERENCE_TOGGLES.forEach((id) => {
        const el = document.getElementById(id);
        if (el && prefs.hasOwnProperty(id)) el.checked = !!prefs[id];
      });
    } catch (err) {
      console.error("Failed to load settings:", err);
    }
  }

  loadFromAPI();

  const avatarShape = document.getElementById("profileAvatarShape");
  const avatarEditBtn = document.querySelector(".settings-identity__edit");

  function openAvatarPicker() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.addEventListener("change", () => {
      const file = input.files && input.files[0];
      if (!file || !avatarShape) return;
      const url = URL.createObjectURL(file);
      avatarShape.style.background = "#0d1b2a url(" + url + ") center/cover no-repeat";
    });
    input.click();
  }

  if (avatarEditBtn) avatarEditBtn.addEventListener("click", openAvatarPicker);

  const uploadLogoBtn = document.getElementById("uploadLogoBtn");
  const logoPreview = document.getElementById("clinicLogoPreview");

  if (uploadLogoBtn && logoPreview) {
    uploadLogoBtn.addEventListener("click", () => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/*";
      input.addEventListener("change", () => {
        const file = input.files && input.files[0];
        if (!file) return;
        const url = URL.createObjectURL(file);
        logoPreview.style.background = "#0d1b2a url(" + url + ") center/cover no-repeat";
      });
      input.click();
    });
  }

  const inviteBtn = document.getElementById("inviteMemberBtn");
  if (inviteBtn) {
    inviteBtn.addEventListener("click", () => {
      const email = window.prompt("Enter the new member's email address:");
      if (!email) return;
      window.alert("Invitation sent to " + email);
    });
  }

  const upgradeBtn = document.getElementById("upgradePlanBtn");
  if (upgradeBtn) {
    upgradeBtn.addEventListener("click", () => {
      window.alert("Upgrade flow coming soon. Contact billing@dentscan.com for assistance.");
    });
  }

  const updateCardBtn = document.getElementById("updateCardBtn");
  if (updateCardBtn) {
    updateCardBtn.addEventListener("click", () => {
      window.alert("You will be redirected to the secure payment gateway.");
    });
  }

  const invoicesLink = document.getElementById("invoicesLink");
  if (invoicesLink) {
    invoicesLink.addEventListener("click", (e) => {
      e.preventDefault();
      window.alert("Your invoices will be downloaded shortly.");
    });
  }

  const changePwdBtn = document.getElementById("changePasswordBtn");
  if (changePwdBtn) {
    changePwdBtn.addEventListener("click", async () => {
      const current = window.prompt("Enter your current password:");
      if (current === null) return;
      const next = window.prompt("Enter a new password (min 8 characters):");
      if (next === null) return;
      if (next.length < 8) {
        window.alert("Password must be at least 8 characters long.");
        return;
      }
      const confirm = window.prompt("Confirm your new password:");
      if (confirm !== next) {
        window.alert("Passwords do not match.");
        return;
      }

      if (typeof apiRequest !== "function" || !getDoctorToken()) {
        window.alert("Not authenticated. Please log in again.");
        return;
      }

      try {
        await apiRequest("/auth/password", {
          method: "PATCH",
          body: JSON.stringify({
            current_password: current,
            password: next,
            password_confirmation: confirm,
          }),
        });
        window.alert("Password updated successfully.");
      } catch (err) {
        window.alert(err.message || "Failed to update password.");
      }
    });
  }

  const saveBtn = document.getElementById("saveSettingsBtn");
  const cancelBtn = document.getElementById("cancelSettingsBtn");

  if (saveBtn) {
    saveBtn.addEventListener("click", async () => {
      if (typeof apiRequest !== "function" || !getDoctorToken()) {
        window.alert("Not authenticated. Please log in again.");
        return;
      }

      saveBtn.disabled = true;
      saveBtn.textContent = "Saving...";

      try {
        // #region agent log
        fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',location:'doctor-settings.js:SAVE',message:'Saving settings',data:{},timestamp:Date.now(),hypothesisId:'C'})}).catch(()=>{});
        // #endregion

        const profilePayload = {};
        Object.entries(PROFILE_FIELDS).forEach(([fieldId, apiKey]) => {
          const el = document.getElementById(fieldId);
          if (el && el.value) profilePayload[apiKey] = el.value;
        });

        if (Object.keys(profilePayload).length) {
          await apiRequest("/auth/profile", {
            method: "PATCH",
            body: JSON.stringify(profilePayload),
          });
        }

        const prefsPayload = {};
        PREFERENCE_TOGGLES.forEach((id) => {
          const el = document.getElementById(id);
          if (el) prefsPayload[id] = !!el.checked;
        });

        await apiRequest("/auth/settings", {
          method: "PATCH",
          body: JSON.stringify({ preferences: prefsPayload }),
        });

        // #region agent log
        fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',location:'doctor-settings.js:SAVED',message:'Settings saved successfully',data:{profileKeys:Object.keys(profilePayload)},timestamp:Date.now(),hypothesisId:'C'})}).catch(()=>{});
        // #endregion

        saveBtn.textContent = "Saved ✓";
        setTimeout(() => {
          saveBtn.disabled = false;
          saveBtn.textContent = "Save Changes";
        }, 1400);
      } catch (err) {
        window.alert(err.message || "Failed to save settings.");
        saveBtn.disabled = false;
        saveBtn.textContent = "Save Changes";
      }
    });
  }

  if (cancelBtn) {
    cancelBtn.addEventListener("click", () => {
      loadFromAPI();
    });
  }
})();
