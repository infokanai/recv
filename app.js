const STORAGE_KEY = "resume_cv_builder_state_v1";
const DB_NAME = "ResumeCVPhotoDB";
const STORE_NAME = "photos";
const PHOTO_KEY = "profile_photo";

const DEFAULT_STATE = {
  template: "classic",
  photoAlign: "left",
  photoDataUrl: "",
  personal: {
    fullName: "Jordan Taylor",
    jobTitle: "Senior Product Designer & Front-End Engineer",
    email: "jordan.taylor@example.com",
    phone: "+1 (555) 234-5678",
    location: "Austin, TX",
    website: "https://jordantaylor.dev",
    summary:
      "Product-focused designer and engineer with 7+ years building accessible web applications, design systems, and clear user workflows."
  },
  experience: [
    {
      role: "Senior Product Designer",
      org: "Northstar Cloud",
      period: "2023 – Present",
      details: "Led design system adoption across 6 product squads, cutting UI implementation time by 30%."
    },
    {
      role: "Product Designer",
      org: "Clearwater Analytics",
      period: "2020 – 2023",
      details: "Designed reporting workflows and self-serve onboarding used by over 45,000 weekly active users."
    }
  ],
  education: [
    {
      degree: "B.S. in Human-Computer Interaction",
      institution: "University of Texas at Austin",
      period: "2016 – 2020",
      details: "Focus on interface systems, typography, and usability research."
    }
  ],
  extras: [
    {
      title: "Open-Source Accessible UI Primitives",
      meta: "Project • 2024",
      details: "Maintained keyboard-navigable components with automated WCAG contrast checks."
    }
  ],
  skills: "Design Systems, Accessibility (WCAG), HTML / CSS / JavaScript, User Research, Prototyping"
};

function deepClone(obj) {
  if (typeof structuredClone === "function") {
    try {
      return structuredClone(obj);
    } catch (_) {
      // Fallback below
    }
  }
  return JSON.parse(JSON.stringify(obj));
}

let state = loadInitialState();

function openPhotoDB() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function savePhotoToIDB(dataUrl) {
  try {
    const db = await openPhotoDB();
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    if (dataUrl) {
      store.put(dataUrl, PHOTO_KEY);
    } else {
      store.delete(PHOTO_KEY);
    }
  } catch (_) {
    // Ignore IDB errors
  }
}

async function loadPhotoFromIDB() {
  try {
    const db = await openPhotoDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(PHOTO_KEY);
      req.onsuccess = () => resolve(req.result || "");
      req.onerror = () => resolve("");
    });
  } catch (_) {
    return "";
  }
}

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return deepClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    const base = deepClone(DEFAULT_STATE);
    return {
      ...base,
      template: parsed.template || base.template,
      photoAlign: parsed.photoAlign === "right" ? "right" : "left",
      photoDataUrl: typeof parsed.photoDataUrl === "string" ? parsed.photoDataUrl : "",
      personal: {
        ...base.personal,
        ...(parsed.personal && typeof parsed.personal === "object" ? parsed.personal : {})
      },
      experience: Array.isArray(parsed.experience) ? parsed.experience : base.experience,
      education: Array.isArray(parsed.education) ? parsed.education : base.education,
      extras: Array.isArray(parsed.extras) ? parsed.extras : base.extras,
      skills: typeof parsed.skills === "string" ? parsed.skills : base.skills
    };
  } catch (_) {
    return deepClone(DEFAULT_STATE);
  }
}

