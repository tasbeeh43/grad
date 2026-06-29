(function () {
  const OTP_KEY = "dentscan_reset_otp";
  const EMAIL_KEY = "dentscan_reset_email";
  const OTP_EXPIRY_KEY = "dentscan_reset_otp_expires";

  const params = new URLSearchParams(window.location.search);
  const portal = params.get("portal") === "doctor" ? "doctor" : "patient";
  const loginUrl = portal === "doctor" ? "doctor-login.html" : "login.html";

  const backLink = document.getElementById("verifyEmailBack");
  const lead = document.getElementById("verifyEmailLead");
  const form = document.getElementById("verifyEmailForm");
  const resendBtn = document.getElementById("verifyEmailResend");
  const digits = Array.from(document.querySelectorAll(".verify-email-otp__digit"));

  if (backLink) {
    backLink.href = loginUrl;
  }

  const email = sessionStorage.getItem(EMAIL_KEY);
  if (!email) {
    window.location.replace(`forgot-password.html?portal=${portal}`);
    return;
  }

  if (lead) {
    lead.textContent = `We've sent a 6-digit code to ${maskEmail(email)}. Enter it below to continue.`;
  }

  if (!sessionStorage.getItem(OTP_KEY)) {
    sendOtp(email);
  }

  function maskEmail(value) {
    const [local, domain] = value.split("@");
    if (!domain) return value;
    const visible = local.slice(0, Math.min(2, local.length));
    return `${visible}${local.length > 2 ? "***" : ""}@${domain}`;
  }

  function generateOtp() {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  function sendOtp(targetEmail) {
    const code = generateOtp();
    sessionStorage.setItem(OTP_KEY, code);
    sessionStorage.setItem(EMAIL_KEY, targetEmail);
    sessionStorage.setItem(OTP_EXPIRY_KEY, String(Date.now() + 10 * 60 * 1000));
    if (typeof console !== "undefined" && console.info) {
      console.info("[DentScan demo] OTP for", targetEmail, ":", code);
    }
    return code;
  }

  function getOtpValue() {
    return digits.map((input) => input.value.replace(/\D/g, "")).join("");
  }

  function clearOtpInputs() {
    digits.forEach((input) => {
      input.value = "";
    });
    digits[0]?.focus();
  }

  function focusDigit(index) {
    const input = digits[index];
    if (input) {
      input.focus();
      input.select();
    }
  }

  digits.forEach((input, index) => {
    input.addEventListener("input", () => {
      const value = input.value.replace(/\D/g, "");
      input.value = value.slice(-1);

      if (value && index < digits.length - 1) {
        focusDigit(index + 1);
      }
    });

    input.addEventListener("keydown", (event) => {
      if (event.key === "Backspace" && !input.value && index > 0) {
        event.preventDefault();
        focusDigit(index - 1);
      }

      if (event.key === "ArrowLeft" && index > 0) {
        event.preventDefault();
        focusDigit(index - 1);
      }

      if (event.key === "ArrowRight" && index < digits.length - 1) {
        event.preventDefault();
        focusDigit(index + 1);
      }
    });

    input.addEventListener("paste", (event) => {
      event.preventDefault();
      const pasted = (event.clipboardData?.getData("text") || "").replace(/\D/g, "").slice(0, 6);
      if (!pasted) return;

      pasted.split("").forEach((char, i) => {
        if (digits[i]) digits[i].value = char;
      });

      focusDigit(Math.min(pasted.length, digits.length - 1));
    });
  });

  if (resendBtn) {
    resendBtn.addEventListener("click", () => {
      sendOtp(email);
      clearOtpInputs();
      alert("A new verification code has been sent to your email.");
    });
  }

  if (!form) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const entered = getOtpValue();
    if (entered.length !== 6) {
      alert("Please enter the full 6-digit code.");
      focusDigit(entered.length);
      return;
    }

    const stored = sessionStorage.getItem(OTP_KEY);
    const expires = Number(sessionStorage.getItem(OTP_EXPIRY_KEY) || 0);

    if (!stored || Date.now() > expires) {
      alert("Your code has expired. Please request a new one.");
      sendOtp(email);
      clearOtpInputs();
      return;
    }

    if (entered !== stored) {
      alert("The code you entered is incorrect. Please try again.");
      clearOtpInputs();
      return;
    }

    sessionStorage.removeItem(OTP_KEY);
    sessionStorage.removeItem(OTP_EXPIRY_KEY);
    sessionStorage.removeItem(EMAIL_KEY);

    alert("Email verified successfully. You can now reset your password.");
    window.location.href = loginUrl;
  });

  digits[0]?.focus();
})();
