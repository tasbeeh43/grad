(function () {
  const portals = {
    patient: {
      login: "login.html",
      signup: "register.html",
      label: "Patient",
    },
    doctor: {
      login: "doctor-login.html",
      signup: "doctor-register.html",
      label: "Dentist",
    },
  };

  const params = new URLSearchParams(window.location.search);
  const portal = params.get("portal") === "doctor" ? "doctor" : "patient";
  const config = portals[portal];

  const loginLink = document.getElementById("auth-login-link");
  const signupLink = document.getElementById("auth-signup-link");
  const backLink = document.getElementById("auth-back-link");

  if (loginLink) loginLink.href = config.login;
  if (signupLink) signupLink.href = config.signup;
  if (backLink) backLink.href = "get-started.html";

  document.title = `Choose Your Next Step — DentScan ${config.label}`;
})();
