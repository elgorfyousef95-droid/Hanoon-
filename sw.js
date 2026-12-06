/* Lames Web Push Service Worker */
self.addEventListener("push", event => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : "" };
  }

  const title = String(payload.title || "إشعار جديد من Lames").slice(0, 120);
  const options = {
    body: String(payload.body || "لديك تحديث جديد في حسابك").slice(0, 240),
    tag: String(payload.tag || payload.notificationId || "lames-notification"),
    data: { url: payload.url || "notifications.html" },
    renotify: true,
    requireInteraction: false,
    silent: false
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const rawTarget = event.notification.data && event.notification.data.url
    ? event.notification.data.url
    : "notifications.html";

  let target;
  try {
    target = new URL(rawTarget, self.registration.scope);
    if (target.origin !== self.location.origin) target = new URL("notifications.html", self.registration.scope);
  } catch {
    target = new URL("notifications.html", self.registration.scope);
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
