/// <reference lib="webworker" />
export {};

declare const self: ServiceWorkerGlobalScope;

// Declared so we don't need any ts-ignore:
// Workbox injects this array at build time.
declare const __WB_MANIFEST: Array<string | { url: string; revision?: string }>;

import { precacheAndRoute, cleanupOutdatedCaches } from "workbox-precaching";
import { registerRoute, NavigationRoute } from "workbox-routing";
import {
  NetworkFirst,
  StaleWhileRevalidate,
  CacheFirst,
} from "workbox-strategies";

cleanupOutdatedCaches();

// Precache all build-time assets and HTML shell (injected by next-pwa/workbox)
precacheAndRoute(__WB_MANIFEST);

// Pages: network-first (falls back to cache when offline)
const pages = new NetworkFirst({
  cacheName: "pages",
  networkTimeoutSeconds: 3,
});
registerRoute(new NavigationRoute(pages, { denylist: [/^\/api\//] }));

// JS/CSS/workers: stale-while-revalidate
registerRoute(
  ({ request }) =>
    request.destination === "script" ||
    request.destination === "style" ||
    request.destination === "worker",
  new StaleWhileRevalidate({ cacheName: "assets" })
);

// Images: cache-first
registerRoute(
  ({ request }) => request.destination === "image",
  new CacheFirst({ cacheName: "images" })
);
