const doctorLoginForm = document.getElementById("doctorLoginForm");
const doctorRegisterForm = document.getElementById("doctorRegisterForm");

if (doctorRegisterForm && typeof clearDoctorToken === "function") {
  clearDoctorToken();
}

const showAuthError = (message) => {
  alert(message);
};

(function initDoctorPasswordToggle() {
  const toggle = document.querySelector("[data-password-toggle]");
  const passwordInput = document.getElementById("doctorPassword");
  if (!toggle || !passwordInput) return;

  toggle.addEventListener("click", () => {
    const isHidden = passwordInput.type === "password";
    passwordInput.type = isHidden ? "text" : "password";
    toggle.setAttribute("aria-pressed", String(isHidden));
    toggle.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
  });
})();

/* No auto-redirect to dashboard from auth pages during frontend phase. */

if (doctorLoginForm) {
  doctorLoginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = document.getElementById("doctorEmail")?.value.trim().toLowerCase();
    const password = document.getElementById("doctorPassword")?.value ?? "";

    if (!email || !password) {
      showAuthError("Please enter email and password.");
      return;
    }

    try {
      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
      if (!data?.token) {
        throw new Error("Login succeeded but no session token was returned.");
      }
      setDoctorToken(data.token);
      if (!getDoctorToken()) {
        throw new Error("Could not save your session. Check browser storage settings.");
      }
      if (data.doctor) {
        try {
          sessionStorage.setItem("dentscan:doctor", JSON.stringify(data.doctor));
        } catch (_) {
          /* ignore */
        }
      }
      try {
        sessionStorage.removeItem("dentscan:patient");
      } catch (_) {
        /* ignore */
      }
      window.location.replace("doctor-dashboard.html");
      return;
    } catch (error) {
      const msg = error.message || "Login failed.";
      if (msg === "Invalid credentials.") {
        showAuthError(
          "Invalid email or password.\n\nTips:\n• Use the exact email from registration (check spelling).\n• Password is case-sensitive.\n• Or register a new account from \"Join as a doctor\"."
        );
        return;
      }
      showAuthError(msg);
    }
  });
}

if (doctorRegisterForm) {
  doctorRegisterForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const password = document.getElementById("doctorPasswordReg")?.value || "";
    const confirmPassword = document.getElementById("doctorConfirmPassword")?.value || "";

    if (password !== confirmPassword) {
      showAuthError("Password confirmation does not match.");
      return;
    }

    const payload = {
      name: document.getElementById("doctorName")?.value.trim(),
      email: document.getElementById("doctorEmailReg")?.value.trim(),
      phone: document.getElementById("doctorPhone")?.value.trim(),
      clinic_name: document.getElementById("clinicName")?.value.trim(),
      specialty: document.getElementById("specialization")?.value.trim() || null,
      password,
      password_confirmation: confirmPassword,
    };

    if (!payload.name || !payload.email || !payload.clinic_name || !payload.specialty || !password) {
      showAuthError("Please fill in all required fields.");
      return;
    }

    try {
      const data = await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      if (!data?.token) {
        throw new Error("Registration succeeded but no session token was returned.");
      }
      setDoctorToken(data.token);
      if (!getDoctorToken()) {
        throw new Error("Could not save your session. Check browser storage settings.");
      }
      try {
        sessionStorage.removeItem("dentscan:patient");
        sessionStorage.setItem("dentscan:justRegistered", "1");
      } catch (_) {
        /* ignore */
      }
      window.location.replace("doctor-dashboard.html");
      return;
    } catch (error) {
      showAuthError(error.message || "Registration failed.");
    }
  });
}
