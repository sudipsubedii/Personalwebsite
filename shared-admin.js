// Shared Firebase admin authentication for the personal website.
// Use the same Firebase project and ADMIN_UID on every protected page.
import {
  browserLocalPersistence,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";

/**
 * Creates a UID-restricted, persistent admin session.
 * The Firebase UID, not the email address or a client-side flag, is the
 * administrator identity. Firestore Security Rules must repeat this check.
 */
export function createUidAdminAuth(auth, adminUid, onState = () => {}) {
  const allowedUid = String(adminUid || "").trim();
  if (!allowedUid) throw new Error("Configure the Firebase administrator UID.");

  const ready = setPersistence(auth, browserLocalPersistence);
  let revision = 0;

  const unsubscribe = onAuthStateChanged(auth, (observedUser) => {
    const thisRevision = ++revision;

    void (async () => {
      await ready;

      if (observedUser) {
        try {
          await observedUser.reload();
          await observedUser.getIdToken(true);
        } catch (error) {
          console.error("Could not refresh Firebase session:", error);
        }
      }

      if (thisRevision !== revision) return;

      let activeUser = auth.currentUser || null;
      if (activeUser && activeUser.uid !== allowedUid) {
        await signOut(auth);
        if (thisRevision !== revision) return;
        activeUser = null;
      }

      const isAdmin = Boolean(activeUser && activeUser.uid === allowedUid);
      onState({ user: isAdmin ? activeUser : null, isAdmin, auth });
    })().catch((error) => {
      console.error("Admin session verification failed:", error);
      if (thisRevision === revision) {
        onState({ user: null, isAdmin: false, error, auth });
      }
    });
  });

  return Object.freeze({
    auth,
    ready,

    isAdmin(user = auth.currentUser) {
      return Boolean(user && user.uid === allowedUid);
    },

    async signIn(email, password) {
      await ready;
      const cleanEmail = String(email || "").trim();
      if (!cleanEmail || !password) {
        throw new Error("Enter your administrator email and password.");
      }

      const credential = await signInWithEmailAndPassword(auth, cleanEmail, password);
      await credential.user.reload();
      await credential.user.getIdToken(true);

      if (credential.user.uid !== allowedUid) {
        await signOut(auth);
        throw new Error("This account is not the configured website administrator.");
      }

      return credential.user;
    },

    async logout() {
      await ready;
      await signOut(auth);
    },

    dispose() {
      unsubscribe();
    }
  });
}
/**
 * Registers the same private admin shortcut on every content page.
 * Ctrl+M (or Cmd+M on macOS) opens the login or the page's admin dashboard.
 */
export function bindUidAdminShortcut({ auth, adminUid, onOpenLogin, onOpenDashboard }) {
  const allowedUid = String(adminUid || "").trim();
  if (!auth || !allowedUid) throw new Error("Admin shortcut requires Firebase Auth and an administrator UID.");

  const handler = (event) => {
    const key = String(event.key || "").toLowerCase();
    const modifierPressed = event.ctrlKey || event.metaKey;
    if (!modifierPressed || event.altKey || event.shiftKey || key !== "m" || event.repeat) return;

    event.preventDefault();
    event.stopPropagation();

    const user = auth.currentUser || null;
    if (user && user.uid === allowedUid) {
      if (typeof onOpenDashboard === "function") onOpenDashboard(user);
    } else if (typeof onOpenLogin === "function") {
      onOpenLogin();
    }
  };

  window.addEventListener("keydown", handler);
  return () => window.removeEventListener("keydown", handler);
}
