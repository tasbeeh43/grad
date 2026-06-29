const DoctorWorkflowData = (() => {
  const getPatients = (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.search) params.set("search", filters.search);
    if (filters.status) params.set("status", filters.status);
    const query = params.toString() ? `?${params.toString()}` : "";
    return apiRequest(`/patients${query}`);
  };

  const getPatient = (id) => apiRequest(`/patients/${id}`);

  const addPatient = async (formData) => apiRequest("/patients", { method: "POST", body: formData });

  const updatePatient = async (id, formDataOrPayload) => {
    if (formDataOrPayload instanceof FormData) {
      formDataOrPayload.append("_method", "PUT");
      return apiRequest(`/patients/${id}`, { method: "POST", body: formDataOrPayload });
    }
    return apiRequest(`/patients/${id}`, { method: "PUT", body: JSON.stringify(formDataOrPayload || {}) });
  };

  const deletePatient = async (id) => apiRequest(`/patients/${id}`, { method: "DELETE" });

  const getAppointments = () => apiRequest("/appointments/upcoming");

  const getAllAppointments = () => apiRequest("/appointments");

  const createAppointment = (payload) =>
    apiRequest("/appointments", { method: "POST", body: JSON.stringify(payload) });

  const updateAppointment = (id, payload) =>
    apiRequest(`/appointments/${id}`, { method: "PUT", body: JSON.stringify(payload) });

  const cancelAppointment = (id) => apiRequest(`/appointments/${id}/cancel`, { method: "PATCH" });

  const getNotifications = () => apiRequest("/notifications");

  const getMessages = () => apiRequest("/messages");
  const sendMessage = (payload) => apiRequest("/messages", { method: "POST", body: JSON.stringify(payload) });

  const analyzeScan = (formData) => apiRequest("/analyze-scan", { method: "POST", body: formData });

  const getMe = () => apiRequest("/auth/me");

  const updateDoctorProfile = (payload) =>
    apiRequest("/auth/profile", { method: "PATCH", body: JSON.stringify(payload) });

  const updateDoctorPassword = (payload) =>
    apiRequest("/auth/password", { method: "PATCH", body: JSON.stringify(payload) });

  const updateDoctorSettings = (preferences) =>
    apiRequest("/auth/settings", { method: "PATCH", body: JSON.stringify({ preferences }) });

  return {
    getPatients,
    getPatient,
    addPatient,
    updatePatient,
    deletePatient,
    getAppointments,
    getAllAppointments,
    createAppointment,
    updateAppointment,
    cancelAppointment,
    getNotifications,
    getMessages,
    sendMessage,
    analyzeScan,
    getMe,
    updateDoctorProfile,
    updateDoctorPassword,
    updateDoctorSettings
  };
})();
