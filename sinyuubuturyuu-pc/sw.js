const APP_VERSION = "20260321g";

self.addEventListener("install", function () {
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil((async function () {
    await self.clients.claim();
    const windowClients = await self.clients.matchAll({
      type: "window",
      includeUncontrolled: true
    });

    await Promise.all(windowClients.map(async function (client) {
      try {
        const url = new URL(client.url);
        if (!url.href.startsWith(self.registration.scope)) {
          return;
        }

        url.searchParams.set("v", APP_VERSION);
        await client.navigate(url.toString());
      } catch (error) {
        console.warn("Failed to refresh window client:", error);
      }
    }));
  })());
});
