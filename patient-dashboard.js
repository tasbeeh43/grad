(function () {
  "use strict";

  function getPatient() {
    try {
      const stored = sessionStorage.getItem("dentscan:patient");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.name?.trim()) return parsed;
      }
    } catch (_) { /* ignore */ }
    return { name: "Patient" };
  }

  function formatToday() {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    }).format(new Date());
  }

  function formatAppointmentDate(isoString) {
    if (!isoString) return "";
    const d = new Date(isoString);
    return d.toLocaleDateString("en-US", {
      month: "short", day: "numeric", year: "numeric",
    }) + ", " + d.toLocaleTimeString("en-US", {
      hour: "numeric", minute: "2-digit", hour12: true,
    });
  }

  const STATUS_MAP = {
    Pending:   { label: "Pending",   icon: "" },
    Confirmed: { label: "Confirmed", icon: '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.2 6.4 11 12.5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
    Cancelled: { label: "Cancelled", icon: "" },
  };

  function applyPatientToUI(patient) {
    const nameEl = document.getElementById("patientName");
    if (nameEl && patient?.name) nameEl.textContent = patient.name;

    const dateEl = document.getElementById("patientDate");
    if (dateEl) dateEl.textContent = formatToday();
  }

  async function loadUpcomingAppointment() {
    const emptyEl = document.getElementById("dashboardEmpty");
    const cardEl = document.getElementById("nextAppointmentCard");

    // #region agent log
    fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',runId:'dashboard-load',hypothesisId:'H4',location:'patient-dashboard.js:loadUpcoming:entry',message:'loadUpcomingAppointment called',data:{hasApiClient:typeof patientApiRequest==='function',hasToken:typeof getPatientToken==='function'?Boolean(getPatientToken()):false},timestamp:Date.now()})}).catch(()=>{});
    // #endregion

    if (typeof patientApiRequest !== "function") {
      if (emptyEl) emptyEl.style.display = "";
      return;
    }

    try {
      const appointments = await patientApiRequest("/patient/appointments/upcoming");
      if (!Array.isArray(appointments) || appointments.length === 0) {
        if (emptyEl) emptyEl.style.display = "";
        if (cardEl) cardEl.style.display = "none";
        return;
      }

      const appt = appointments[0];
      if (cardEl) {
        cardEl.style.display = "";
        const statusEl = document.getElementById("appointmentStatus");
        const dateEl = document.getElementById("appointmentDatetime");
        const typeEl = document.getElementById("appointmentType");
        const doctorEl = document.getElementById("appointmentDoctor");

        const preset = STATUS_MAP[appt.status] || STATUS_MAP.Pending;
        if (statusEl) statusEl.innerHTML = preset.icon + " " + preset.label;
        if (dateEl) dateEl.textContent = formatAppointmentDate(appt.appointment_at);
        if (typeEl) typeEl.textContent = appt.type || "Appointment";
        if (doctorEl) doctorEl.textContent = appt.doctor?.name ? "Dr. " + appt.doctor.name : "";

        const cancelBtn = document.getElementById("cancelAppointmentBtn");
        if (cancelBtn) {
          cancelBtn.addEventListener("click", async () => {
            if (!window.confirm("Cancel this appointment?")) return;
            try {
              await patientApiRequest("/patient/appointments/" + appt.id + "/cancel", { method: "PATCH" });
              alert("Appointment cancelled.");
              window.location.reload();
            } catch (err) {
              alert(err.message || "Could not cancel appointment.");
            }
          });
        }
      }
      if (emptyEl) emptyEl.style.display = "none";
    } catch (err) {
      // #region agent log
      fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',runId:'dashboard-load',hypothesisId:'H4',location:'patient-dashboard.js:loadUpcoming:error',message:'Failed to load upcoming',data:{error:err&&err.message?err.message:'unknown'},timestamp:Date.now()})}).catch(()=>{});
      // #endregion
      console.error("Failed to load appointments:", err);
      if (emptyEl) emptyEl.style.display = "";
      if (cardEl) cardEl.style.display = "none";
    }
  }

  function init() {
    applyPatientToUI(getPatient());
    loadUpcomingAppointment();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
