/**
 * Cancel in-progress booking (step 4 flow).
 * Reads DentScanBooking state populated during steps 1–3.
 */
(function () {
  "use strict";

  const api = window.DentScanBooking;
  if (!api) return;

  function $(id) {
    return document.getElementById(id);
  }

  function populateDetails() {
    const state = api.getState();
    const treatmentKey = state.step1 || "cleaning";
    const doctorKey = state.step2 || "ahmed-hassan";
    const dateIso = state["step3-date"] || "";
    const slot = state["step3-slot"] || "";

    const typeEl = $("cancelApptType");
    const doctorEl = $("cancelApptDoctor");
    const dateTimeEl = $("cancelApptDateTime");

    if (typeEl) {
      typeEl.textContent = api.getTreatmentReviewTitle(treatmentKey);
    }
    if (doctorEl) {
      doctorEl.textContent = api.getDoctorLabel(doctorKey);
    }
    if (dateTimeEl) {
      const formattedDate = api.formatReviewDate(dateIso);
      dateTimeEl.textContent =
        formattedDate && slot
          ? formattedDate + " at " + slot
          : formattedDate || slot || "—";
    }

    if (!state.step1 && !state["step3-date"]) {
      window.location.href = "patient-book-step1.html";
    }
  }

  function initForm() {
    const form = $("cancelBookingForm");
    const reason = $("cancelReason");
    const confirmBtn = $("cancelConfirmBtn");
    if (!form || !reason || !confirmBtn) return;

    function refreshConfirm() {
      confirmBtn.disabled = !reason.value;
    }

    reason.addEventListener("change", refreshConfirm);
    refreshConfirm();

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!reason.value) return;
      api.clearInProgressBooking();
      window.location.href = "patient-dashboard.html";
    });
  }

  function init() {
    populateDetails();
    initForm();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
