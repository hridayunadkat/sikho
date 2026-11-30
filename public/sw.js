const CACHE = "sikho-shell-v6";
const DOWNLOADS_CACHE = "sikho-downloads-v2";
const AUDIO_CACHE = "sikho-audio-v2";
const PERSISTENT_CACHES = new Set([CACHE, DOWNLOADS_CACHE, AUDIO_CACHE]);
const OFFLINE_URL = "/offline";
const SHELL = ["/", "/today", "/learn", "/vocabulary", "/profile", OFFLINE_URL];

async function precacheShell() {
  const cache = await caches.open(CACHE);
  const assets = new Set(["/icon-192.png", "/icon-512.png", "/apple-touch-icon.png"]);
  for (const url of SHELL) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Could not precache ${url}`);
    await cache.put(url, response.clone());
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("text/html")) {
      const html = await response.text();
      for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
        const asset = match[1];
        if (asset.startsWith("/_next/") || asset.startsWith("/icon")) assets.add(asset);
      }
    }
  }
  await cache.addAll([...assets]);
}

self.addEventListener("install", (event) => {
  event.waitUntil(precacheShell());
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !PERSISTENT_CACHES.has(key))
            .map((key) => caches.delete(key)),
        ),
      ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/api/audio") {
    event.respondWith(
      caches.open(AUDIO_CACHE).then(async (cache) => {
        const cached = await cache.match(event.request);
        if (cached) return cached;
        const response = await fetch(event.request);
        if (response.ok) await cache.put(event.request, response.clone());
        return response;
      }),
    );
    return;
  }
  if (url.pathname.startsWith("/api/")) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(event.request);
        if (cached) return cached;
        if (event.request.mode === "navigate") {
          return (await caches.match(OFFLINE_URL)) || Response.error();
        }
        return Response.error();
      }),
  );
});

self.addEventListener("push", (event) => {
  const data = event.data?.json() ?? {};
  event.waitUntil(
    self.registration.showNotification(data.title || "SIKHO Gujarati", {
      body: data.body || "Your next Gujarati lesson is waiting.",
      icon: "/icon-192.png",
      badge: "/badge-96.png",
      data: { url: data.url || "/today" },
      tag: data.tag || "daily-reminder",
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      const target = new URL(event.notification.data?.url || "/today", self.location.origin).href;
      const existing = clients.find((client) => client.url === target);
      return existing ? existing.focus() : self.clients.openWindow(target);
    }),
  );
});
