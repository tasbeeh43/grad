const page = document.body.dataset.page;

const formatDate = (dateValue) => {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return dateValue;
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

const statusClass = (status) => status.toLowerCase().replace(/\s+/g, "-");
const apiDownloadUrl = (relativePath) => {
  if (!relativePath) return "#";
  if (/^https?:\/\//i.test(relativePath)) return relativePath;
  // Demo mode: no real backend storage - keep link inert but valid.
  return "#";
};

const showToast = (message, isError = false) => {
  const wrap = document.getElementById("toastWrap");
  if (!wrap) return;
  const toast = document.createElement("div");
  toast.className = `toast${isError ? " error" : ""}`;
  toast.textContent = message;
  toast.addEventListener("animationend", () => toast.remove(), { once: true });
  wrap.appendChild(toast);
};

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "--";

const renderPatients = (patients) => {
  const grid = document.getElementById("patientsGrid");
  if (!grid) return;

  if (!patients.length) {
    grid.innerHTML = `
      <article class="card">
        <strong>No patients found.</strong>
        <p class="muted" style="margin:0.35rem 0 0;">Try another search or add a new patient record.</p>
      </article>
      <a class="patient-add-card" href="doctor-add-patient.html"><div><span>+</span>Add New Patient</div></a>
    `;
    return;
  }

  grid.innerHTML = `
    ${patients
      .map(
        (patient) => `
          <article class="patient-rich-card">
            <div class="patient-rich-head">
              <span class="patient-rich-avatar">${getInitials(patient.name)}</span>
              <div class="patient-rich-meta">
                <strong>${patient.name}</strong>
                <span class="patient-rich-id">Patient ID: #${patient.id}</span>
              </div>
            </div>
            <div class="patient-rich-body">
              <span>Age: ${patient.age}</span>
              <span>Last Visit: ${formatDate(patient.lastVisit)}</span>
              <span>Treatment: <span class="badge ${statusClass(patient.case_status)}">${patient.case_status}</span></span>
            </div>
            <div class="patient-rich-actions">
              <a class="btn secondary" href="doctor-patient-profile.html?id=${patient.id}">View</a>
              <button class="btn secondary" type="button" data-action="update-patient" data-id="${patient.id}">Update</button>
              <button class="btn secondary" type="button" data-action="delete-patient" data-id="${patient.id}">Delete</button>
            </div>
          </article>
        `
      )
      .join("")}
    <a class="patient-add-card" href="doctor-add-patient.html"><div><span>+</span>Add New Patient</div></a>
  `;
};

const initPatientsPage = async () => {
  const searchInput = document.getElementById("searchPatient");
  const topSearchInput = document.getElementById("patientsSearchTop");
  const statusFilter = document.getElementById("statusFilter");
  const grid = document.getElementById("patientsGrid");
  let currentPatients = [];

  const applyFilters = async () => {
    const patients = await DoctorWorkflowData.getPatients({
      search: (searchInput?.value || "").trim(),
      status: statusFilter?.value || ""
    });
    currentPatients = patients.map((item) => ({ ...item, lastVisit: item.last_visit || item.lastVisit }));
    renderPatients(currentPatients);
  };

  searchInput?.addEventListener("input", () => applyFilters().catch(() => showToast("Failed to load patients", true)));
  topSearchInput?.addEventListener("input", () => {
    if (!searchInput) return;
    searchInput.value = topSearchInput.value;
    applyFilters().catch(() => showToast("Failed to load patients", true));
  });
  searchInput?.addEventListener("input", () => {
    if (topSearchInput) topSearchInput.value = searchInput.value;
  });
  statusFilter?.addEventListener("change", () => applyFilters().catch(() => showToast("Failed to load patients", true)));

  grid?.addEventListener("click", async (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) return;
    const action = target.dataset.action;
    const patientId = target.dataset.id;
    if (!action || !patientId) return;

    const patient = currentPatients.find((entry) => String(entry.id) === String(patientId));
    if (!patient) return;

    if (action === "delete-patient") {
      const shouldDelete = window.confirm(`Delete ${patient.name}?`);
      if (!shouldDelete) return;
      try {
        await DoctorWorkflowData.deletePatient(patientId);
        showToast("Patient deleted successfully.");
        await applyFilters();
      } catch (error) {
        showToast(error.message || "Failed to delete patient.", true);
      }
    }

    if (action === "update-patient") {
      const nextStatus = window.prompt(
        "Update case status (Under Treatment / Follow-up / Completed):",
        patient.case_status || "Under Treatment"
      );
      if (!nextStatus) return;
      try {
        await DoctorWorkflowData.updatePatient(patientId, {
          case_status: nextStatus,
          last_visit: new Date().toISOString().slice(0, 10)
        });
        showToast("Patient updated successfully.");
        await applyFilters();
      } catch (error) {
        showToast(error.message || "Failed to update patient.", true);
      }
    }
  });

  await applyFilters();
};

const initProfilePage = async () => {
  const params = new URLSearchParams(window.location.search);
  const patientId = params.get("id");
  if (!patientId) return;
  const container = document.getElementById("profileContent");
  if (!container) return;

  let patient = null;
  try {
    patient = await DoctorWorkflowData.getPatient(patientId);
  } catch {
    patient = null;
  }

  if (!patient) {
    container.innerHTML = "<p>Patient not found.</p>";
    return;
  }

  container.innerHTML = `
    <div class="profile-grid">
      <article class="page-panel">
        <h3>${patient.name}</h3>
        <p>Age: ${patient.age}</p>
        <p>Gender: ${patient.gender}</p>
        <p>Phone: ${patient.phone}</p>
        <p>Status: <span class="badge ${statusClass(patient.case_status)}">${patient.case_status}</span></p>
        <p>Medical Notes: ${patient.medical_notes || "No notes yet."}</p>
      </article>
      <article class="page-panel">
        <h3>Uploaded Reports / Scans</h3>
        <div class="list"><div class="list-item">${patient.scan_path || "No scan uploaded"}</div></div>
      </article>
    </div>
  `;

  const treatments = document.getElementById("treatmentTimeline");
  const timeline = patient.analyses && patient.analyses.length
    ? patient.analyses.map((entry) => ({
        title: "AI Analysis",
        date: entry.created_at,
        note: entry.result
      }))
    : [{ title: "Profile Created", date: patient.created_at, note: "No treatment updates yet." }];

  if (treatments) {
    treatments.innerHTML = timeline
      .map(
        (entry) => `
          <div class="timeline-item">
            <strong>${entry.title}</strong>
            <p>${formatDate(entry.date)} - ${entry.note}</p>
          </div>
        `
      )
      .join("");
  }
};

const initAppointmentsPage = async () => {
  const wrap = document.getElementById("appointmentsList");
  if (!wrap) return;

  const filterWrap = document.getElementById("appointmentsFilters");
  let activeFilter = "all";

  const render = async () => {
    const appointments = await DoctorWorkflowData.getAppointments();

    const normalized = appointments.map((a) => ({
      ...a,
      statusKey: statusClass(a.status || "")
    }));

    const filtered = activeFilter === "all"
      ? normalized
      : normalized.filter((a) => a.statusKey === activeFilter);

    wrap.innerHTML = `
      <div class="table-wrap" role="region" aria-label="Appointments table">
        <table class="data-table">
          <thead>
            <tr>
              <th scope="col">Patient</th>
              <th scope="col">Type</th>
              <th scope="col">Status</th>
              <th scope="col">Date &amp; Time</th>
              <th scope="col" style="text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.map((appointment) => `
              <tr>
                <td><strong>${appointment.patient?.name || "Patient"}</strong></td>
                <td>${appointment.type || "-"}</td>
                <td><span class="badge ${appointment.statusKey}">${appointment.status || "-"}</span></td>
                <td>${formatDate(appointment.appointment_at)}</td>
                <td style="text-align:right;">
                  <div class="row-actions">
                    <button class="btn secondary" data-action="reschedule" data-id="${appointment.id}">Reschedule</button>
                    <button class="btn secondary" data-action="cancel" data-id="${appointment.id}">Cancel</button>
                  </div>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  };

  filterWrap?.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) return;
    const next = target.dataset.status;
    if (!next) return;
    activeFilter = next;
    Array.from(filterWrap.querySelectorAll("button.pill")).forEach((btn) => {
      const pressed = btn === target;
      btn.classList.toggle("active", pressed);
      btn.setAttribute("aria-pressed", pressed ? "true" : "false");
    });
    render().catch(() => showToast("Failed to refresh appointments", true));
  });

  wrap.addEventListener("click", async (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) return;
    const action = target.dataset.action;
    const id = target.dataset.id;
    if (!action || !id) return;

    try {
      if (action === "cancel") {
        await DoctorWorkflowData.cancelAppointment(id);
        showToast("Appointment cancelled.");
      }
      if (action === "reschedule") {
        await DoctorWorkflowData.updateAppointment(id, { status: "Rescheduled" });
        showToast("Appointment marked as rescheduled.");
      }
      await render();
    } catch (error) {
      showToast(error.message || "Failed to update appointment", true);
    }
  });

  await render();
};

