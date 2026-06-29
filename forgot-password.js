(function () {
  const OTP_KEY = "dentscan_reset_otp";
  const EMAIL_KEY = "dentscan_reset_email";
  const OTP_EXPIRY_KEY = "dentscan_reset_otp_expires";

  const params = new URLSearchParams(window.location.search);
  const portal = params.get("portal") === "doctor" ? "doctor" : "patient";
  const backLink = document.getElementById("forgotPasswordBack");
  const form = document.getElementById("forgotPasswordForm");

  if (backLink) {
    backLink.href = portal === "doctor" ? "doctor-login.html" : "login.html";
  }

  function generateOtp() {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  function sendOtp(email) {
    const code = generateOtp();
    sessionStorage.setItem(OTP_KEY, code);
    sessionStorage.setItem(EMAIL_KEY, email);
    sessionStorage.setItem(OTP_EXPIRY_KEY, String(Date.now() + 10 * 60 * 1000));
    if (typeof console !== "undefined" && console.info) {
      console.info("[DentScan demo] OTP for", email, ":", code);
    }
    return code;
  }

  if (!form) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const email = document.getElementById("resetEmail")?.value.trim();

    if (!email) {
      alert("Please enter your email address.");
      return;
    }

    sendOtp(email);
    window.location.href = `verify-email.html?portal=${portal}`;
  });
})();
