const STAGES = ["Applied", "Screening", "Interview", "Offer", "Rejected"];
const PRIORITIES = ["Low", "Medium", "High"];

const state = {
  jobs: [],
  summary: null,
  filters: {
    q: "",
    stage: "",
    priority: ""
  }
};

const elements = {
  totalMetric: document.querySelector("#totalMetric"),
  activeMetric: document.querySelector("#activeMetric"),
  interviewMetric: document.querySelector("#interviewMetric"),
  offerMetric: document.querySelector("#offerMetric"),
  searchInput: document.querySelector("#searchInput"),
  stageFilter: document.querySelector("#stageFilter"),
  priorityFilter: document.querySelector("#priorityFilter"),
  resultCount: document.querySelector("#resultCount"),
  jobList: document.querySelector("#jobList"),
  stageBars: document.querySelector("#stageBars"),
  nextActions: document.querySelector("#nextActions"),
  dialog: document.querySelector("#jobDialog"),
  form: document.querySelector("#jobForm"),
  dialogTitle: document.querySelector("#dialogTitle"),
  formError: document.querySelector("#formError"),
  deleteButton: document.querySelector("#deleteButton"),
  newJobButton: document.querySelector("#newJobButton"),
  closeDialogButton: document.querySelector("#closeDialogButton"),
  fields: {
    id: document.querySelector("#jobId"),
    company: document.querySelector("#companyInput"),
    role: document.querySelector("#roleInput"),
    location: document.querySelector("#locationInput"),
    stage: document.querySelector("#stageInput"),
    priority: document.querySelector("#priorityInput"),
    appliedDate: document.querySelector("#appliedDateInput"),
    nextAction: document.querySelector("#nextActionInput"),
    nextActionDate: document.querySelector("#nextActionDateInput"),
    notes: document.querySelector("#notesInput")
  }
};

function optionList(select, values, includeEmpty = false) {
  select.innerHTML = includeEmpty ? select.innerHTML : "";
  values.forEach((value) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    select.append(option);
  });
}

function formatDate(value) {
  if (!value) return "No date set";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(`${value}T00:00:00`));
}

function daysUntil(value) {
  if (!value) return "";
  const today = new Date();
  const target = new Date(`${value}T00:00:00`);
  today.setHours(0, 0, 0, 0);
  const days = Math.round((target - today) / 86400000);
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days < 0) return `${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} overdue`;
  return `in ${days} days`;
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || Object.values(error.errors || {})[0] || "Request failed.");
  }

  if (response.status === 204) return null;
  return response.json();
}