const initReportsPage = async () => {
  const list = document.getElementById("reportsList");
  const filterWrap = document.getElementById("reportsFilters");
  if (!list) return;

  let activeFilter = "all";

  const buildReports = (patients) => {
    const reports = [];
    patients.forEach((p) => {
      if (p.scan_path) {
        reports.push({
          id: `scan-${p.id}`,
          patientId: p.id,
          type: "X-Ray",
          title: `X-Ray Scan - ${p.name}`,
          date: p.updated_at || p.created_at,
          patient: p.name,
          meta: p.scan_path
        });
      }
      if (Array.isArray(p.analyses)) {
        p.analyses.forEach((a, idx) => {
          reports.push({
            id: `ai-${p.id}-${idx}`,
            patientId: p.id,
            type: "Treatment",
            title: `AI Analysis - ${p.name}`,
            date: a.created_at,
            patient: p.name,
            meta: a.result
          });
        });
      }
    });
    return reports.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  };

  const render = async () => {
    const patients = await DoctorWorkflowData.getPatients().catch(() => []);
    const normalized = patients.map((item) => ({ ...item, lastVisit: item.last_visit || item.lastVisit }));
    const reports = buildReports(normalized);

    const filtered = activeFilter === "all"
      ? reports
      : activeFilter === "monthly"
        ? reports.filter((r) => {
            const value = new Date(r.date || 0);
            const now = new Date();
            return value.getFullYear() === now.getFullYear() && value.getMonth() === now.getMonth();
          })
        : reports.filter((r) => r.type.toLowerCase() === activeFilter);

    list.innerHTML = filtered.length
      ? filtered
          .map(
            (r) => `
            <article class="card">
              <div class="card-row">
                <div class="card-meta">
                  <strong>${r.title}</strong>
                  <span class="muted">${formatDate(r.date)} • ${r.type} • ${r.patient}</span>
                </div>
                <span class="badge ${r.type.toLowerCase() === "x-ray" ? "under-treatment" : "completed"}">${r.type}</span>
              </div>
              <p class="muted" style="margin:0.65rem 0 0;">${(r.meta || "").toString().slice(0, 140)}</p>
              <div class="row-actions" style="margin-top:0.75rem;">
                <a class="btn secondary" href="doctor-patient-profile.html?id=${r.patientId || ""}">View</a>
                ${
                  r.meta && String(r.meta).includes("/")
                    ? `<a class="btn secondary" href="${apiDownloadUrl(String(r.meta))}" target="_blank" rel="noopener">Download</a>`
                    : `<button class="btn secondary" type="button" disabled>Download</button>`
                }
              </div>
            </article>
          `
          )
          .join("")
      : `<div class="card"><strong>No reports yet.</strong><p class="muted" style="margin:0.35rem 0 0;">Upload scans or run AI analysis to generate reports.</p></div>`;
  };

  filterWrap?.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) return;
    const next = target.dataset.type;
    if (!next) return;
    activeFilter = next;
    Array.from(filterWrap.querySelectorAll("button.pill")).forEach((btn) => {
      const pressed = btn === target;
      btn.classList.toggle("active", pressed);
      btn.setAttribute("aria-pressed", pressed ? "true" : "false");
    });
    render().catch(() => showToast("Failed to load reports", true));
  });

  await render();
};

