const protectedPages = new Set([
  "doctor-dashboard.html",
  "doctor-patients.html",
  "doctor-add-patient.html",
  "doctor-patient-profile.html",
  "doctor-appointments.html",
  "doctor-ai-analysis.html",
  "doctor-reports.html",
  "doctor-messages.html",
  "doctor-settings.html",
]);

const activeNavByPage = {
  overview: "doctor-dashboard.html",
  patients: "doctor-patients.html",
  "patient-profile": "doctor-patients.html",
  appointments: "doctor-appointments.html",
  "ai-analysis": "doctor-ai-analysis.html",
  reports: "doctor-reports.html",
  messages: "doctor-messages.html",
  settings: "doctor-settings.html",
};

let authCheckInFlight = null;

const isNetworkFailure = (error) => {
  const msg = String(error?.message || "");
  return (
    msg.includes("Cannot reach the API") ||
    msg.includes("Failed to fetch") ||
    msg.includes("NetworkError")
  );
};

const isUnauthenticated = (error) => {
  const msg = String(error?.message || "").toLowerCase();
  return msg.includes("unauthenticated");
};

const clearDoctorSessionStorage = () => {
  if (typeof clearDoctorToken === "function") {
    clearDoctorToken();
  }

  ["localStorage", "sessionStorage"].forEach((storageName) => {
    const storageObj = window[storageName];
    if (!storageObj) return;
    const toRemove = [];
    for (let i = 0; i < storageObj.length; i += 1) {
      const key = storageObj.key(i);
      if (!key) continue;
      if (key === "dentscan_doctor_token" || key.startsWith("dentscan_")) {
        toRemove.push(key);
      }
    }
    toRemove.forEach((key) => storageObj.removeItem(key));
  });
};

const setupDoctorLogout = () => {
  const logoutLinks = document.querySelectorAll("[data-logout]");
  if (!logoutLinks.length) return;

  logoutLinks.forEach((link) => {
    link.addEventListener("click", async (event) => {
      event.preventDefault();
      try {
        if (typeof apiRequest === "function") {
          await apiRequest("/auth/logout", { method: "POST" });
        }
      } catch (_) {
        /* best effort */
      } finally {
        clearDoctorSessionStorage();
        window.location.href = "doctor-logout.html";
      }
    });
  });
};

const setDynamicActiveNav = () => {
  const pageName = document.body.dataset.page;
  const targetHref = activeNavByPage[pageName] || window.location.pathname.split("/").pop();
  if (!targetHref) return;

  const navLinks = document.querySelectorAll(".sidebar-nav a");
  navLinks.forEach((link) => {
    const isActive = link.getAttribute("href") === targetHref;
    link.classList.toggle("active", isActive);
    if (isActive) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });

  const logoutLink = document.querySelector("[data-logout]");
  if (logoutLink) {
    const onLogoutSuccessPage = pageName === "logout-success";
    logoutLink.classList.toggle("is-active", onLogoutSuccessPage);
    if (onLogoutSuccessPage) logoutLink.setAttribute("aria-current", "page");
    else logoutLink.removeAttribute("aria-current");
  }
};

const enforceDoctorAuth = async () => {
  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  if (!protectedPages.has(currentPage)) return null;

  const token = typeof getDoctorToken === "function" ? getDoctorToken() : "";
  if (!token) {
    window.location.replace("doctor-login.html");
    return null;
  }

  try {
    if (typeof apiRequest !== "function") return null;
    const doctor = await apiRequest("/auth/me");
    try {
      sessionStorage.setItem("dentscan:doctor", JSON.stringify(doctor));
      sessionStorage.setItem("dentscan:authOk", "1");
    } catch (_) {
      /* ignore */
    }
    try {
      if (sessionStorage.getItem("dentscan:justRegistered") === "1") {
        sessionStorage.removeItem("dentscan:justRegistered");
        window.alert("Account created successfully. Welcome to your doctor dashboard.");
      }
    } catch (_) {
      /* ignore */
    }
    return doctor;
  } catch (error) {
    if (isNetworkFailure(error)) {
      console.warn("Auth check skipped — API unreachable, keeping session.", error);
      try {
        const cached = sessionStorage.getItem("dentscan:doctor");
        return cached ? JSON.parse(cached) : null;
      } catch (_) {
        return null;
      }
    }
    if (isUnauthenticated(error)) {
      if (typeof clearDoctorToken === "function") {
        clearDoctorToken();
      }
      window.location.replace("doctor-login.html");
    }
    return null;
  }
};

const startDoctorAuth = () => {
  if (!authCheckInFlight) {
    authCheckInFlight = enforceDoctorAuth();
  }
  return authCheckInFlight;
};

window.dentScanDoctorAuthReady = Promise.resolve();

document.addEventListener("DOMContentLoaded", () => {
  setDynamicActiveNav();
  setupDoctorLogout();
  window.dentScanDoctorAuthReady = startDoctorAuth();
});
