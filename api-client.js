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
  const isPublicAuth =
    path === "/auth/login" ||
    path === "/auth/register" ||
    path.endsWith("/auth/login") ||
    path.endsWith("/auth/register");

  const buildHeaders = () => {
    const headers = { ...(options.headers || {}) };
    if (!(options.body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
    }
    const token = getDoctorToken();
    if (token && !isPublicAuth) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  };

  let response;
  const fetchUrl = `${API_BASE_URL}${path}`;

  try {
    response = await fetch(fetchUrl, { ...options, headers: buildHeaders() });
  } catch (error) {
    console.error("Fetch error details:", error.name, error.message);
    if (error.name === "TypeError" && error.message.includes("Failed to fetch")) {
      console.error("→ السيرفر مش شغّال أو CORS بيبلوك الطلب");
      console.error("→ جربي: http://127.0.0.1:8000 في المتصفح");
    }
    throw new Error(
      `Cannot reach the API at ${API_BASE_URL}. Start Laravel: cd backend && php artisan serve`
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
