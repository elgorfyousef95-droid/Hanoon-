/* Lames PWA installation controller.
   Uses the browser's native install prompt; the browser always asks the user to confirm. */
let deferredInstallPrompt = null;
let installResult = null;

const isStandalone = () =>
  window.matchMedia?.("(display-mode: standalone)").matches ||
  window.navigator.standalone === true;

function setInstallStatus(message) {
  document.querySelectorAll("[data-lames-install-status]").forEach(node => {
    node.textContent = message;
  });
}

function updateInstallButtons() {
  const installed = isStandalone();
  document.querySelectorAll("[data-lames-install]").forEach(button => {
    if (installed || installResult === "accepted") {
      button.textContent = "تم تثبيت التطبيق";
      button.setAttribute("aria-label", "تم تثبيت تطبيق Lames");
      button.disabled = true;
      button.classList.add("is-installed");
    } else {
      button.disabled = false;
      button.classList.remove("is-installed");
    }
  });
}

function showInstallFallback() {
  const ua = navigator.userAgent || "";
  const ios = /iphone|ipad|ipod/i.test(ua);
  const inSafari = ios && /safari/i.test(ua) && !/crios|fxios|edgios/i.test(ua);

  if (ios && inSafari) {
    setInstallStatus("اضغط زر المشاركة في Safari، ثم اختر «إضافة إلى الشاشة الرئيسية».");
    document.querySelector("[data-lames-install-help]")?.removeAttribute("hidden");
    return;
  }

  if (ios) {
    setInstallStatus("على iPhone: افتح الرابط في Safari، ثم مشاركة ← إضافة إلى الشاشة الرئيسية.");
    document.querySelector("[data-lames-install-help]")?.removeAttribute("hidden");
    return;
  }

  if (!window.isSecureContext) {
    setInstallStatus("التثبيت يحتاج فتح Lames من رابط HTTPS آمن.");
    return;
  }

  setInstallStatus("لو نافذة التثبيت لم تظهر، افتح قائمة Chrome ⋮ واختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».");
  document.querySelector("[data-lames-install-help]")?.removeAttribute("hidden");
}

async function installLames() {
  if (isStandalone() || installResult === "accepted") {
    setInstallStatus("تطبيق Lames مثبت بالفعل على جهازك.");
    updateInstallButtons();
    return;
  }

  if (!deferredInstallPrompt) {
    if (location.pathname !== "/install.html") {
      location.href = "/install.html";
      return;
    }
    showInstallFallback();
    return;
  }

  const promptEvent = deferredInstallPrompt;
  deferredInstallPrompt = null;

  try {
    // prompt() must be called directly from the user's click.
    const promptPromise = promptEvent.prompt();
    updateInstallButtons();
    await promptPromise;
    const choice = await promptEvent.userChoice;
    installResult = choice?.outcome || "dismissed";

    if (installResult === "accepted") {
      setInstallStatus("تم قبول التثبيت. انتظر لحظات حتى تظهر أيقونة Lames على جهازك.");
    } else {
      setInstallStatus("لم يتم التثبيت. يمكنك المحاولة مرة أخرى من زر التثبيت.");
    }
  } catch (error) {
    console.warn("Lames install prompt:", error);
    showInstallFallback();
  }
}

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  document.documentElement.dataset.lamesInstallAvailable = "true";
  setInstallStatus("Lames جاهز للتثبيت على جهازك.");
});

window.addEventListener("appinstalled", () => {
  installResult = "accepted";
  deferredInstallPrompt = null;
  setInstallStatus("تم تثبيت Lames بنجاح. افتحه الآن من أيقونة التطبيق.");
  updateInstallButtons();
});

document.addEventListener("click", event => {
  const button = event.target.closest("[data-lames-install]");
  if (!button || button.disabled) return;
  event.preventDefault();
  installLames();
});

if ("serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker.register("/sw.js", { scope: "/" })
    .then(() => navigator.serviceWorker.ready)
    .catch(error => console.warn("Lames PWA service worker:", error));
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", updateInstallButtons, { once: true });
} else {
  updateInstallButtons();
}

window.matchMedia?.("(display-mode: standalone)").addEventListener?.("change", updateInstallButtons);
