/**
 * Appointment confirmed screen — populated after Confirm Booking.
 */
(function () {
  "use strict";

  let confirmedAppt = null;

  function pad2(n) {
    return n < 10 ? "0" + n : "" + n;
  }

  function parseSlotMinutes(slot) {
    if (!slot) return { hours: 10, minutes: 30 };
    const match = slot.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!match) return { hours: 10, minutes: 30 };
    let hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const meridiem = match[3].toUpperCase();
    if (meridiem === "PM" && hours < 12) hours += 12;
    if (meridiem === "AM" && hours === 12) hours = 0;
    return { hours: hours, minutes: minutes };
  }

  function populateUI(appt) {
    if (!appt) return;
    confirmedAppt = appt;
    const api = window.DentScanBooking;

    const dateTimeEl = document.getElementById("successDateTime");
    const treatmentEl = document.getElementById("successTreatment");
    const doctorEl = document.getElementById("successDoctor");

    if (dateTimeEl && api) {
      dateTimeEl.textContent = api.formatSuccessDateTime(appt.date, appt.slot);
    }
    if (treatmentEl) {
      treatmentEl.textContent = appt.treatmentLabel || appt.treatment || "Appointment";
    }
    if (doctorEl) {
      doctorEl.textContent = appt.doctorLabel || "Your specialist";
    }
  }

  function formatIcsDate(date, hours, minutes) {
    return (
      date.getFullYear() +
      pad2(date.getMonth() + 1) +
      pad2(date.getDate()) +
      "T" +
      pad2(hours) +
      pad2(minutes) +
      "00"
    );
  }

  function downloadCalendarIcs(appt) {
    const parts = (appt.date || "").split("-");
    if (parts.length !== 3) return;
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10) - 1;
    const d = parseInt(parts[2], 10);
    const slot = parseSlotMinutes(appt.slot);
    const start = new Date(y, m, d, slot.hours, slot.minutes, 0);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    const title = (appt.treatmentLabel || "Dental Appointment") + " — DentScan";
    const description =
      "Practitioner: " +
      (appt.doctorLabel || "") +
      "\\nClinic: " +
      (appt.clinic || "Mansoura");

    const ics =
      "BEGIN:VCALENDAR\r\n" +
      "VERSION:2.0\r\n" +
      "PRODID:-//DentScan//Booking//EN\r\n" +
      "BEGIN:VEVENT\r\n" +
      "UID:" +
      (appt.id || "dentscan-appt") +
      "@dentscan.app\r\n" +
      "DTSTAMP:" +
      formatIcsDate(new Date(), new Date().getHours(), new Date().getMinutes()) +
      "\r\n" +
      "DTSTART:" +
      formatIcsDate(start, slot.hours, slot.minutes) +
      "\r\n" +
      "DTEND:" +
      formatIcsDate(end, end.getHours(), end.getMinutes()) +
      "\r\n" +
      "SUMMARY:" +
      title +
      "\r\n" +
      "DESCRIPTION:" +
      description +
      "\r\n" +
      "LOCATION:Mansoura\r\n" +
      "END:VEVENT\r\n" +
      "END:VCALENDAR\r\n";

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "dentscan-appointment.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function wireActions() {
    const calendarBtn = document.getElementById("successAddCalendar");
    if (calendarBtn) {
      calendarBtn.addEventListener("click", () => {
        if (confirmedAppt) downloadCalendarIcs(confirmedAppt);
      });
    }
  }

  function init() {
    wireActions();
    const api = window.DentScanBooking;
    const appt = api && api.getConfirmedBooking ? api.getConfirmedBooking() : null;
    if (appt) {
      populateUI(appt);
      return;
    }
    window.location.href = "patient-book-step1.html";
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