const initAiPage = () => {
  const input = document.getElementById("scanInput");
  const runBtn = document.getElementById("runAnalysisBtn");
  const output = document.getElementById("analysisResult");
  const preview = document.getElementById("scanPreview");
  const patientSelect = document.getElementById("analysisPatientId");
  let selectedFile = null;

  const handleSelectedFile = (file) => {
    selectedFile = file || null;
    if (!preview) return;
    if (!selectedFile || !selectedFile.type.startsWith("image/")) {
      preview.classList.remove("visible");
      preview.removeAttribute("src");
      return;
    }
    const fileReader = new FileReader();
    fileReader.onload = (event) => {
      preview.src = event.target?.result;
      preview.classList.add("visible");
    };
    fileReader.readAsDataURL(selectedFile);
  };

  input?.addEventListener("change", () => {
    const [file] = input.files || [];
    handleSelectedFile(file);
  });

  const dropzone = input?.closest(".ai-dropzone");
  if (dropzone) {
    ["dragenter", "dragover"].forEach((evt) =>
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.add("is-drag-over");
      })
    );
    dropzone.addEventListener("dragleave", (e) => {
      if (dropzone.contains(e.relatedTarget)) return;
      dropzone.classList.remove("is-drag-over");
    });
    dropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropzone.classList.remove("is-drag-over");
      const [file] = e.dataTransfer?.files || [];
      if (file) handleSelectedFile(file);
    });
  }

  DoctorWorkflowData.getPatients()
    .then((patients) => {
      if (!patientSelect) return;
      patientSelect.innerHTML = `
        <option value="">Link to patient (optional)</option>
        ${patients.map((p) => `<option value="${p.id}">${p.name}</option>`).join("")}
      `;
    })
    .catch(() => {});

  runBtn?.addEventListener("click", () => {
    if (!selectedFile) {
      showToast("Please upload a scan first.", true);
      return;
    }
    if (selectedFile.size > 5 * 1024 * 1024) {
      showToast("Scan file is too large (max 5MB).", true);
      return;
    }

    runBtn.disabled = true;
    output.innerHTML = "<p>Running AI analysis...</p>";

    const formData = new FormData();
    formData.append("scan", selectedFile);
    if (patientSelect?.value) formData.append("patient_id", patientSelect.value);
    DoctorWorkflowData.analyzeScan(formData)
      .then((result) => {
        output.innerHTML = `
      <div class="result-card">
        <p><strong>AI Result:</strong> ${result.result}</p>
        <p><strong>Confidence:</strong> ${result.confidence}%</p>
        <p><strong>Suggested diagnosis:</strong> ${result.suggested_diagnosis}</p>
        <p><strong>Recommendations:</strong> ${result.recommendations}</p>
      </div>
    `;
      })
      .catch(() => {
        showToast("Analysis failed. Try again.", true);
      })
      .finally(() => {
        runBtn.disabled = false;
      });
  });
};

