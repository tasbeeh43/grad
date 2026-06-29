/* =========================================================================
 * DentScan - REAL backend API client (Laravel + Sanctum)
 * -------------------------------------------------------------------------
 * Active API client used by all doctor portal pages.
 * Requires Laravel running at http://127.0.0.1:8000
 *
 * To restore demo mode: copy js/api-client.demo.js over this file.
 * ========================================================================= */
const API_BASE_URL = "http://127.0.0.1:8000/api";
const DOCTOR_TOKEN_KEY = "dentscan_doctor_token";

const getDoctorToken = () => localStorage.getItem(DOCTOR_TOKEN_KEY) || "";

const setDoctorToken = (token) => {
  if (token) localStorage.setItem(DOCTOR_TOKEN_KEY, token);
};

const clearDoctorToken = () => localStorage.removeItem(DOCTOR_TOKEN_KEY);

const apiRequest = async (path, options = {}) => {
  const token = getDoctorToken();
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  } catch (error) {
    throw error;
  }

  const contentType = response.headers.get("content-type") || "";
  const raw = await response.text().catch(() => "");
  let data = {};
  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    data = { __nonJsonBody: raw.slice(0, 300) };
  }

  if (!response.ok) {
    if (response.status === 401) {
      clearDoctorToken();
      if (!window.location.pathname.endsWith("doctor-login.html")) {
        window.location.href = "doctor-login.html";
      }
    }
    const firstValidationError = data?.errors && typeof data.errors === "object"
      ? Object.values(data.errors).flat().find(Boolean)
      : "";
    throw new Error(firstValidationError || data.message || "Request failed");
  }

  return data;
};
