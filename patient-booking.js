/**
 * Patient Booking Flow - Frontend Demo Mode
 * ----------------------------------------------------------
 * Reusable controller for every step of the booking wizard.
 *
 * Conventions used per page:
 *   <body data-step="1" data-total-steps="3"
 *         data-back-href="patient-dashboard.html"
 *         data-next-href="patient-book-step2.html">
 *
 * Each option card on a step uses:
 *   <button class="booking-option" role="radio"
 *           aria-checked="false" data-value="adult">
 *
 * Selection is persisted to localStorage under
 * `dentscan:booking:<key>` where <key> = `step1`, `step2`,...
 * so later steps can read what was picked previously.
 *
 * No backend / API yet. When wired up later:
 *   - read `getBookingState()` and POST it to Laravel.
 */
(function () {
  "use strict";

  const STORAGE_PREFIX = "dentscan:booking:";

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $all(selector, root) {
    return Array.prototype.slice.call(
      (root || document).querySelectorAll(selector)
    );
  }

  function safeStorageGet(key) {
    try {
      return localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeStorageSet(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (_) {
      /* ignore quota / disabled storage */
    }
  }

  function getStepKey() {
    const step = document.body.dataset.step || "1";
    return STORAGE_PREFIX + "step" + step;
  }

  function updateProgressBar() {
    const total =
      parseInt(document.body.dataset.totalSteps || "3", 10) || 3;
    const current =
      parseInt(document.body.dataset.step || "1", 10) || 1;

    const bar = document.getElementById("bookingProgressBar");
    const pct = Math.max(0, Math.min(100, (current / total) * 100));
    if (bar) {
      bar.style.width = pct + "%";
    }

    const progressRoot =
      document.querySelector(".booking-treatment__progress") ||
      document.querySelector(".booking-datetime__progress") ||
      document.querySelector(".booking-review__progress");
    if (progressRoot) {
      progressRoot.setAttribute("aria-valuenow", String(current));
      progressRoot.setAttribute("aria-valuemax", String(total));
    }

    const currentEl = document.getElementById("bookingCurrentStep");
    const totalEl = document.getElementById("bookingTotalSteps");
    if (currentEl) currentEl.textContent = String(current);
    if (totalEl) totalEl.textContent = String(total);
  }

  function setSelected(option, options, nextBtn) {
    options.forEach((opt) => {
      const isSelected = opt === option;
      opt.setAttribute("aria-checked", isSelected ? "true" : "false");
      opt.classList.toggle("is-selected", isSelected);
    });

    const value = option.getAttribute("data-value") || "";
    safeStorageSet(getStepKey(), value);

    if (nextBtn) {
      nextBtn.disabled = !value;
    }
  }

  function restoreSelection(options, nextBtn) {
    const stored = safeStorageGet(getStepKey());
    if (!stored) {
      if (nextBtn) nextBtn.disabled = true;
      return;
    }

    const match = options.find(
      (opt) =>
        opt.getAttribute("data-value") === stored && !isOptionDisabled(opt)
    );
    if (match) {
      setSelected(match, options, nextBtn);
    } else if (nextBtn) {
      nextBtn.disabled = true;
    }
  }

  function isOptionDisabled(option) {
    return (
      option.disabled ||
      option.getAttribute("aria-disabled") === "true" ||
      option.classList.contains("is-unavailable")
    );
  }

  function wireOptions(options, nextBtn) {
    options.forEach((option) => {
      if (isOptionDisabled(option)) return;

      option.addEventListener("click", () => {
        setSelected(option, options, nextBtn);
      });

      option.addEventListener("keydown", (event) => {
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          setSelected(option, options, nextBtn);
        }
      });
    });
  }

  function wireNextButton(nextBtn) {
    if (!nextBtn) return;
    nextBtn.addEventListener("click", () => {
      if (nextBtn.disabled) return;
      const target = document.body.dataset.nextHref;
      if (target) {
        window.location.href = target;
      }
    });
  }

  function wireBackButton() {
    const back = document.getElementById("bookingBack");
    if (!back) return;
    const href = document.body.dataset.backHref;
    if (href) {
      back.setAttribute("href", href);
    }
  }

  /**
   * Public-ish helper for later steps and the final submit page.
   * Returns everything saved across the booking flow so far.
   */
  function getBookingState() {
    const state = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.indexOf(STORAGE_PREFIX) === 0) {
          state[key.replace(STORAGE_PREFIX, "")] = localStorage.getItem(key);
        }
      }
    } catch (_) {
      /* ignore */
    }
    return state;
  }

  /* ============================================================
     Step 3 — calendar + time slot controllers
     Activate only when their DOM is present, so steps 1 & 2 are
     unaffected.
     ============================================================ */

  const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];

  function pad2(n) {
    return n < 10 ? "0" + n : "" + n;
  }

  function todayMidnight() {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return t;
  }

  const TREATMENT_LABELS = {
    cleaning: "Cleaning",
    filling: "Filling",
    extraction: "Extraction",
    xray: "X-Ray",
    whitening: "Whitening",
    checkup: "Checkup",
    "root-canal": "Root Canal",
    other: "Other",
  };

  const TREATMENT_REVIEW = {
    cleaning: {
      title: "Routine Checkup & Cleaning",
      duration: "60 Minute Session",
    },
    filling: {
      title: "Dental Filling",
      duration: "45 Minute Session",
    },
    extraction: {
      title: "Tooth Extraction",
      duration: "50 Minute Session",
    },
    xray: {
      title: "Dental X-Ray",
      duration: "30 Minute Session",
    },
    whitening: {
      title: "Teeth Whitening",
      duration: "75 Minute Session",
    },
    checkup: {
      title: "Routine Checkup",
      duration: "30 Minute Session",
    },
    "root-canal": {
      title: "Root Canal Treatment",
      duration: "90 Minute Session",
    },
    other: {
      title: "Custom Treatment",
      duration: "60 Minute Session",
    },
  };

  const TREATMENT_IMAGES = {
    cleaning: "images/treatment-cleaning.png",
    filling: "images/treatment-filling.png",
    extraction: "images/treatment-extraction.png",
    xray: "images/treatment-xray.png",
    whitening: "images/treatment-whitening.png",
    checkup: "images/treatment-checkup.png",
    "root-canal": "images/treatment-root-canal.png",
  };

  let DOCTOR_LABELS = {
    "ahmed-hassan": "Dr. Ahmed Hassan",
    "james-chen": "Dr. James Chen",
    "sarah-jenkins": "Dr. Sarah Jenkins",
    "robert-walsh": "Dr. Robert Walsh",
  };

  let loadedDoctors = [];

  function getInitials(name) {
    return name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || "DR";
  }

  async function loadDoctorsFromAPI() {
    if (typeof patientApiRequest !== "function") return [];
    try {
      const doctors = await patientApiRequest("/doctors/list");
      if (Array.isArray(doctors)) {
        loadedDoctors = doctors;
        doctors.forEach((doc) => {
          DOCTOR_LABELS[String(doc.id)] = doc.name;
        });
        return doctors;
      }
    } catch (err) {
      console.warn("Failed to load doctors:", err);
    }
    return [];
  }

  function renderDoctorsList(doctors, container, nextBtn) {
    if (!container) return;

    if (!doctors.length) {
      container.innerHTML = '<p class="practitioner-loading">No doctors available.</p>';
      if (nextBtn) nextBtn.disabled = true;
      return;
    }

    const storedValue = safeStorageGet(getStepKey());
    const storedDoctorId = safeStorageGet(STORAGE_PREFIX + "doctor_id");

    container.innerHTML = doctors
      .map((doc, idx) => {
        const isSelected = storedDoctorId
          ? String(doc.id) === storedDoctorId
          : idx === 0;
        return `
          <button
            type="button"
            class="practitioner-card booking-option${isSelected ? " is-selected" : ""}"
            role="radio"
            aria-checked="${isSelected ? "true" : "false"}"
            data-value="${doc.id}"
            data-doctor-name="${doc.name}"
          >
            <span class="practitioner-card__avatar">${getInitials(doc.name)}</span>
            <span class="practitioner-card__info">
              <strong class="practitioner-card__name">${doc.name}</strong>
              <span class="practitioner-card__specialty">${doc.clinic_name || "General Dentistry"}</span>
            </span>
            <span class="practitioner-card__badge practitioner-card__badge--available">Available</span>
          </button>
        `;
      })
      .join("");

    const options = $all(".booking-option", container);
    wireOptions(options, nextBtn);

    options.forEach((opt) => {
      opt.addEventListener("click", () => {
        const docId = opt.getAttribute("data-value");
        safeStorageSet(STORAGE_PREFIX + "doctor_id", docId);
      });
    });

    const selected = options.find((opt) => opt.classList.contains("is-selected"));
    if (selected) {
      safeStorageSet(getStepKey(), selected.getAttribute("data-value"));
      safeStorageSet(STORAGE_PREFIX + "doctor_id", selected.getAttribute("data-value"));
      if (nextBtn) nextBtn.disabled = false;
    } else if (options.length) {
      setSelected(options[0], options, nextBtn);
      safeStorageSet(STORAGE_PREFIX + "doctor_id", options[0].getAttribute("data-value"));
    }
  }

  async function initPractitionerPage(nextBtn) {
    const container = document.getElementById("practitionerList");
    if (!container) return false;
    if (!document.body.classList.contains("booking-practitioner-page")) return false;

    const doctors = await loadDoctorsFromAPI();
    renderDoctorsList(doctors, container, nextBtn);
    return true;
  }

  function initBookingSummary() {
    const titleEl = document.getElementById("bookingSummaryTreatment");
    const doctorEl = document.getElementById("bookingSummaryDoctor");
    const imageEl = document.getElementById("bookingSummaryImage");
    if (!titleEl || !doctorEl) return;

    const state = getBookingState();
    const treatmentKey = state.step1 || "cleaning";
    const doctorKey = state.step2 || "ahmed-hassan";

    titleEl.textContent =
      TREATMENT_LABELS[treatmentKey] || "Appointment";
    doctorEl.textContent =
      "with " + (DOCTOR_LABELS[doctorKey] || "your practitioner");

    if (imageEl) {
      const src = TREATMENT_IMAGES[treatmentKey];
      if (src) {
        imageEl.src = src;
        imageEl.hidden = false;
      } else {
        imageEl.hidden = true;
      }
    }
  }

  function makeBookingCalendar(root, onSelect) {
    const monthSel = root.querySelector("[data-cal-month]");
    const yearSel = root.querySelector("[data-cal-year]");
    const titleEl = root.querySelector("[data-cal-title]");
    const prevBtn = root.querySelector("[data-cal-prev]");
    const nextBtn = root.querySelector("[data-cal-next]");
    const daysEl = root.querySelector("[data-cal-days]");

    const useTitleMode = Boolean(titleEl && (!monthSel || !yearSel));
    const useSelectMode = Boolean(monthSel && yearSel);

    if (!prevBtn || !nextBtn || !daysEl) return null;
    if (!useTitleMode && !useSelectMode) return null;

    const today = new Date();
    let viewYear = today.getFullYear();
    let viewMonth = today.getMonth();
    let selectedISO = null;

    function populateSelects() {
      if (!useSelectMode) return;
      MONTH_NAMES.forEach((name, idx) => {
        const opt = document.createElement("option");
        opt.value = String(idx);
        opt.textContent = name.slice(0, 3);
        monthSel.appendChild(opt);
      });
      const startYear = today.getFullYear();
      for (let y = startYear; y <= startYear + 2; y++) {
        const opt = document.createElement("option");
        opt.value = String(y);
        opt.textContent = String(y);
        yearSel.appendChild(opt);
      }
      monthSel.value = String(viewMonth);
      yearSel.value = String(viewYear);
    }

    function syncView() {
      if (useSelectMode) {
        monthSel.value = String(viewMonth);
        yearSel.value = String(viewYear);
      }
      if (useTitleMode && titleEl) {
        titleEl.textContent = MONTH_NAMES[viewMonth] + " " + viewYear;
      }
    }

    function isoOf(y, m, d) {
      return y + "-" + pad2(m + 1) + "-" + pad2(d);
    }

    function makeCell(num, opts) {
      opts = opts || {};
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-day";
      btn.textContent = String(num);
      if (opts.muted) btn.classList.add("cal-day--muted");
      if (opts.past) btn.classList.add("cal-day--past");
      if (opts.available) btn.classList.add("cal-day--available");
      if (opts.muted || opts.past) btn.disabled = true;
      if (opts.iso) btn.dataset.date = opts.iso;
      if (opts.selected) btn.classList.add("is-selected");
      if (opts.iso && !opts.muted && !opts.past) {
        btn.addEventListener("click", () => {
          selectedISO = opts.iso;
          render();
          if (typeof onSelect === "function") onSelect(opts.iso);
        });
      }
      return btn;
    }

    function render() {
      daysEl.innerHTML = "";
      syncView();

      const firstDay = new Date(viewYear, viewMonth, 1);
      const startWeekday = (firstDay.getDay() + 6) % 7;
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
      const prevDays = new Date(viewYear, viewMonth, 0).getDate();
      const todayStart = todayMidnight();

      for (let i = startWeekday - 1; i >= 0; i--) {
        daysEl.appendChild(makeCell(prevDays - i, { muted: true }));
      }

      for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(viewYear, viewMonth, d);
        const past = date < todayStart;
        const iso = isoOf(viewYear, viewMonth, d);
        daysEl.appendChild(
          makeCell(d, {
            iso: iso,
            past: past,
            available: !past,
            selected: selectedISO === iso,
          })
        );
      }

      const filled = startWeekday + daysInMonth;
      const trailing = (7 - (filled % 7)) % 7;
      for (let d = 1; d <= trailing; d++) {
        daysEl.appendChild(makeCell(d, { muted: true }));
      }
    }

    function shiftMonth(delta) {
      viewMonth += delta;
      if (viewMonth < 0) {
        viewMonth = 11;
        viewYear--;
      } else if (viewMonth > 11) {
        viewMonth = 0;
        viewYear++;
      }
      render();
    }

    prevBtn.addEventListener("click", () => shiftMonth(-1));
    nextBtn.addEventListener("click", () => shiftMonth(1));

    if (useSelectMode) {
      monthSel.addEventListener("change", () => {
        viewMonth = parseInt(monthSel.value, 10) || 0;
        render();
      });
      yearSel.addEventListener("change", () => {
        viewYear = parseInt(yearSel.value, 10) || today.getFullYear();
        render();
      });
    }

    populateSelects();
    render();

    return {
      restore(iso) {
        if (!iso) return;
        const parts = iso.split("-");
        if (parts.length !== 3) return;
        const y = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10) - 1;
        if (Number.isNaN(y) || Number.isNaN(m)) return;
        viewYear = y;
        viewMonth = m;
        selectedISO = iso;
        render();
      },
      get value() {
        return selectedISO;
      },
    };
  }

  function makeTimeSlots(slots, onSelect) {
    function setSelected(slot) {
      slots.forEach((s) => {
        s.classList.toggle("is-selected", s === slot);
        s.setAttribute("aria-checked", s === slot ? "true" : "false");
      });
      if (typeof onSelect === "function") {
        onSelect(slot ? slot.getAttribute("data-slot") : "");
      }
    }

    slots.forEach((slot) => {
      slot.setAttribute("role", "radio");
      slot.setAttribute("aria-checked", "false");
      slot.addEventListener("click", () => setSelected(slot));
    });

    return {
      restore(value) {
        if (!value) return;
        const match = slots.find(
          (s) => s.getAttribute("data-slot") === value
        );
        if (match) setSelected(match);
      },
      get value() {
        const active = slots.find((s) =>
          s.classList.contains("is-selected")
        );
        return active ? active.getAttribute("data-slot") : "";
      },
    };
  }

  function initStep3(nextBtn) {
    const calRoot = document.querySelector("[data-cal-root]");
    const slotEls = $all(".booking-slot");
    if (!calRoot || !slotEls.length) return false;

    initBookingSummary();

    const dateKey = STORAGE_PREFIX + "step3-date";
    const slotKey = STORAGE_PREFIX + "step3-slot";

    const state = {
      date: safeStorageGet(dateKey) || "",
      slot: safeStorageGet(slotKey) || "",
    };

    function refreshButton() {
      if (!nextBtn) return;
      nextBtn.disabled = !(state.date && state.slot);
    }

    const calendar = makeBookingCalendar(calRoot, (iso) => {
      state.date = iso;
      safeStorageSet(dateKey, iso);
      refreshButton();
    });

    const slots = makeTimeSlots(slotEls, (value) => {
      state.slot = value;
      safeStorageSet(slotKey, value);
      refreshButton();
    });

    if (calendar && state.date) calendar.restore(state.date);
    if (slots) {
      if (state.slot) {
        slots.restore(state.slot);
      } else if (document.body.classList.contains("booking-datetime-page")) {
        slots.restore("11:15 AM");
        state.slot = "11:15 AM";
        safeStorageSet(slotKey, state.slot);
      }
    }

    refreshButton();
    return true;
  }

  function formatReviewDate(iso) {
    if (!iso) return "";
    const parts = iso.split("-");
    if (parts.length !== 3) return iso;
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10) - 1;
    const d = parseInt(parts[2], 10);
    if (Number.isNaN(y) || Number.isNaN(m) || Number.isNaN(d)) return iso;
    const date = new Date(y, m, d);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  function initStep4() {
    if (!document.body.classList.contains("booking-review-page")) return false;

    const state = getBookingState();
    const treatmentKey = state.step1 || "cleaning";
    const doctorId = state.doctor_id || state.step2;
    const dateIso = state["step3-date"] || "";
    const slot = state["step3-slot"] || "";
    const notesKey = STORAGE_PREFIX + "step4-notes";

    const review = TREATMENT_REVIEW[treatmentKey] || TREATMENT_REVIEW.cleaning;
    const titleEl = document.getElementById("reviewTreatmentTitle");
    const durationEl = document.getElementById("reviewTreatmentDuration");
    const doctorEl = document.getElementById("reviewDoctor");
    const dateTimeEl = document.getElementById("reviewDateTime");
    const imageEl = document.getElementById("reviewTreatmentImage");
    const notesEl = document.getElementById("bookingNotes");
    const confirmBtn = document.getElementById("bookingConfirmBtn");
    const cancelBtn = document.getElementById("bookingCancelBtn");

    if (titleEl) titleEl.textContent = review.title;
    if (durationEl) durationEl.textContent = review.duration;
    if (doctorEl) {
      doctorEl.textContent = DOCTOR_LABELS[doctorId] || "Your specialist";
    }
    if (dateTimeEl) {
      const formattedDate = formatReviewDate(dateIso);
      dateTimeEl.textContent =
        formattedDate && slot
          ? formattedDate + " • " + slot
          : formattedDate || slot || "—";
    }
    if (imageEl) {
      const src = TREATMENT_IMAGES[treatmentKey];
      if (src) {
        imageEl.src = src;
        imageEl.hidden = false;
      } else {
        imageEl.hidden = true;
      }
    }

    if (notesEl) {
      const storedNotes = safeStorageGet(notesKey);
      if (storedNotes) notesEl.value = storedNotes;
      notesEl.addEventListener("input", () => {
        safeStorageSet(notesKey, notesEl.value.trim());
      });
    }

    if (confirmBtn) {
      confirmBtn.addEventListener("click", async () => {
        if (notesEl) {
          safeStorageSet(notesKey, notesEl.value.trim());
        }
        confirmBtn.disabled = true;
        confirmBtn.textContent = "Booking...";
        var bookingState = getBookingState();
        // #region agent log
        fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',runId:'booking-confirm',hypothesisId:'H2',location:'patient-booking.js:confirmBtn:click',message:'Confirm button clicked',data:{bookingState:bookingState,hasPatientApiRequest:typeof patientApiRequest==='function'},timestamp:Date.now()})}).catch(()=>{});
        // #endregion
        try {
          var apiResult = await commitBookingToAPI(bookingState);
          // #region agent log
          fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',runId:'booking-confirm',hypothesisId:'H2',location:'patient-booking.js:confirmBtn:apiSuccess',message:'API booking succeeded',data:{apiResult:apiResult},timestamp:Date.now()})}).catch(()=>{});
          // #endregion
          commitBookingFromState();
          window.location.href = "patient-book-success.html";
        } catch (err) {
          // #region agent log
          fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',runId:'booking-confirm',hypothesisId:'H2',location:'patient-booking.js:confirmBtn:apiError',message:'API booking failed',data:{error:err&&err.message?err.message:'unknown'},timestamp:Date.now()})}).catch(()=>{});
          // #endregion
          commitBookingFromState();
          console.warn("API booking failed, saved locally:", err);
          window.location.href = "patient-book-success.html";
        }
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener("click", () => {
        window.location.href = "patient-book-cancel.html";
      });
    }

    return true;
  }

  /* ============================================================
     Success page — finalises the booking: pushes it onto a local
     "appointments" list and clears in-progress booking keys so a
     refresh doesn't double-save.
     ============================================================ */

  const APPOINTMENTS_KEY = "dentscan:appointments";
  const CONFIRMED_BOOKING_KEY = "dentscan:last-booking-confirmation";

  function readAppointments() {
    try {
      const raw = localStorage.getItem(APPOINTMENTS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function writeAppointments(list) {
    try {
      localStorage.setItem(APPOINTMENTS_KEY, JSON.stringify(list));
    } catch (_) {
      /* ignore */
    }
  }

  function clearBookingKeys() {
    const toRemove = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.indexOf(STORAGE_PREFIX) === 0) {
          toRemove.push(key);
        }
      }
      toRemove.forEach((k) => localStorage.removeItem(k));
    } catch (_) {
      /* ignore */
    }
  }

  function saveConfirmedBookingSnapshot(appt) {
    try {
      sessionStorage.setItem(CONFIRMED_BOOKING_KEY, JSON.stringify(appt));
    } catch (_) {
      /* ignore */
    }
  }

  function getConfirmedBookingSnapshot() {
    try {
      const raw = sessionStorage.getItem(CONFIRMED_BOOKING_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function slotToTime(slot) {
    if (!slot) return "09:00";
    var match = slot.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
    if (!match) return "09:00";
    var h = parseInt(match[1], 10);
    var m = match[2];
    var ampm = match[3].toUpperCase();
    if (ampm === "PM" && h < 12) h += 12;
    if (ampm === "AM" && h === 12) h = 0;
    return (h < 10 ? "0" + h : "" + h) + ":" + m;
  }

  async function commitBookingToAPI(state) {
    // #region agent log
    fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',runId:'booking-confirm',hypothesisId:'H1',location:'patient-booking.js:commitBookingToAPI:entry',message:'commitBookingToAPI called',data:{hasPatientApiRequest:typeof patientApiRequest==='function',stateKeys:Object.keys(state||{})},timestamp:Date.now()})}).catch(()=>{});
    // #endregion
    if (typeof patientApiRequest !== "function") return null;
    var date = state["step3-date"];
    var slot = state["step3-slot"];
    var treatment = state.step1;
    var notes = state["step4-notes"] || "";
    if (!date || !slot || !treatment) return null;

    var time = slotToTime(slot);
    var appointmentAt = date + " " + time + ":00";
    var review = TREATMENT_REVIEW[treatment] || TREATMENT_REVIEW.cleaning;

    var doctorId = state.doctor_id ? parseInt(state.doctor_id, 10) : null;

    if (!doctorId) {
      var doctors = [];
      try { doctors = await patientApiRequest("/doctors/list"); } catch (doctorErr) {
        // #region agent log
        fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',runId:'booking-confirm',hypothesisId:'H3',location:'patient-booking.js:commitBookingToAPI:doctorsListError',message:'Failed to fetch doctors list',data:{error:doctorErr&&doctorErr.message?doctorErr.message:'unknown'},timestamp:Date.now()})}).catch(()=>{});
        // #endregion
      }
      doctorId = doctors.length > 0 ? doctors[0].id : null;
    }

    // #region agent log
    fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',runId:'booking-confirm',hypothesisId:'H3',location:'patient-booking.js:commitBookingToAPI:doctorResolved',message:'Doctor resolved',data:{doctorId:doctorId,appointmentAt:appointmentAt,type:review.title,hasToken:typeof getPatientToken==='function'?Boolean(getPatientToken()):false},timestamp:Date.now()})}).catch(()=>{});
    // #endregion
    if (!doctorId) throw new Error("No doctors available. Please try again later.");

    return patientApiRequest("/patient/appointments", {
      method: "POST",
      body: JSON.stringify({
        doctor_id: doctorId,
        appointment_at: appointmentAt,
        type: review.title,
        notes: notes || null,
      }),
    });
  }

  function commitBookingFromState() {
    const state = getBookingState();
    const date = state["step3-date"];
    const slot = state["step3-slot"];
    const doctorId = state.doctor_id || state.step2;
    const treatment = state.step1;
    const notes = state["step4-notes"] || "";

    if (!date || !slot || !doctorId || !treatment) return null;

    const appointments = readAppointments();
    const review = TREATMENT_REVIEW[treatment] || TREATMENT_REVIEW.cleaning;
    const newAppt = {
      id: "apt-" + Date.now(),
      treatment: treatment,
      treatmentLabel: review.title,
      doctor: doctorId,
      doctorLabel: DOCTOR_LABELS[doctorId] || "Your specialist",
      date: date,
      slot: slot,
      notes: notes,
      clinic: "Mansoura",
      status: "pending",
      bookedAt: new Date().toISOString(),
    };
    appointments.push(newAppt);
    writeAppointments(appointments);
    saveConfirmedBookingSnapshot(newAppt);
    clearBookingKeys();
    return newAppt;
  }

  function initSuccessPage() {
    /* Step 4 may have already committed before redirect. */
    if (!getConfirmedBookingSnapshot()) {
      commitBookingFromState();
    }
  }

  async function init() {
    if (document.body.classList.contains("booking-success-page")) {
      initSuccessPage();
      return;
    }

    if (!document.body.classList.contains("booking-page")) return;

    updateProgressBar();
    wireBackButton();

    const nextBtn = document.getElementById("bookingNextBtn");
    wireNextButton(nextBtn);

    if (initStep4()) return;

    if (initStep3(nextBtn)) return;

    if (await initPractitionerPage(nextBtn)) return;

    const options = $all(".booking-option");
    wireOptions(options, nextBtn);
    restoreSelection(options, nextBtn);

    if (nextBtn && options.length && !safeStorageGet(getStepKey())) {
      if (document.body.classList.contains("booking-treatment-page")) {
        const defaultOption =
          options.find((opt) => opt.getAttribute("data-value") === "cleaning") ||
          options.find((opt) => !isOptionDisabled(opt));
        if (defaultOption) {
          setSelected(defaultOption, options, nextBtn);
        }
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // Expose tiny API in case other scripts on later steps need it.
  window.DentScanBooking = {
    getState: getBookingState,
    storageKeyPrefix: STORAGE_PREFIX,
    getAppointments: readAppointments,
    appointmentsKey: APPOINTMENTS_KEY,
    clearInProgressBooking: clearBookingKeys,
    formatReviewDate: formatReviewDate,
    getTreatmentReviewTitle: function (key) {
      const review = TREATMENT_REVIEW[key] || TREATMENT_REVIEW.cleaning;
      return review.title;
    },
    getDoctorLabel: function (key) {
      return DOCTOR_LABELS[key] || "Your specialist";
    },
    getConfirmedBooking: getConfirmedBookingSnapshot,
    formatSuccessDateTime: function (iso, slot) {
      if (!iso) return slot || "";
      const parts = iso.split("-");
      if (parts.length !== 3) return iso + (slot ? " • " + slot : "");
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      const d = parseInt(parts[2], 10);
      if (Number.isNaN(y) || Number.isNaN(m) || Number.isNaN(d)) {
        return iso + (slot ? " • " + slot : "");
      }
      const date = new Date(y, m, d);
      const dayName = date.toLocaleDateString("en-US", { weekday: "long" });
      const datePart = date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      return dayName + ", " + datePart + (slot ? " • " + slot : "");
    },
  };
})();