const initMessagesPage = async () => {
  const notifBtn = document.getElementById("notifBtn");
  const dropdown = document.getElementById("notifDropdown");
  const notifList = document.getElementById("notifList");
  const conversationsList = document.getElementById("conversationsList");
  const chatMessages = document.getElementById("chatMessages");
  const activeChatHeader = document.getElementById("activeChatHeader");
  const searchInput = document.getElementById("messagesSearch");
  const composeForm = document.getElementById("chatComposeForm");
  const composeInput = document.getElementById("chatComposeInput");
  const convoToggleBtn = document.getElementById("convoToggleBtn");
  const conversationPanel = document.getElementById("conversationPanel");

  let selectedConversationKey = "";
  let allConversations = [];

  const formatTime = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  };

  const getInitials = (name = "") =>
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || "--";

  const isDoctorMessage = (message) => {
    if (typeof message.is_from_doctor === "boolean") return message.is_from_doctor;
    if (typeof message.direction === "string") return message.direction.toLowerCase() === "outgoing";
    return (message.sender_name || "").toLowerCase().includes("doctor");
  };

  const normalizeMessages = (messages) =>
    messages.map((item, index) => ({
      ...item,
      _index: index,
      _timestamp: item.created_at || item.updated_at || item.sent_at || "",
      _counterpart: item.patient_name || item.sender_name || "Patient",
      _isDoctor: isDoctorMessage(item)
    }));

  const groupConversations = (messages) => {
    const map = new Map();
    messages.forEach((msg) => {
      const key = msg._counterpart || "Patient";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(msg);
    });
    return Array.from(map.entries())
      .map(([key, items]) => {
        const sorted = items.sort((a, b) => {
          const aTime = new Date(a._timestamp || 0).getTime();
          const bTime = new Date(b._timestamp || 0).getTime();
          return aTime - bTime || a._index - b._index;
        });
        const last = sorted[sorted.length - 1] || null;
        const unread = sorted.some((msg) => !msg.is_read && !msg._isDoctor);
        return {
          key,
          name: key,
          initials: getInitials(key),
          preview: last?.body || "No message preview",
          time: formatTime(last?._timestamp),
          unread,
          messages: sorted
        };
      })
      .sort((a, b) => {
        const aLast = a.messages[a.messages.length - 1];
        const bLast = b.messages[b.messages.length - 1];
        const aTime = new Date(aLast?._timestamp || 0).getTime();
        const bTime = new Date(bLast?._timestamp || 0).getTime();
        return bTime - aTime;
      });
  };

  const renderChat = (conversation) => {
    if (!chatMessages || !activeChatHeader || !conversation) return;

    activeChatHeader.innerHTML = `
      <div class="chat-user">
        <span class="chat-avatar">${conversation.initials}</span>
        <div>
          <strong>${conversation.name}</strong>
          <p class="muted">${conversation.unread ? "Unread messages" : "All messages read"}</p>
        </div>
      </div>
    `;

    chatMessages.innerHTML = conversation.messages.length
      ? conversation.messages
          .map(
            (msg) => `
            <div class="chat-row ${msg._isDoctor ? "right" : "left"}">
              <article class="chat-bubble">
                <p>${msg.body || ""}</p>
                <small>${formatDate(msg._timestamp)} ${formatTime(msg._timestamp)}</small>
              </article>
            </div>
          `
          )
          .join("")
      : `<div class="empty-chat"><p>No messages in this conversation.</p></div>`;

    chatMessages.scrollTop = chatMessages.scrollHeight;
  };

  const renderConversations = (conversations) => {
    if (!conversationsList) return;
    conversationsList.innerHTML = conversations
      .map(
        (conv) => `
          <button class="conversation-item ${conv.key === selectedConversationKey ? "active" : ""}" type="button" data-conversation="${conv.key}">
            <span class="conv-avatar">${conv.initials}</span>
            <span class="conv-meta">
              <strong>${conv.name}</strong>
              <p>${conv.preview}</p>
            </span>
            <span class="conv-side">
              <span class="conv-time">${conv.time || "--:--"}</span>
              ${conv.unread ? '<span class="conv-dot" aria-hidden="true"></span>' : ""}
            </span>
          </button>
        `
      )
      .join("");
  };

  const renderBySearch = () => {
    const query = (searchInput?.value || "").trim().toLowerCase();
    const visible = query
      ? allConversations.filter((conv) =>
          conv.name.toLowerCase().includes(query) || conv.preview.toLowerCase().includes(query)
        )
      : allConversations;

    renderConversations(visible);
    if (!visible.find((conv) => conv.key === selectedConversationKey)) {
      selectedConversationKey = visible[0]?.key || "";
    }
    renderChat(visible.find((conv) => conv.key === selectedConversationKey));
  };

  if (notifList) {
    const notifications = await DoctorWorkflowData.getNotifications().catch(() => []);
    notifList.innerHTML = notifications
      .map((item) => `<div class="list-item"><span>${item.title}</span><small>${formatDate(item.created_at)}</small></div>`)
      .join("");
  }

  if (conversationsList && chatMessages && activeChatHeader) {
    // #region agent log
    fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',location:'doctor-workflow.js:MESSAGES',message:'Loading messages',data:{},timestamp:Date.now(),hypothesisId:'D'})}).catch(()=>{});
    // #endregion
    const rawMessages = await DoctorWorkflowData.getMessages().catch((e) => { fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',location:'doctor-workflow.js:MSG_ERR',message:'Failed to load messages',data:{error:e.message},timestamp:Date.now(),hypothesisId:'D'})}).catch(()=>{}); return []; });
    // #region agent log
    fetch('http://127.0.0.1:7527/ingest/766a0fa4-0d90-42ee-975a-3e8afd66aef0',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'3231ac'},body:JSON.stringify({sessionId:'3231ac',location:'doctor-workflow.js:MSG_LOADED',message:'Messages loaded',data:{count:rawMessages.length},timestamp:Date.now(),hypothesisId:'D'})}).catch(()=>{});
    // #endregion
    allConversations = groupConversations(normalizeMessages(rawMessages));

    selectedConversationKey = allConversations[0]?.key || "";
    renderBySearch();

    conversationsList.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const button = target.closest("button[data-conversation]");
      if (!(button instanceof HTMLButtonElement)) return;
      const key = button.dataset.conversation || "";
      selectedConversationKey = key;
      renderBySearch();
      if (conversationPanel?.classList.contains("open")) {
        conversationPanel.classList.remove("open");
      }
    });
  }

  notifBtn?.addEventListener("click", () => {
    dropdown?.classList.toggle("open");
  });

  convoToggleBtn?.addEventListener("click", () => {
    conversationPanel?.classList.toggle("open");
  });

  searchInput?.addEventListener("input", renderBySearch);

  composeForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const messageBody = composeInput?.value.trim() || "";
    if (!messageBody) return;
    if (!selectedConversationKey) {
      showToast("Please select a conversation first.", true);
      return;
    }

    try {
      await DoctorWorkflowData.sendMessage({
        sender_name: selectedConversationKey,
        body: messageBody,
        is_read: true
      });

      const activeConversation = allConversations.find((conv) => conv.key === selectedConversationKey);
      if (activeConversation) {
        const nowIso = new Date().toISOString();
        activeConversation.messages.push({
          sender_name: "Doctor",
          body: messageBody,
          is_read: true,
          _isDoctor: true,
          _timestamp: nowIso,
          _counterpart: selectedConversationKey
        });
        activeConversation.preview = messageBody;
        activeConversation.time = formatTime(nowIso);
      }
      if (composeInput) composeInput.value = "";
      renderBySearch();
    } catch (error) {
      showToast(error.message || "Failed to send message.", true);
    }
  });
};

const initPage = async () => {
  try {
    const menuBtn = document.getElementById("menuBtn");
    const sidebar = document.getElementById("sidebar");
    if (menuBtn && sidebar) {
      menuBtn.addEventListener("click", () => {
        sidebar.classList.toggle("open");
      });
    }
    if (page === "patients") await initPatientsPage();
    if (page === "patient-profile") await initProfilePage();
    if (page === "appointments") await initAppointmentsPage();
    if (page === "ai-analysis") initAiPage();
    if (page === "messages") await initMessagesPage();
    if (page === "reports") await initReportsPage();
  } catch (error) {
    showToast(error.message || "Failed to load page data.", true);
  }
};

initPage();
