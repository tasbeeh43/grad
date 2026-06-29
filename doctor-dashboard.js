/**
 * Doctor dashboard — live data from Laravel API + UI interactions.
 */
(function () {
  "use strict";

  const menuBtn = document.getElementById("menuBtn");
  const sidebar = document.getElementById("sidebar");
  const uploadBtn = document.getElementById("uploadXrayBtn");
  const addPatientBtn = document.getElementById("addPatientBtn");
  const uploadModal = document.getElementById("uploadModal");
  const closeUploadModal = document.getElementById("closeUploadModal");
  const xrayInput = document.getElementById("xrayInput");
  const xrayPreview = document.getElementById("xrayPreview");

  const formatDoctorName = (name) => {
    const trimmed = (name || "").trim();
    if (!trimmed) return "Doctor";
    return trimmed.indexOf("Dr.") === 0 ? trimmed : "Dr. " + trimmed;
  };

  const initialsFromName = (name) => {
    const parts = (name || "")
      .replace(/^Dr\.\s*/i, "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!parts.length) return "DR";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const formatDate = (value) => {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const isSameDay = (a, b) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  const isWithinDays = (dateStr, days) => {
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return false;
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    return diff >= 0 && diff <= days * 24 * 60 * 60 * 1000;
  };

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  const renderEmptyRow = (message) =>
    `<li class="patient-row patient-row--empty"><p>${message}</p></li>`;

  const renderWalkinRow = (patient) => {
    const initials = initialsFromName(patient.name);
    const lastVisit = patient.last_visit
      ? `Last visit: ${formatDate(patient.last_visit)}`
      : `Added ${formatDate(patient.created_at)}`;
    return (
      `<li class="patient-row">` +
      `<span class="patient-row__avatar">${initials}</span>` +
      `<div class="patient-row__info">` +
      `<strong>${patient.name || "Patient"}</strong>` +
      `<span>${patient.phone || "—"} · ${lastVisit}</span>` +
      `</div>` +
      `<div class="patient-row__actions patient-row__actions--end">` +
      `<span class="patient-row__tag patient-row__tag--walkin">Walk-in</span>` +
      `<a href="doctor-patient-profile.html?type=walkin&id=${patient.id}" class="link-green">View Profile</a>` +
      `</div>` +
      `</li>`
    );
  };

  const renderDoctorProfile = (doctor) => {
    const nameEl = document.getElementById("doctorDashName");
    const specialtyEl = document.getElementById("doctorDashSpecialty");
    const avatarEl = document.getElementById("doctorDashAvatar");
    const displayName = formatDoctorName(doctor.name);

    if (nameEl) nameEl.textContent = displayName;
    if (specialtyEl) {
      specialtyEl.textContent = (doctor.specialty || doctor.clinic_name || "General Dentistry").trim();
    }
    if (avatarEl) avatarEl.textContent = initialsFromName(doctor.name);

    try {
      sessionStorage.setItem("dentscan:doctor", JSON.stringify(doctor));
    } catch (_) {
      /* ignore */
    }
  };

  const renderMetrics = (patients, appointments, onlinePatients) => {
    const walkinPatients = Array.isArray(patients) ? patients : [];
    const onlinePatientsArr = Array.isArray(onlinePatients) ? onlinePatients : [];
    const onlineCount = onlinePatientsArr.length;
    const walkinCount = walkinPatients.length;
    const total = onlineCount + walkinCount;
    const today = new Date();
    const todayAppointments = (Array.isArray(appointments) ? appointments : []).filter((item) => {
      if (!item?.appointment_at) return false;
      return isSameDay(new Date(item.appointment_at), today);
    });
    const confirmed = todayAppointments.filter(
      (item) => String(item.status || "").toLowerCase() === "confirmed"
    ).length;
    const pending = todayAppointments.length - confirmed;

    setText("metricTotalPatients", String(total));
    setText("metricOnlinePatients", String(onlineCount));
    setText("metricWalkinPatients", String(walkinCount));
    setText("metricTodayAppointments", String(todayAppointments.length));
    setText(
      "metricTodayAppointmentsSub",
      todayAppointments.length
        ? `${confirmed} confirmed, ${pending} pending`
        : "No appointments today"
    );
  };

  const renderOnlineRow = (patient) => {
    const initials = initialsFromName(patient.name);
    const joined = `Joined ${formatDate(patient.created_at)}`;
    return (
      `<li class="patient-row">` +
      `<span class="patient-row__avatar">${initials}</span>` +
      `<div class="patient-row__info">` +
      `<strong>${patient.name || "Patient"}</strong>` +
      `<span>${patient.email || "—"} · ${joined}</span>` +
      `</div>` +
      `<div class="patient-row__actions patient-row__actions--end">` +
      `<span class="patient-row__tag patient-row__tag--online">Online</span>` +
      `</div>` +
      `</li>`
    );
  };

  const renderPatientPanels = (patients, onlinePatients) => {
    const walkinPatients = Array.isArray(patients) ? patients : [];
    const onlinePatientsArr = Array.isArray(onlinePatients) ? onlinePatients : [];
    const onlineList = document.getElementById("onlinePatientRows");
    const walkinList = document.getElementById("walkinPatientRows");

    setText("badgeOnlinePatients", String(onlinePatientsArr.length));
    setText("statOnlineTotal", String(onlinePatientsArr.length));
    setText("statOnlineActiveIns", "0");
    setText("statOnlineExpiredIns", "0");

    if (onlineList) {
      if (!onlinePatientsArr.length) {
        onlineList.innerHTML = renderEmptyRow(
          "No online patients yet. Patients who register through the patient portal will appear here."
        );
      } else {
        onlineList.innerHTML = onlinePatientsArr
          .slice(0, 5)
          .map(renderOnlineRow)
          .join("");
      }
    }

    setText("badgeWalkinPatients", String(walkinPatients.length));
    setText("statWalkinTotal", String(walkinPatients.length));
    setText(
      "statWalkinWeek",
      String(walkinPatients.filter((p) => isWithinDays(p.created_at, 7)).length)
    );
    setText(
      "statWalkinMonth",
      String(walkinPatients.filter((p) => isWithinDays(p.created_at, 30)).length)
    );

    if (!walkinList) return;
    if (!walkinPatients.length) {
      walkinList.innerHTML = renderEmptyRow(
        'No walk-in patients yet. Click "Add Patient" to register your first patient.'
      );
      return;
    }

    walkinList.innerHTML = walkinPatients
      .slice(0, 5)
      .map(renderWalkinRow)
      .join("");
  };

  let dashboardLoaded = false;

  const loadDashboardData = async () => {
    if (dashboardLoaded) return;
    dashboardLoaded = true;
    if (typeof apiRequest !== "function") return;

    let doctor = null;
    if (window.dentScanDoctorAuthReady) {
      doctor = await window.dentScanDoctorAuthReady;
    }

    if (!doctor) {
      try {
        const cached = sessionStorage.getItem("dentscan:doctor");
        if (cached) doctor = JSON.parse(cached);
      } catch (_) {
        /* ignore */
      }
    }

    if (doctor) renderDoctorProfile(doctor);

    if (!getDoctorToken()) return;

    try {
      // #region agent log
      fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',location:'doctor-dashboard.js:LOAD',message:'Loading dashboard data',data:{},timestamp:Date.now(),hypothesisId:'A'})}).catch(()=>{});
      // #endregion
      const patients = await apiRequest("/patients").catch((e) => { fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',location:'doctor-dashboard.js:PATIENTS',message:'Failed to load patients',data:{error:e.message},timestamp:Date.now(),hypothesisId:'A'})}).catch(()=>{}); return []; });
      const appointments = await apiRequest("/appointments/upcoming").catch((e) => { fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',location:'doctor-dashboard.js:APPTS',message:'Failed to load appointments',data:{error:e.message},timestamp:Date.now(),hypothesisId:'A'})}).catch(()=>{}); return []; });
      const onlinePatients = await apiRequest("/online-patients").catch((e) => { fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',location:'doctor-dashboard.js:ONLINE',message:'Failed to load online patients',data:{error:e.message},timestamp:Date.now(),hypothesisId:'A'})}).catch(()=>{}); return []; });
      // #region agent log
      fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',location:'doctor-dashboard.js:DATA',message:'Dashboard data loaded',data:{patientsCount:patients.length,appointmentsCount:appointments.length,onlineCount:onlinePatients.length},timestamp:Date.now(),hypothesisId:'A'})}).catch(()=>{});
      // #endregion
      renderMetrics(patients, appointments, onlinePatients);
      renderPatientPanels(patients, onlinePatients);
      try {
        if (sessionStorage.getItem("dentscan:patientAdded") === "1") {
          sessionStorage.removeItem("dentscan:patientAdded");
          window.alert("Patient saved to your clinic records.");
        }
      } catch (_) {
        /* ignore */
      }
    } catch (error) {
      console.error("Dashboard load failed:", error);
    }
  };

  if (menuBtn && sidebar) {
    menuBtn.addEventListener("click", () => {
      sidebar.classList.toggle("open");
    });
  }

  if (uploadBtn && uploadModal) {
    uploadBtn.addEventListener("click", () => {
      uploadModal.classList.add("open");
      uploadModal.setAttribute("aria-hidden", "false");
    });
  }

  if (addPatientBtn) {
    addPatientBtn.addEventListener("click", () => {
      window.location.href = "doctor-add-patient.html";
    });
  }

  if (closeUploadModal && uploadModal) {
    closeUploadModal.addEventListener("click", () => {
      uploadModal.classList.remove("open");
      uploadModal.setAttribute("aria-hidden", "true");
    });
  }

  if (uploadModal) {
    uploadModal.addEventListener("click", (event) => {
      if (event.target === uploadModal) {
        uploadModal.classList.remove("open");
        uploadModal.setAttribute("aria-hidden", "true");
      }
    });
  }

  if (xrayInput && xrayPreview) {
    xrayInput.addEventListener("change", () => {
      const file = xrayInput.files && xrayInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        xrayPreview.src = e.target.result;
        xrayPreview.classList.add("visible");
      };
      reader.readAsDataURL(file);
    });
  }

  document.addEventListener("DOMContentLoaded", loadDashboardData);
})();
