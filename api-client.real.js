/* =========================================================================
 * DentScan - REAL backend API client (Laravel + Sanctum)
 * -------------------------------------------------------------------------
 * NOT loaded by default. The project currently runs in FRONTEND DEMO MODE
 * via `js/api-client.js`, which provides a localStorage-backed mock router
 * with the exact same `apiRequest()` interface.
 *
 * To restore real-backend mode:
 *   1. Make sure Laravel is running on http://127.0.0.1:8000
 *   2. Replace the contents of `js/api-client.js` with the contents of THIS file.
 *   3. Optional: clear `dentscan_demo_*` keys from localStorage to drop seed data.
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
