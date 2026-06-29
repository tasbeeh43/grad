(function () {
  "use strict";

  const form = document.querySelector(".patient-register-form");
  if (!form) return;

  const showAuthError = (message) => {
    alert(message);
  };

  if (typeof clearPatientToken === "function") {
    clearPatientToken();
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const fullName = document.getElementById("fullName")?.value.trim() || "";
    const email = document.getElementById("email")?.value.trim().toLowerCase() || "";
    const phone = document.getElementById("phone")?.value.trim() || "";
    const whatsapp = document.getElementById("whatsapp")?.value.trim() || "";
    const password = document.getElementById("password")?.value || "";
    const confirmPassword = document.getElementById("confirmPassword")?.value || "";
    const dateOfBirth = document.getElementById("dob")?.value || "";
    const gender = document.querySelector('input[name="gender"]:checked')?.value || "";

    // #region agent log
    fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',runId:'patient-register',hypothesisId:'H1',location:'patient-register.js:submit:start',message:'Patient register submit triggered',data:{hasName:Boolean(fullName),hasEmail:Boolean(email),hasPassword:Boolean(password)},timestamp:Date.now()})}).catch(()=>{});
    // #endregion

    if (!fullName || !email || !password) {
      showAuthError("Please fill in all required fields.");
      return;
    }

    if (password !== confirmPassword) {
      showAuthError("Password confirmation does not match.");
      return;
    }

    if (typeof patientApiRequest !== "function") {
      // #region agent log
      fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',runId:'patient-register',hypothesisId:'H2',location:'patient-register.js:submit:no-api-client',message:'Patient API client not loaded',data:{},timestamp:Date.now()})}).catch(()=>{});
      // #endregion
      showAuthError("API client not loaded. Please reload the page.");
      return;
    }

    const payload = {
      name: fullName,
      email,
      phone,
      whatsapp,
      date_of_birth: dateOfBirth || null,
      gender: gender || null,
      password,
      password_confirmation: confirmPassword,
    };

    try {
      const data = await patientApiRequest("/patient/auth/register", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      // #region agent log
      fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',runId:'patient-register',hypothesisId:'H3',location:'patient-register.js:submit:success',message:'Patient register API success',data:{hasToken:Boolean(data&&data.token),hasPatient:Boolean(data&&data.patient)},timestamp:Date.now()})}).catch(()=>{});
      // #endregion

      if (!data?.token) {
        throw new Error("Registration succeeded but no token was returned.");
      }

      setPatientToken(data.token);
      savePatientSession(data.patient);
      clearDoctorSessionOnPatientAuth();

      window.location.replace("patient-dashboard.html");
    } catch (error) {
      // #region agent log
      fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',runId:'patient-register',hypothesisId:'H4',location:'patient-register.js:submit:error',message:'Patient register failed',data:{error:error&&error.message?error.message:'unknown'},timestamp:Date.now()})}).catch(()=>{});
      // #endregion
      showAuthError(error.message || "Registration failed.");
    }
  });
})();
