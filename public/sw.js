// Akube9ja PWA Service Worker
const CACHE_NAME = "akube9ja-v2";
const ASSETS_TO_CACHE = [
  "/",
  "/manifest.json",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/brand/logo-for-white-bg-cropped.png",
  "/brand/logo-for-black-bg-cropped.png",
  "/brand/logo-for-orange-bg-cropped.png",
  "/brand/favicon-dark.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE).catch(() => { });
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request).catch(() => {
      return caches.match(event.request);
    })
  );
});

// Push notification received
self.addEventListener("push", (event) => {
  let data = {
    title: "Akube9ja Alert",
    body: "You have a new update on your pre-loved offer.",
    url: "/dashboard",
    icon: "/icons/icon-192.png",
    badge: "/brand/favicon-dark.png",
    tag: "akube9ja-offer-update",
    requireInteraction: false,
  };

  try {
    if (event.data) {
      const parsed = event.data.json();
      data = { ...data, ...parsed };
    }
  } catch (err) {
    if (event.data) {
      data.body = event.data.text();
    }
  }

  // Only mark as persistent for critical transaction states
  if (data.title && (
    data.title.includes("Counter-offer") ||
    data.title.includes("Offer Accepted") ||
    data.title.includes("Escrow Funded") ||
    data.title.includes("Transaction Completed") ||
    data.title.includes("Offer Cancelled")
  )) {
    data.requireInteraction = true;
  }

  // Notify active window clients so they can play sound or refresh UI
  try {
    const windowClients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windowClients) {
      client.postMessage({
        type: "PUSH_NOTIFICATION_RECEIVED",
        payload: data,
      });
    }
  } catch (err) {
    // Non-fatal if messaging clients fails
  }

  const options = {
    body: data.body || "",
    icon: data.icon || "/icons/icon-192.png",
    badge: data.badge || "/brand/favicon-dark.png",
    tag: data.tag || "akube9ja-offer-update",
    vibrate: [200, 100, 200],
    renotify: true,
    requireInteraction: data.requireInteraction || false,
    data: {
      url: data.url || "/dashboard",
      dateOfArrival: Date.now(),
    },
    actions: [
      { action: "explore", title: "Open Akube9ja" }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options).catch((err) => {
      console.error("Failed to show push notification:", err);
    }).then(() =>
      self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
        clientList.forEach((client) => {
          client.postMessage({ type: "PUSH_NOTIFICATION_RECEIVED", data });
        });
      })
    )
  );
});

// Notification click handling
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl = (event.notification.data && event.notification.data.url) || "/dashboard";

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        if (client.url.includes(targetUrl) && "focus" in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
