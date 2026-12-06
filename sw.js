/* Lames Web Push Service Worker — premium Android/Chrome notifications */
self.addEventListener("push", event => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : "" };
  }

  const title = String(payload.title || "إشعار جديد من Lames").slice(0, 120);
  const body = String(payload.body || "لديك تحديث جديد في حسابك").slice(0, 240);
  const rawTarget = payload.url || "/notifications.html";
  let target = "/notifications.html";
  try {
    const parsed = new URL(rawTarget, self.registration.scope);
    if (parsed.origin === self.location.origin) {
      target = parsed.pathname + parsed.search + parsed.hash;
    }
  } catch {}

  const options = {
    body,
    icon: "/lames-pwa.svg",
    badge: "/lames-pwa.svg",
    dir: "rtl",
    lang: "ar",
    tag: String(payload.tag || payload.notificationId || "lames-notification"),
    timestamp: payload.timestamp ? Number(payload.timestamp) : Date.now(),
    data: { url: target, notificationId: payload.notificationId || null },
    vibrate: [120, 60, 120],
    renotify: true,
    requireInteraction: false,
    silent: false,
    actions: [
      { action: "open", title: "فتح Lames" },
      { action: "dismiss", title: "إغلاق" }
    ]
  };

  if (typeof payload.image === "string") {
    try {
      const imageUrl = new URL(payload.image, self.registration.scope);
      if (imageUrl.protocol === "https:" && !imageUrl.username && !imageUrl.password) {
        options.image = imageUrl.href;
      }
    } catch {}
  }

  // Use the sender avatar or game artwork as the small notification icon.
  // Keep the Lames app mark as the notification badge/fallback.
  if (typeof payload.icon === "string") {
    try {
      const iconUrl = new URL(payload.icon, self.registration.scope);
      if (iconUrl.protocol === "https:" && !iconUrl.username && !iconUrl.password) {
        options.icon = iconUrl.href;
      }
    } catch {}
  }

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  if (event.action === "dismiss") return;

  const data = event.notification.data || {};
  const rawTarget = data.url || "/notifications.html";

  let target;
  try {
    target = new URL(rawTarget, self.registration.scope);
    if (target.origin !== self.location.origin) {
      target = new URL("/notifications.html", self.registration.scope);
    }
  } catch {
    target = new URL("/notifications.html", self.registration.scope);
  }

  if (data.notificationId) {
    target.searchParams.set("notification_id", String(data.notificationId));
  }

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if (client.url.startsWith(self.location.origin) && "focus" in client) {
        if ("navigate" in client) await client.navigate(target.href);
        return client.focus();
      }
    }
    return self.clients.openWindow(target.href);
  })());
});
