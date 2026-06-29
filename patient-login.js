(function () {
  "use strict";

  const toggle = document.querySelector("[data-password-toggle]");
  const passwordInput = document.getElementById("password");
  const form = document.querySelector(".patient-login-form");

  const showAuthError = (message) => {
    alert(message);
  };

  if (typeof clearPatientToken === "function") {
    clearPatientToken();
  }

  if (toggle && passwordInput) {
    toggle.addEventListener("click", () => {
      const isHidden = passwordInput.type === "password";
      passwordInput.type = isHidden ? "text" : "password";
      toggle.setAttribute("aria-pressed", String(isHidden));
      toggle.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
    });
  }

  if (!form) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email")?.value.trim().toLowerCase() || "";
    const password = document.getElementById("password")?.value || "";

    // #region agent log
    fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',runId:'patient-login',hypothesisId:'H1',location:'patient-login.js:submit:start',message:'Patient login submit',data:{hasEmail:Boolean(email),hasPassword:Boolean(password)},timestamp:Date.now()})}).catch(()=>{});
    // #endregion

    if (!email || !password) {
      showAuthError("Please enter email and password.");
      return;
    }

    if (typeof patientApiRequest !== "function") {
      // #region agent log
      fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',runId:'patient-login',hypothesisId:'H2',location:'patient-login.js:submit:no-api-client',message:'Patient API client not loaded',data:{},timestamp:Date.now()})}).catch(()=>{});
      // #endregion
      showAuthError("API client not loaded. Please reload the page.");
      return;
    }

    try {
      const data = await patientApiRequest("/patient/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      // #region agent log
      fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',runId:'patient-login',hypothesisId:'H3',location:'patient-login.js:submit:success',message:'Patient login API success',data:{hasToken:Boolean(data&&data.token),hasPatient:Boolean(data&&data.patient)},timestamp:Date.now()})}).catch(()=>{});
      // #endregion

      if (!data?.token) {
        throw new Error("Login succeeded but no token was returned.");
      }

      setPatientToken(data.token);
      savePatientSession(data.patient);
      clearDoctorSessionOnPatientAuth();

      window.location.replace("patient-dashboard.html");
    } catch (error) {
      // #region agent log
      fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',runId:'patient-login',hypothesisId:'H4',location:'patient-login.js:submit:error',message:'Patient login failed',data:{error:error&&error.message?error.message:'unknown'},timestamp:Date.now()})}).catch(()=>{});
      // #endregion
      showAuthError(error.message || "Login failed.");
    }
  });
})();
