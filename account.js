import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { initializeAppCheck, ReCaptchaV3Provider } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app-check.js";
import { firebaseConfig } from "./firebase-config.js";

const $ = (id) => document.getElementById(id);
const status = $("status");
const phoneForm = $("phone-form");
const verifyForm = $("verify-form");
const profileForm = $("profile-form");
const accountActions = $("account-actions");
let confirmation = null;
let verifier = null;
let currentUser = null;

function message(text, kind = "") {
  status.textContent = text;
  status.className = "status " + kind;
}
function configured() {
  return firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith("YOUR_") &&
    firebaseConfig.projectId && !firebaseConfig.projectId.startsWith("YOUR_");
}
if (!configured()) {
  message("Firebase is not connected yet. The administrator must add the Firebase Web App configuration in firebase-config.js and complete FIREBASE_SETUP.md.", "error");
  $("send-code").disabled = true;
} else {
  try {
    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    const db = getFirestore(app);
    if (firebaseConfig.appCheckSiteKey && !firebaseConfig.appCheckSiteKey.startsWith("YOUR_")) {
      initializeAppCheck(app, { provider: new ReCaptchaV3Provider(firebaseConfig.appCheckSiteKey), isTokenAutoRefreshEnabled: true });
    }

    function getVerifier() {
      if (!verifier) verifier = new RecaptchaVerifier(auth, "recaptcha-container", { size: "normal" });
      return verifier;
    }
    phoneForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const phone = $("phone").value.trim();
      if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
        message("Enter a valid number in international format, for example +639XXXXXXXXX.", "error");
        return;
      }
      $("send-code").disabled = true;
      try {
        confirmation = await signInWithPhoneNumber(auth, phone, getVerifier());
        phoneForm.hidden = true;
        verifyForm.hidden = false;
        message("Verification code sent. Check your phone.");
      } catch (error) {
        message(error.message || "Could not send the verification code. Check Firebase phone-auth settings.", "error");
        if (verifier) { verifier.clear(); verifier = null; }
        $("send-code").disabled = false;
      }
    });

    verifyForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const result = await confirmation.confirm($("otp").value.trim());
        currentUser = result.user;
        await loadProfile();
      } catch (error) {
        message(error.message || "The code could not be verified. Please try again.", "error");
      }
    });

    async function loadProfile() {
      const snap = await getDoc(doc(db, "users", currentUser.uid));
      if (snap.exists()) {
        const p = snap.data();
        $("fullName").value = p.fullName || "";
        $("barangay").value = p.barangay || "";
        $("municipality").value = p.municipality || "Cabarroguis";
        $("smsConsent").checked = p.smsOptIn === true;
      }
      verifyForm.hidden = true;
      profileForm.hidden = false;
      accountActions.hidden = false;
      message("Your mobile number is verified. Complete or update your details below.", "ok");
    }

    profileForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!currentUser) return message("Verify your mobile number first.", "error");
      const fullName = $("fullName").value.trim();
      const barangay = $("barangay").value.trim();
      const municipality = $("municipality").value.trim();
      const smsOptIn = $("smsConsent").checked;
      if (!fullName || !barangay || !municipality) return message("Please complete your name, barangay, and municipality.", "error");
      if (!$("termsConsent").checked || !$("privacyConsent").checked) return message("Please confirm the Terms and Privacy Policy.", "error");
      if (!$("guardianConsent").checked) return message("Please confirm that you are 18 or older, or that your parent or legal guardian has given permission.", "error");
      try {
        const ref = doc(db, "users", currentUser.uid);
        const existing = await getDoc(ref);
        await setDoc(ref, {
          fullName, phoneNumber: currentUser.phoneNumber, barangay, municipality,
          smsOptIn,
          termsAccepted: true, privacyAcknowledged: true,
          consentUpdatedAt: serverTimestamp(),
          createdAt: existing.exists() ? (existing.data().createdAt || serverTimestamp()) : serverTimestamp(),
          updatedAt: serverTimestamp()
        }, { merge: true });
        message("Registration saved securely. " + (smsOptIn ? "You opted in to SMS alerts; delivery will begin once the administrator activates the SMS gateway." : "SMS alerts are currently turned off for your account."), "ok");
      } catch (error) {
        message(error.message || "Could not save your registration. Check Firestore rules and try again.", "error");
      }
    });

    $("sign-out").addEventListener("click", async () => {
      await signOut(auth);
      currentUser = null;
      profileForm.hidden = true; accountActions.hidden = true; verifyForm.hidden = true;
      phoneForm.hidden = false; $("send-code").disabled = false;
      message("You have signed out.", "ok");
    });

    onAuthStateChanged(auth, async (user) => {
      if (user && !currentUser) { currentUser = user; await loadProfile(); }
    });
  } catch (error) {
    message("Firebase could not initialize: " + error.message, "error");
  }
}