function persistState(markSaved = true) {
  const compactState = { ...state };
  if (compactState.photoDataUrl && compactState.photoDataUrl.length > 400000) {
    savePhotoToIDB(compactState.photoDataUrl);
    compactState.photoDataUrl = "";
  } else {
    savePhotoToIDB(compactState.photoDataUrl || "");
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(compactState));
  } catch (_) {
    try {
      const withoutPhoto = { ...compactState, photoDataUrl: "" };
      savePhotoToIDB(state.photoDataUrl || "");
      localStorage.setItem(STORAGE_KEY, JSON.stringify(withoutPhoto));
    } catch (err) {
      console.warn("Storage warning:", err);
    }
  }

  if (markSaved) {
    const statusEl = document.getElementById("saveStatus");
    if (statusEl) {
      statusEl.textContent = "Saved locally";
    }
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function syncEditorFromState() {
  document.getElementById("templateSelect").value = state.template;
  document.getElementById("alignLeftBtn").classList.toggle("active", state.photoAlign === "left");
  document.getElementById("alignRightBtn").classList.toggle("active", state.photoAlign === "right");

  const p = state.personal;
  document.getElementById("fullName").value = p.fullName || "";
  document.getElementById("jobTitle").value = p.jobTitle || "";
  document.getElementById("email").value = p.email || "";
  document.getElementById("phone").value = p.phone || "";
  document.getElementById("location").value = p.location || "";
  document.getElementById("website").value = p.website || "";
  document.getElementById("summary").value = p.summary || "";
  document.getElementById("skillsInput").value = state.skills || "";

  renderRepeaters();
}

function renderRepeaters() {
  const expContainer = document.getElementById("experienceList");
  expContainer.innerHTML = state.experience
    .map(
      (item, idx) => `
      <div class="repeater-item" data-collection="experience" data-index="${idx}">
        <div class="repeater-top">
          <span>Role #${idx + 1}</span>
          <button type="button" class="btn btn-ghost btn-sm remove-repeater-btn">Remove</button>
        </div>
        <div class="grid-2">
          <div class="field-group">
            <label>Job Title / Role</label>
            <input type="text" data-field="role" value="${escapeHtml(item.role)}" />
          </div>
          <div class="field-group">
            <label>Organization</label>
            <input type="text" data-field="org" value="${escapeHtml(item.org)}" />
          </div>
        </div>
        <div class="field-group">
          <label>Period</label>
          <input type="text" data-field="period" value="${escapeHtml(item.period)}" />
        </div>
        <div class="field-group">
          <label>Highlights</label>
          <textarea rows="2" data-field="details">${escapeHtml(item.details)}</textarea>
        </div>
      </div>`
    )
    .join("");

  const eduContainer = document.getElementById("educationList");
  eduContainer.innerHTML = state.education
    .map(
      (item, idx) => `
      <div class="repeater-item" data-collection="education" data-index="${idx}">
        <div class="repeater-top">
          <span>Education #${idx + 1}</span>
          <button type="button" class="btn btn-ghost btn-sm remove-repeater-btn">Remove</button>
        </div>
        <div class="grid-2">
          <div class="field-group">
            <label>Degree / Program</label>
            <input type="text" data-field="degree" value="${escapeHtml(item.degree)}" />
          </div>
          <div class="field-group">
            <label>Institution</label>
            <input type="text" data-field="institution" value="${escapeHtml(item.institution)}" />
          </div>
        </div>
        <div class="field-group">
          <label>Period / Year</label>
          <input type="text" data-field="period" value="${escapeHtml(item.period)}" />
        </div>
        <div class="field-group">
          <label>Notes</label>
          <textarea rows="2" data-field="details">${escapeHtml(item.details)}</textarea>
        </div>
      </div>`
    )
    .join("");

  const extraContainer = document.getElementById("extraList");
  extraContainer.innerHTML = state.extras
    .map(
      (item, idx) => `
      <div class="repeater-item" data-collection="extras" data-index="${idx}">
        <div class="repeater-top">
          <span>Item #${idx + 1}</span>
          <button type="button" class="btn btn-ghost btn-sm remove-repeater-btn">Remove</button>
        </div>
        <div class="grid-2">
          <div class="field-group">
            <label>Title</label>
            <input type="text" data-field="title" value="${escapeHtml(item.title)}" />
          </div>
          <div class="field-group">
            <label>Type / Year</label>
            <input type="text" data-field="meta" value="${escapeHtml(item.meta)}" />
          </div>
        </div>
        <div class="field-group">
          <label>Description</label>
          <textarea rows="2" data-field="details">${escapeHtml(item.details)}</textarea>
        </div>
      </div>`
    )
    .join("");
}

function bindRepeaterDelegation() {
  const editorPanel = document.querySelector(".editor-panel");
  if (!editorPanel) return;

  editorPanel.addEventListener("input", (e) => {
    const target = e.target;
    if (!target || !target.matches("[data-field]")) return;
    const itemEl = target.closest(".repeater-item");
    if (!itemEl) return;

    const collection = itemEl.dataset.collection;
    const index = Number(itemEl.dataset.index);
    const field = target.dataset.field;
    if (!Array.isArray(state[collection]) || !state[collection][index]) return;

    state[collection][index][field] = target.value;
    persistState();
    renderPreview();
  });

  editorPanel.addEventListener("click", (e) => {
    const btn = e.target.closest(".remove-repeater-btn");
    if (!btn) return;
    const itemEl = btn.closest(".repeater-item");
    if (!itemEl) return;

    const collection = itemEl.dataset.collection;
    const index = Number(itemEl.dataset.index);
    if (!Array.isArray(state[collection])) return;

    state[collection].splice(index, 1);
    persistState();
    renderRepeaters();
    renderPreview();
  });
}

function renderPreview() {
  const sheet = document.getElementById("a4Sheet");
  if (!sheet) return;

  sheet.className = `a4-sheet template-${state.template} align-${state.photoAlign}`;

  const p = state.personal || {};
  const contactParts = [p.email, p.phone, p.location, p.website].filter(Boolean);
  const photoHtml = state.photoDataUrl
    ? `<img src="${state.photoDataUrl}" alt="Profile photo of ${escapeHtml(p.fullName)}" class="cv-photo" />`
    : "";

  const infoBlockHtml = `
    <div class="cv-identity">
      <h1 class="cv-name">${escapeHtml(p.fullName || "Your Name")}</h1>
      ${p.jobTitle ? `<div class="cv-role">${escapeHtml(p.jobTitle)}</div>` : ""} <div class="cv-contact"> ${contactParts.map((c) => `<span>${escapeHtml(c)}</span>`).join("")}
      </div>
    </div>
  `;

  const headerHtml =
    state.photoAlign === "right"
      ? `<header class="cv-header cv-header--photo-right">${infoBlockHtml}${photoHtml}</header>`
      : `<header class="cv-header cv-header--photo-left">${photoHtml}${infoBlockHtml}</header>`;

  const summaryHtml = p.summary
    ? `<section class="cv-section"><h2 class="cv-section-title">Summary</h2><p class="cv-entry-desc">${escapeHtml(p.summary)}</p></section>`
    : "";

  const experienceHtml = state.experience.length
    ? `<section class="cv-section"><h2 class="cv-section-title">Experience</h2>${state.experience
        .map(
          (exp) => `
          <div class="cv-entry">
            <div class="cv-entry-head">
              <span>${escapeHtml(exp.role)}</span>
              <span>${escapeHtml(exp.period)}</span>
            </div>
            <div class="cv-entry-sub">${escapeHtml(exp.org)}</div>${exp.details ? `<p class="cv-entry-desc">${escapeHtml(exp.details)}</p>` : ""}
          </div>`
        )
        .join("")}</section>`
    : "";

  const educationHtml = state.education.length
    ? `<section class="cv-section"><h2 class="cv-section-title">Education</h2>${state.education
        .map(
          (edu) => `
          <div class="cv-entry">
            <div class="cv-entry-head">
              <span>${escapeHtml(edu.degree)}</span>
              <span>${escapeHtml(edu.period)}</span>
            </div>
            <div class="cv-entry-sub">${escapeHtml(edu.institution)}</div>${edu.details ? `<p class="cv-entry-desc">${escapeHtml(edu.details)}</p>` : ""}
          </div>`
        )
        .join("")}</section>`
    : "";

  const extrasHtml = state.extras.length
    ? `<section class="cv-section"><h2 class="cv-section-title">Projects &amp; Credentials</h2>${state.extras
        .map(
          (ex) => `
          <div class="cv-entry">
            <div class="cv-entry-head">
              <span>${escapeHtml(ex.title)}</span>
              <span>${escapeHtml(ex.meta)}</span>
            </div>
            ${ex.details ? `<p class="cv-entry-desc">${escapeHtml(ex.details)}</p>` : ""}
          </div>`
        )
        .join("")}</section>`
    : "";

  const skillList = String(state.skills || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const skillsHtml = skillList.length
    ? `<section class="cv-section"><h2 class="cv-section-title">Skills</h2><div class="cv-skills">${skillList
        .map((skill) => `<span class="cv-skill-chip">${escapeHtml(skill)}</span>`)
        .join("")}</div></section>`
    : "";

  if (state.template === "modern") {
    sheet.innerHTML = `
      ${headerHtml}
      <div class="cv-body-grid">
        <aside class="cv-sidebar">
          ${summaryHtml}
          ${skillsHtml}
          ${educationHtml}
        </aside>
        <div class="cv-main">
          ${experienceHtml}
          ${extrasHtml}
        </div>
      </div>
    `;
  } else {
    sheet.innerHTML = `
      ${headerHtml}
      ${summaryHtml}
      ${experienceHtml}
      ${educationHtml}
      ${extrasHtml}
      ${skillsHtml}
    `;
  }
}

function bindEvents() {
  bindRepeaterDelegation();

  document.getElementById("templateSelect").addEventListener("change", (e) => {
    state.template = e.target.value;
    persistState();
    renderPreview();
  });

  document.getElementById("alignLeftBtn").addEventListener("click", () => {
    state.photoAlign = "left";
    document.getElementById("alignLeftBtn").classList.add("active");
    document.getElementById("alignRightBtn").classList.remove("active");
    persistState();
    renderPreview();
  });

  document.getElementById("alignRightBtn").addEventListener("click", () => {
    state.photoAlign = "right";
    document.getElementById("alignRightBtn").classList.add("active");
    document.getElementById("alignLeftBtn").classList.remove("active");
    persistState();
    renderPreview();
  });

  document.getElementById("photoInput").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      state.photoDataUrl = String(reader.result || "");
      persistState();
      renderPreview();
    };
    reader.readAsDataURL(file);
  });

  document.getElementById("removePhotoBtn").addEventListener("click", () => {
    state.photoDataUrl = "";
    document.getElementById("photoInput").value = "";
    persistState();
    renderPreview();
  });

  const personalFields = ["fullName", "jobTitle", "email", "phone", "location", "website", "summary"];
  personalFields.forEach((id) => {
    document.getElementById(id).addEventListener("input", (e) => {
      state.personal
