/// <reference lib="webworker" />
export {};

declare const self: ServiceWorkerGlobalScope;

// Déclare __WB_MANIFEST pour éviter les erreurs TS
declare const __WB_MANIFEST: Array<string | { url: string; revision?: string }>;

import { precacheAndRoute, cleanupOutdatedCaches } from "workbox-precaching";
import { registerRoute, NavigationRoute } from "workbox-routing";
import {
  NetworkFirst,
  StaleWhileRevalidate,
  CacheFirst,
} from "workbox-strategies";

// Nettoie les anciens caches inutilisés
cleanupOutdatedCaches();

// Pré-cache injecté par next-pwa → **essentiel pour le offline**
precacheAndRoute(__WB_MANIFEST);

// -------------------------
// ROUTES DE CACHE
// -------------------------

// 1. Pages HTML → Network First
const pagesStrategy = new NetworkFirst({
  cacheName: "pages",
  networkTimeoutSeconds: 3,
});
const pagesRoute = new NavigationRoute(pagesStrategy, {
  denylist: [/^\/api\//], // on ne met pas en cache les API
});
registerRoute(pagesRoute);

// 2. Scripts, styles et workers → Stale While Revalidate
registerRoute(
  ({ request }) =>
    request.destination === "script" ||
    request.destination === "style" ||
    request.destination === "worker",
  new StaleWhileRevalidate({
    cacheName: "assets",
  })
);

// 3. Images → Cache First
registerRoute(
  ({ request }) => request.destination === "image",
  new CacheFirst({
    cacheName: "images",
  })
);

// 4. Fonts Google → Cache First
registerRoute(
  ({ url }) => url.origin === "https://fonts.gstatic.com",
  new CacheFirst({
    cacheName: "google-fonts",
  })
);
