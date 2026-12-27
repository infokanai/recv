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

let state = loadInitialState();

function openPhotoDB() {
  return new Promise((resolve, reject) => {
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
    // Ignore IDB errors in restricted contexts
  }
}

async function loadPhotoFromIDB() {
  try {
    const db = await openPhotoDB();
    return new Promise((resolve) => {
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
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_STATE),
      ...parsed,
      personal: {
        ...DEFAULT_STATE.personal,
