// =============================================================================
// PREDICT0 TWIN v3 — Service Worker (PWA + Push Notifications)
// =============================================================================
// Handles: offline caching, push notification display, background sync.
// =============================================================================

const CACHE_NAME = "predict0-v3";
const OFFLINE_URL = "/offline.html";

// --- Install: cache critical assets ---
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(["/", "/offline.html"]);
    })
  );
  self.skipWaiting();
});

// --- Activate: clean old caches ---
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// --- Fetch: network-first with cache fallback ---
self.addEventListener("fetch", (event) => {
  // Skip API routes — always go to network
  if (event.request.url.includes("/api/")) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Cache successful responses
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, clone);
        });
        return response;
      })
      .catch(() => {
        // Serve from cache on network failure
        return caches.match(event.request).then(
          (cached) => cached || caches.match(OFFLINE_URL)
        );
      })
  );
});

// --- Push Notification Handler ---
self.addEventListener("push", (event) => {
  if (!event.data) return;

  const data = event.data.json();

  const options = {
    body: data.body || "New activity from PREDICT0",
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    vibrate: [100, 50, 100],
    tag: data.tag || "predict0-alert",
    renotify: true,
    data: {
      url: data.url || "/",
      type: data.type || "general",
    },
    actions: [],
  };

  // Add context-specific actions
  if (data.type === "trade") {
    options.actions = [
      { action: "view", title: "View Trade" },
      { action: "panic", title: "🛑 Panic Stop" },
    ];
  } else if (data.type === "alert") {
    options.actions = [
      { action: "view", title: "View Dashboard" },
      { action: "dismiss", title: "Dismiss" },
    ];
  }

  event.waitUntil(
    self.registration.showNotification(
      data.title || "PREDICT0 TWIN v3",
      options
    )
  );
});

// --- Notification Click Handler ---
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  if (event.action === "panic") {
    // Hit the panic API directly from the service worker
    event.waitUntil(
      fetch("/api/panic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "activate" }),
      }).then(() => {
        return self.clients.openWindow("/");
      })
    );
    return;
  }

  const url = event.notification.data?.url || "/";
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        // Focus existing window or open new one
        for (const client of clients) {
          if (client.url.includes(self.location.origin) && "focus" in client) {
            return client.focus();
          }
        }
        return self.clients.openWindow(url);
      })
  );
});
