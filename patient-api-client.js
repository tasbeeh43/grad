/* =========================================================================
 * DentScan - Patient portal API client (Laravel + Sanctum)
 * -------------------------------------------------------------------------
 * Separate token from doctor portal (dentscan_patient_token).
 * Requires Laravel running at http://127.0.0.1:8000
 * ========================================================================= */
const PATIENT_API_BASE_URL = "http://127.0.0.1:8000/api";
const PATIENT_TOKEN_KEY = "dentscan_patient_token";

const getPatientToken = () => localStorage.getItem(PATIENT_TOKEN_KEY) || "";

const setPatientToken = (token) => {
  if (token) localStorage.setItem(PATIENT_TOKEN_KEY, token);
};

const clearPatientToken = () => localStorage.removeItem(PATIENT_TOKEN_KEY);

const patientApiRequest = async (path, options = {}) => {
  const isPublicAuth =
    path === "/patient/auth/login" ||
    path === "/patient/auth/register" ||
    path.endsWith("/patient/auth/login") ||
    path.endsWith("/patient/auth/register");

  const buildHeaders = () => {
    const headers = { ...(options.headers || {}) };
    if (!(options.body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
    }
    const token = getPatientToken();
    if (token && !isPublicAuth) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  };

  let response;
  const fetchUrl = `${PATIENT_API_BASE_URL}${path}`;

  try {
    response = await fetch(fetchUrl, { ...options, headers: buildHeaders() });
  } catch (error) {
    console.error("Fetch error details:", error.name, error.message);
    if (error.name === "TypeError" && error.message.includes("Failed to fetch")) {
      console.error("→ السيرفر مش شغّال أو CORS بيبلوك الطلب");
      console.error("→ جربي: http://127.0.0.1:8000 في المتصفح");
    }
    throw new Error(
      `Cannot reach the API at ${PATIENT_API_BASE_URL}. Start Laravel: cd backend && php artisan serve`
    );
  }

  const raw = await response.text().catch(() => "");
  let data = {};
  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    data = { __nonJsonBody: raw.slice(0, 300) };
  }

  if (!response.ok) {
    const firstValidationError = data?.errors && typeof data.errors === "object"
      ? Object.values(data.errors).flat().find(Boolean)
      : "";
    const detail = firstValidationError || data.message || data.__nonJsonBody || "";
    throw new Error(detail || `Request failed (${response.status})`);
  }

  return data;
};

const savePatientSession = (patient) => {
  if (!patient) return;
  const firstName = (patient.name || "").split(/\s+/)[0] || "Patient";
  const displayName = (patient.name || "").replace(/\s+/g, "") || firstName;
  try {
    sessionStorage.setItem(
      "dentscan:patient",
      JSON.stringify({
        id: patient.id,
        name: firstName,
        displayName,
        fullName: patient.name,
        email: patient.email,
        phone: patient.phone || "",
        whatsapp: patient.whatsapp || "",
        dateOfBirth: patient.date_of_birth || "",
        gender: patient.gender || "",
      })
    );
  } catch (_) {
    /* storage unavailable */
  }
};

const clearDoctorSessionOnPatientAuth = () => {
  try {
    localStorage.removeItem("dentscan_doctor_token");
    sessionStorage.removeItem("dentscan:doctor");
  } catch (_) {
    /* ignore */
  }
};
