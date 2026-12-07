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

const MAS_CACHE_NAME = "mas-shell-v5";
const MAS_PRECACHE = [
  "/", "/index.html", "/home.html", "/cases.html",
  "/case-dossier.html", "/case-board.html", "/case-lab.html",
  "/case-interrogation.html", "/case-camera.html", "/case-rooms.html",
  "/games.html", "/offline-center.html", "/offline-library.js", "/games/domino.html", "/games/domino.js", "/games/ludo.html", "/games/chess.html", "/games/chess-online.js", "/games/tic-tac-toe.html", "/games/2048.html", "/games/memory-match.html", "/games/millionaire.html", "/games/millionaire-rules.html", "/games/millionaire-offline.html", "/games/millionaire-room.html", "/games/millionaire-play.html", "/games/millionaire-result.html",
  "/supabase.js", "/style.css", "/manifest.webmanifest", "/pwa-install.js", "/lames-onboarding.js", "/lames-first-run.js",
  "/lames-pwa.svg", "/assets/case-files-museum-bg.webp"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(MAS_CACHE_NAME);
    await Promise.allSettled(MAS_PRECACHE.map(path => cache.add(path)));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("mas-shell-") && key !== MAS_CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || request.mode === "navigate" && request.url.startsWith("chrome-extension:")) return;
  const url = new URL(request.url);

  // Cache downloaded third-party artwork and module bundles for offline use.
  if (url.origin !== self.location.origin) {
    if (["image", "font", "script", "style"].includes(request.destination)) {
      event.respondWith((async () => {
        const cache = await caches.open(MAS_CACHE_NAME);
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response && (response.ok || response.type === "opaque")) {
            await cache.put(request, response.clone());
          }
          return response;
        } catch {
          return cached || Response.error();
        }
      })());
    }
    return;
  }
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(MAS_CACHE_NAME);
          cache.put(request, response.clone());
        }
        return response;
      } catch {
        return (await caches.match(request, { ignoreSearch: true }))
          || (await caches.match(url.pathname))
          || (await caches.match("/cases.html"))
          || new Response("أنت غير متصل. افتح صفحة التحقيق التي زرتها سابقًا بعد الاتصال مرة واحدة.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
    })());
    return;
  }

  if (["script", "style", "image", "font"].includes(request.destination)) {
    event.respondWith((async () => {
      const cache = await caches.open(MAS_CACHE_NAME);
      const cached = await cache.match(request);
      const network = fetch(request).then(response => {
        if (response && response.ok) cache.put(request, response.clone());
        return response;
      }).catch(() => cached);
      return cached || network;
    })());
  }
});
