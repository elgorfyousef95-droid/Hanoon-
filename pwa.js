import { supabase } from "./supabase.js";

const INSTALL_KEY = "hanoon_install_prompt_dismissed_v1";
const PUSH_KEY = "hanoon_push_prompt_choice_v1";
let installPrompt = null;

const style = document.createElement("style");
style.textContent = `
#hanoon-pwa-panel{position:fixed;z-index:100500;right:14px;left:14px;bottom:max(14px,env(safe-area-inset-bottom));width:min(520px,calc(100% - 28px));margin:auto;padding:15px 16px;border:1px solid #d8c28b55;border-radius:20px;background:linear-gradient(145deg,#191d32f5,#101322f7);box-shadow:0 18px 55px #0009;color:#fff;font-family:Cairo,system-ui,sans-serif;backdrop-filter:blur(18px);display:none}
#hanoon-pwa-panel.show{display:block;animation:hanoonPwaIn .3s ease both}
#hanoon-pwa-panel strong{display:block;font-size:14px;margin-bottom:4px}
#hanoon-pwa-panel p{font-size:11px;line-height:1.8;color:#b9bdd1;margin:0 0 12px}
#hanoon-pwa-actions{display:flex;gap:8px;flex-wrap:wrap}
#hanoon-pwa-actions button{border:1px solid #ffffff20;border-radius:12px;padding:9px 14px;font:800 11px Cairo,system-ui,sans-serif}
#hanoon-pwa-primary{background:linear-gradient(120deg,#e9cf91,#b98c4e);color:#171321;border:0!important}
#hanoon-pwa-later{background:#ffffff0b;color:#fff}
@keyframes hanoonPwaIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
`;
document.head.append(style);

function getPanel() {
  let panel = document.getElementById("hanoon-pwa-panel");
  if (panel) return panel;
  panel = document.createElement("section");
  panel.id = "hanoon-pwa-panel";
  panel.dir = "rtl";
  panel.setAttribute("aria-live", "polite");
  panel.innerHTML = '<strong id="hanoon-pwa-title">خلّي HANOON أقرب ليك</strong><p id="hanoon-pwa-copy">ثبّت التطبيق أو فعّل الإشعارات عشان توصلك الرسائل والتحديثات.</p><div id="hanoon-pwa-actions"><button id="hanoon-pwa-primary" type="button">تثبيت التطبيق</button><button id="hanoon-pwa-later" type="button">لاحقًا</button></div>';
  document.body.append(panel);
  return panel;
}

function showPanel({ title, copy, primary, onPrimary, onLater }) {
  const panel = getPanel();
  panel.querySelector("#hanoon-pwa-title").textContent = title;
  panel.querySelector("#hanoon-pwa-copy").textContent = copy;
  const actions = panel.querySelector("#hanoon-pwa-actions");
  actions.replaceChildren();
  const main = document.createElement("button");
  main.id = "hanoon-pwa-primary";
  main.type = "button";
  main.textContent = primary;
  main.addEventListener("click", async () => {
    main.disabled = true;
    try { await onPrimary(); }
    finally { main.disabled = false; panel.classList.remove("show"); }
  });
  const later = document.createElement("button");
  later.id = "hanoon-pwa-later";
  later.type = "button";
  later.textContent = "لاحقًا";
  later.addEventListener("click", () => { onLater?.(); panel.classList.remove("show"); });
  actions.append(main, later);
  panel.classList.add("show");
}

function base64ToBytes(value) {
  const padding = "=".repeat((4 - value.length % 4) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from(raw, char => char.charCodeAt(0));
}

async function registerPush() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    throw new Error("المتصفح لا يدعم الإشعارات الخارجية.");
  }
  const { data: sessionData } = await supabase.auth.getSession();
  const session = sessionData?.session;
  if (!session?.access_token) throw new Error("سجّل الدخول أولًا لتفعيل إشعارات حسابك.");

  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error("لم يتم السماح بالإشعارات.");

  const registration = await navigator.serviceWorker.ready;
  const { data: config, error: configError } = await supabase.functions.invoke("lames-push", { method: "GET" });
  if (configError) throw configError;
  if (!config?.publicKey) throw new Error("مفتاح الإشعارات غير متاح حاليًا.");

  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64ToBytes(config.publicKey)
    });
  }

  const { error } = await supabase.functions.invoke("lames-push", {
    body: { action: "register", subscription: subscription.toJSON() }
  });
  if (error) throw error;
  localStorage.setItem(PUSH_KEY, "enabled");
}

async function init() {
  if ("serviceWorker" in navigator) {
    try { await navigator.serviceWorker.register("./sw.js", { scope: "./" }); }
    catch (error) { console.warn("HANOON service worker:", error); }
  }

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
    if (localStorage.getItem(INSTALL_KEY) !== "yes") {
      showPanel({
        title: "ثبّت HANOON على جهازك",
        copy: "افتح المنصة من أيقونتها مباشرة، مع تجربة أقرب للتطبيق.",
        primary: "تثبيت التطبيق",
        onPrimary: async () => {
          installPrompt.prompt();
          await installPrompt.userChoice;
          installPrompt = null;
          localStorage.setItem(INSTALL_KEY, "yes");
        },
        onLater: () => localStorage.setItem(INSTALL_KEY, "yes")
      });
    }
  });

  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    localStorage.setItem(INSTALL_KEY, "yes");
  });

  const { data } = await supabase.auth.getSession();
  if (!data?.session || localStorage.getItem(PUSH_KEY)) return;
  if (!("Notification" in window) || Notification.permission === "denied") return;

  window.setTimeout(() => {
    if (localStorage.getItem(PUSH_KEY)) return;
    showPanel({
      title: "هل تريد تفعيل الإشعارات؟",
      copy: "هتوصلك الرسائل والتنبيهات المهمة حتى لو HANOON مش مفتوح.",
      primary: "تفعيل الإشعارات",
      onPrimary: async () => {
        try {
          await registerPush();
          localStorage.setItem(PUSH_KEY, "enabled");
        } catch (error) {
          console.warn("HANOON push setup:", error);
          const copy = document.getElementById("hanoon-pwa-copy");
          if (copy) copy.textContent = error.message || "تعذر تفعيل الإشعارات حاليًا.";
          localStorage.setItem(PUSH_KEY, "later");
        }
      },
      onLater: () => localStorage.setItem(PUSH_KEY, "later")
    });
  }, 1800);
}

init();