function buildQuery() {
  const params = new URLSearchParams();
  Object.entries(state.filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  return params.toString();
}

async function loadData() {
  const query = buildQuery();
  const [jobs, summary] = await Promise.all([
    api(`/api/jobs${query ? `?${query}` : ""}`),
    api("/api/summary")
  ]);
  state.jobs = jobs;
  state.summary = summary;
  render();
}

function render() {
  renderMetrics();
  renderJobs();
  renderStageBars();
  renderNextActions();
}

function renderMetrics() {
  elements.totalMetric.textContent = state.summary.total;
  elements.activeMetric.textContent = state.summary.active;
  elements.interviewMetric.textContent = state.summary.interviews;
  elements.offerMetric.textContent = state.summary.offers;
}

function renderJobs() {
  elements.resultCount.textContent = `${state.jobs.length} role${state.jobs.length === 1 ? "" : "s"}`;

  if (!state.jobs.length) {
    elements.jobList.innerHTML = `<div class="empty-state">No applications match these filters.</div>`;
    return;
  }

  elements.jobList.innerHTML = state.jobs
    .map(
      (job) => `
        <article class="job-card">
          <div>
            <div class="job-title">
              <strong>${escapeHtml(job.role)}</strong>
              <span>at ${escapeHtml(job.company)}</span>
            </div>
            <p class="job-meta">${escapeHtml(job.location || "Location not set")} · Applied ${formatDate(job.appliedDate)}</p>
            <p class="job-notes">${escapeHtml(job.notes || "No notes yet.")}</p>
            <div class="tag-row">
              <span class="tag">${escapeHtml(job.stage)}</span>
              <span class="tag priority-${job.priority.toLowerCase()}">${escapeHtml(job.priority)} priority</span>
              <span class="tag">${escapeHtml(job.nextAction || "No action set")} ${job.nextActionDate ? `· ${daysUntil(job.nextActionDate)}` : ""}</span>
            </div>
          </div>
          <button class="edit-button" type="button" data-edit="${job.id}">Edit</button>
        </article>
      `
    )
    .join("");
}

function renderStageBars() {
  const max = Math.max(1, ...Object.values(state.summary.byStage));
  elements.stageBars.innerHTML = STAGES.map((stage) => {
    const count = state.summary.byStage[stage] || 0;
    const width = Math.max(6, (count / max) * 100);
    return `
      <div class="stage-row">
        <span>${stage}</span>
        <div class="bar-track"><div class="bar-fill" style="width: ${width}%"></div></div>
        <strong>${count}</strong>
      </div>
    `;
  }).join("");
}

function renderNextActions() {
  if (!state.summary.upcoming.length) {
    elements.nextActions.innerHTML = `<div class="empty-state">No upcoming actions yet.</div>`;
    return;
  }

  elements.nextActions.innerHTML = state.summary.upcoming
    .map(
      (job) => `
        <article class="action-item">
          <strong>${escapeHtml(job.nextAction || "Follow up")}</strong>
          <span>${escapeHtml(job.company)} · ${formatDate(job.nextActionDate)} · ${daysUntil(job.nextActionDate)}</span>
        </article>
      `
    )
    .join("");
}

function jobFromForm() {
  return {
    company: elements.fields.company.value,
    role: elements.fields.role.value,
    location: elements.fields.location.value,
    stage: elements.fields.stage.value,
    priority: elements.fields.priority.value,
    appliedDate: elements.fields.appliedDate.value,
    nextAction: elements.fields.nextAction.value,
    nextActionDate: elements.fields.nextActionDate.value,
    notes: elements.fields.notes.value
  };
}

function fillForm(job = {}) {
  elements.form.reset();
  elements.formError.textContent = "";
  elements.fields.id.value = job.id || "";
  elements.fields.company.value = job.company || "";
  elements.fields.role.value = job.role || "";
  elements.fields.location.value = job.location || "";
  elements.fields.stage.value = job.stage || "Applied";
  elements.fields.priority.value = job.priority || "Medium";
  elements.fields.appliedDate.value = job.appliedDate || new Date().toISOString().slice(0, 10);
  elements.fields.nextAction.value = job.nextAction || "";
  elements.fields.nextActionDate.value = job.nextActionDate || "";
  elements.fields.notes.value = job.notes || "";
  elements.deleteButton.hidden = !job.id;
  elements.dialogTitle.textContent = job.id ? "Edit application" : "Add application";
}

function openForm(job) {
  fillForm(job);
  elements.dialog.showModal();
}

async function saveJob(event) {
  event.preventDefault();
  elements.formError.textContent = "";
  const id = elements.fields.id.value;
  const isNew = !id;

  try {
    await api(id ? `/api/jobs/${id}` : "/api/jobs", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(jobFromForm())
    });
    elements.dialog.close();
    if (isNew) {
      state.filters = { q: "", stage: "", priority: "" };
      elements.searchInput.value = "";
      elements.stageFilter.value = "";
      elements.priorityFilter.value = "";
    }
    await loadData();
  } catch (error) {
    elements.formError.textContent = error.message;
  }
}

async function deleteJob() {
  const id = elements.fields.id.value;
  if (!id) return;

  await api(`/api/jobs/${id}`, { method: "DELETE" });
  elements.dialog.close();
  await loadData();
}

function bindEvents() {
  elements.newJobButton.addEventListener("click", () => openForm());
  elements.closeDialogButton.addEventListener("click", () => elements.dialog.close());
  elements.form.addEventListener("submit", saveJob);
  elements.deleteButton.addEventListener("click", deleteJob);

  elements.searchInput.addEventListener("input", (event) => {
    state.filters.q = event.target.value;
    loadData();
  });
  elements.stageFilter.addEventListener("change", (event) => {
    state.filters.stage = event.target.value;
    loadData();
  });
  elements.priorityFilter.addEventListener("change", (event) => {
    state.filters.priority = event.target.value;
    loadData();
  });

  elements.jobList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-edit]");
    if (!button) return;
    const job = state.jobs.find((item) => item.id === button.dataset.edit);
    if (job) openForm(job);
  });
}

optionList(elements.stageFilter, STAGES, true);
optionList(elements.priorityFilter, PRIORITIES, true);
optionList(elements.fields.stage, STAGES);
optionList(elements.fields.priority, PRIORITIES);
bindEvents();
loadData();
