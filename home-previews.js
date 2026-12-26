import { initializeApp } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-app.js";
import {
  getFirestore,
  collection,
  getDocs,
  query,
  where
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCjpJJ9w42f68UKbrccGqEj9nre2wh9pYQ",
  authDomain: "story-of-shutterbug.firebaseapp.com",
  projectId: "story-of-shutterbug",
  messagingSenderId: "884550276222",
  appId: "1:884550276222:web:516a67d585982f0f85b42f"
};

const app = initializeApp(firebaseConfig, "homepage-content-previews");
const db = getFirestore(app);

const previewIds = {
  shutterbug: document.getElementById("preview-shutterbug"),
  poetry: document.getElementById("preview-poetry"),
  earthian: document.getElementById("preview-earthian")
};

function safeHttpsUrl(value) {
  const source = String(value || "").trim();
  if (!source) return "";
  try {
    const url = new URL(source);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function cloudinaryPreviewUrl(source) {
  const safe = safeHttpsUrl(source);
  if (!safe) return "";
  try {
    const url = new URL(safe);
    if (url.hostname !== "res.cloudinary.com") return safe;
    const parts = url.pathname.split("/");
    const uploadIndex = parts.indexOf("upload");
    if (uploadIndex < 0) return safe;
    parts.splice(uploadIndex + 1, 0, "f_auto,q_auto:eco,w_520,h_340,c_fill,g_auto");
    url.pathname = parts.join("/");
    return url.href;
  } catch {
    return safe;
  }
}

function timestamp(value) {
  if (value && typeof value.toMillis === "function") return value.toMillis();
  const parsed = Date.parse(value || "");
  return Number.isFinite(parsed) ? parsed : 0;
}

function createTile(item, index, mode) {
  const tile = document.createElement("div");
  tile.className = "portfolio-preview-tile";

  if (mode === "poetry") {
    tile.classList.add("portfolio-preview-poem");

    const eyebrow = document.createElement("span");
    eyebrow.className = "portfolio-preview-eyebrow";
    eyebrow.textContent = item.meta || "FROM THE POEMS";

    const title = document.createElement("span");
    title.className = "portfolio-preview-title";
    title.textContent = item.title || "Untitled poem";

    const copy = document.createElement("span");
    copy.className = "portfolio-preview-copy";
    copy.textContent = item.content || "A few words from the poetry archive.";

    tile.append(eyebrow, title, copy);
    return tile;
  }

  tile.classList.add("portfolio-preview-photo");

  const image = document.createElement("img");
  image.src = item.src;
  image.alt = item.alt || item.title || "Archive preview";
  image.loading = "lazy";
  image.decoding = "async";
  image.fetchPriority = "low";
  image.onerror = () => {
    tile.classList.remove("portfolio-preview-photo");
    tile.classList.add("portfolio-preview-placeholder");
    tile.replaceChildren();
    const label = document.createElement("span");
    label.className = "portfolio-preview-title";
    label.textContent = item.title || (mode === "earthian" ? "A memory" : "A photograph");
    tile.appendChild(label);
  };

  const label = document.createElement("span");
  label.className = "portfolio-preview-title";
  label.textContent = item.category || item.title || (mode === "earthian" ? "Life moments" : "Gallery moment");
  tile.append(image, label);
  return tile;
}

function renderTiles(container, items, mode) {
  if (!container || !items.length) return;
  const fragment = document.createDocumentFragment();
  items.slice(0, 4).forEach((item, index) => {
    fragment.appendChild(createTile(item, index, mode));
  });
  container.replaceChildren(fragment);
}

function getImageSources(value) {
  if (typeof value === "string") {
    const src = safeHttpsUrl(value);
    return src ? [{src}] : [];
  }
  if (!value || typeof value !== "object") return [];
  const src = safeHttpsUrl(value.src || value.downloadURL || value.url || value.imageUrl);
  return src ? [{src, alt: value.alt || value.title || ""}] : [];
}

async function loadShutterbugPreview() {
  const container = previewIds.shutterbug;
  if (!container) return;

  try {
    const snapshot = await getDocs(collection(db, "media"));
    const photos = snapshot.docs
      .map(doc => ({id: doc.id, ...doc.data()}))
      .filter(item =>
        item.resource_type !== "video" &&
        safeHttpsUrl(item.secure_url || item.url)
      )
      .sort((a, b) => timestamp(b.uploadedAt || b.createdAt) - timestamp(a.uploadedAt || a.createdAt))
      .slice(0, 4)
      .map(item => ({
        src: cloudinaryPreviewUrl(item.secure_url || item.url),
        title: item.title || item.filename || "Photo",
        category: item.category || "Shutterbug"
      }));

    renderTiles(container, photos, "photos");
  } catch (error) {
    console.warn("Shutterbug homepage preview could not load:", error);
  }
}

async function loadPoetryPreview() {
  const container = previewIds.poetry;
  if (!container) return;

  try {
    const snapshot = await getDocs(query(
      collection(db, "poems"),
      where("published", "==", true)
    ));

    const poems = snapshot.docs
      .map(doc => doc.data())
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
      .slice(0, 4)
      .map(poem => ({
        title: poem.title || "Untitled",
        meta: poem.meta || "POEM",
        content: String(poem.content || "").replace(/\s+/g, " ").trim().slice(0, 110)
      }));

    renderTiles(container, poems, "poetry");
  } catch (error) {
    console.warn("Poetry homepage preview could not load:", error);
  }
}

async function loadEarthianPreview() {
  const container = previewIds.earthian;
  if (!container) return;

  try {
    const [entriesSnapshot, archiveMediaSnapshot] = await Promise.all([
      getDocs(collection(db, "entries")),
      getDocs(collection(db, "archiveMedia"))
    ]);

    const mediaById = new Map();
    archiveMediaSnapshot.docs.forEach(doc => mediaById.set(doc.id, doc.data()));

    const candidates = [];
    entriesSnapshot.docs.forEach(doc => {
      const entry = doc.data() || {};
      const photos = Array.isArray(entry.photos) ? entry.photos : [];
      photos.forEach(photo => {
        if (photo && typeof photo === "object" && photo.mediaId) {
          const media = mediaById.get(photo.mediaId) || {};
          const src = safeHttpsUrl(photo.src || photo.downloadURL || media.downloadURL || media.src);
          if (src) candidates.push({src, alt: photo.alt || entry.title || "Life of an Earthian", title: entry.title || "A memory"});
        } else {
          getImageSources(photo).forEach(image => candidates.push({...image, title: entry.title || "A memory"}));
        }
      });

      const poster = safeHttpsUrl(entry.posterUrl || entry.imageUrl || entry.coverUrl);
      if (poster) candidates.push({src: poster, alt: entry.title || "Life of an Earthian", title: entry.title || "A memory"});
    });

    archiveMediaSnapshot.docs.forEach(doc => {
      const media = doc.data() || {};
      const src = safeHttpsUrl(media.downloadURL || media.src || media.url);
      if (src) candidates.push({src, alt: media.alt || media.title || "Archive photo", title: media.title || "Archive"});
    });

    const unique = [];
    const seen = new Set();
    candidates.forEach(item => {
      if (!seen.has(item.src) && unique.length < 4) {
        seen.add(item.src);
        unique.push(item);
      }
    });

    renderTiles(container, unique, "photos");
  } catch (error) {
    console.warn("Life of an Earthian homepage preview could not load:", error);
  }
}

Promise.allSettled([
  loadShutterbugPreview(),
  loadPoetryPreview(),
  loadEarthianPreview()
]).then(results => {
  results.forEach(result => {
    if (result.status === "rejected") {
      console.warn("A homepage preview could not be initialized:", result.reason);
    }
  });
});
