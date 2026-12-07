import { supabase } from "./supabase.js";

const PUSH_URL = "https://gjtgvczvclfwvlvcquxh.supabase.co/functions/v1/lames-push";
const INSTALL_URL = "/install.html";
const APP_ICON = "/lames-pwa.svg";
const SEEN_PREFIX = "lames-push-welcome-v1:";

function base64UrlToBytes(value) {
  const padding = "=".repeat((4 - value.length % 4) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from(raw, char => char.charCodeAt(0));
}

async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session || null;
}

async function registerWorker() {
  if (!("serviceWorker" in navigator)) throw new Error("المتصفح لا يدعم تشغيل التطبيق كتطبيق ويب.");
  const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  await navigator.serviceWorker.ready;
  return registration;
}

async function subscribePush() {
  if (!("Notification" in window) || !("PushManager" in window)) {
    throw new Error("هذا المتصفح لا يدعم الإشعارات. افتح Lames من Chrome أو ثبّته على الشاشة الرئيسية.");
  }

  // Request permission immediately while the button's user activation is active.
  const permissionPromise = Notification.requestPermission();
  const session = await getSession();
  if (!session?.access_token) throw new Error("سجّل الدخول أولًا لتفعيل الإشعارات.");

  const registration = await registerWorker();
  const permission = await permissionPromise;
  if (permission !== "granted") {
    throw new Error("لم يتم السماح بالإشعارات. يمكنك تفعيلها لاحقًا من إعدادات المتصفح.");
  }

  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    const keyResponse = await fetch(PUSH_URL, { method: "GET", cache: "no-store" });
    if (!keyResponse.ok) throw new Error("تعذر تجهيز خدمة الإشعارات. حاول مرة أخرى.");
    const keyData = await keyResponse.json();
    if (!keyData.publicKey) throw new Error("مفتاح الإشعارات غير متاح حاليًا.");
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64UrlToBytes(keyData.publicKey)
    });
  }

  const response = await fetch(PUSH_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + session.access_token,
      "apikey": "sb_publishable_4DVTUZ-xTlqU2GpFvpb7lw_g-Kxomd4"
    },
    body: JSON.stringify({ action: "register", subscription: subscription.toJSON() })
  });
  if (!response.ok) throw new Error("لم نتمكن من تسجيل هذا الجهاز لاستقبال الإشعارات.");
  return true;
}

function injectStyles() {
  if (document.getElementById("lamesWelcomeStyles")) return;
  const style = document.createElement("style");
  style.id = "lamesWelcomeStyles";
  style.textContent = `
    .lames-welcome-backdrop{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;padding:22px;background:rgba(5,4,15,.78);backdrop-filter:blur(13px)}
    .lames-welcome-card{width:min(440px,100%);padding:27px 23px 22px;border-radius:27px;text-align:center;color:#fff;background:radial-gradient(ellipse at 50% 0,rgba(154,119,255,.22),transparent 55%),linear-gradient(145deg,#211a37,#111522);border:1px solid rgba(226,207,255,.2);box-shadow:0 24px 90px #0009}
    .lames-welcome-logo{width:76px;height:76px;object-fit:contain;margin:0 auto 15px;padding:12px;border-radius:23px;background:linear-gradient(145deg,#b79bff,#6946d6);box-shadow:0 10px 30px #7651d866}
    .lames-welcome-card h2{font:900 22px Cairo,sans-serif;margin:0 0 8px;color:#fff0c7}
    .lames-welcome-card p{font:500 13px/2 Cairo,sans-serif;color:#d1cbe1;margin:0 0 19px}
    .lames-welcome-actions{display:grid;gap:9px}
    .lames-welcome-actions button{min-height:47px;border:0;border-radius:13px;font:900 13px Cairo,sans-serif;cursor:pointer}
    .lames-welcome-allow{color:#211831;background:linear-gradient(110deg,#f3d99e,#bd91ff)}
    .lames-welcome-later{color:#d9d2e9;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1)!important}
    .lames-welcome-status{min-height:20px;margin-top:11px;color:#c6b4ff;font:700 11px Cairo,sans-serif}
  `;
  document.head.appendChild(style);
}

function showWelcome(userId) {
  if (Notification.permission !== "default") return;
  const seenKey = SEEN_PREFIX + userId;
  if (localStorage.getItem(seenKey)) return;
  injectStyles();

  const backdrop = document.createElement("div");
  backdrop.className = "lames-welcome-backdrop";
  backdrop.innerHTML = `
    <section class="lames-welcome-card" role="dialog" aria-modal="true" aria-labelledby="lamesWelcomeTitle">
      <img class="lames-welcome-logo" src="${APP_ICON}" alt="Lames">
      <h2 id="lamesWelcomeTitle">هل تسمح بوصول الإشعارات إلى جهازك؟</h2>
      <p>اسمح لتطبيق Lames بإرسال إشعارات الرسائل الجديدة ودعوات الألعاب والغرف والتنبيهات المهمة، حتى عندما لا يكون التطبيق مفتوحًا.</p>
      <div class="lames-welcome-actions">
        <button class="lames-welcome-allow" type="button">السماح بوصول الإشعارات</button>
        <button class="lames-welcome-later" type="button">ليس الآن</button>
      </div>
      <div class="lames-welcome-status" aria-live="polite"></div>
    </section>`;
  document.body.appendChild(backdrop);

  const status = backdrop.querySelector(".lames-welcome-status");
  const allow = backdrop.querySelector(".lames-welcome-allow");
  const later = backdrop.querySelector(".lames-welcome-later");

  later.addEventListener("click", () => {
    localStorage.setItem(seenKey, "later");
    backdrop.remove();
  });

  allow.addEventListener("click", async () => {
    allow.disabled = true;
    later.disabled = true;
    status.textContent = "جارٍ تفعيل الإشعارات...";
    try {
      await subscribePush();
      localStorage.setItem(seenKey, "enabled");
      status.textContent = "تم تفعيل الإشعارات بنجاح.";
      setTimeout(() => backdrop.remove(), 900);
    } catch (error) {
      console.error("Lames push opt-in:", error);
      status.textContent = error?.message || "تعذر تفعيل الإشعارات.";
      allow.disabled = false;
      later.disabled = false;
    }
  });
}

async function initialize() {
  try {
    const session = await getSession();
    if (!session?.user) return;

    // Refresh an already-granted subscription without showing the welcome prompt again.
    if ("Notification" in window && Notification.permission === "granted" && "serviceWorker" in navigator) {
      try {
        const registration = await registerWorker();
        const subscription = await registration.pushManager.getSubscription();
        if (subscription) {
          const response = await fetch(PUSH_URL, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": "Bearer " + session.access_token,
              "apikey": "sb_publishable_4DVTUZ-xTlqU2GpFvpb7lw_g-Kxomd4"
            },
            body: JSON.stringify({ action: "register", subscription: subscription.toJSON() })
          });
          if (!response.ok) console.warn("Lames push subscription refresh failed:", response.status);
        }
      } catch (error) {
        console.warn("Lames push background registration:", error);
      }
      return;
    }

    if (!("Notification" in window) || !("PushManager" in window)) return;
    setTimeout(() => showWelcome(session.user.id), 1200);
  } catch (error) {
    console.warn("Lames onboarding initialization:", error);
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initialize, { once: true });
} else {
  initialize();
}
