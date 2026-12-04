const fs = require("node:fs/promises");
const { generateSW } = require("workbox-build");
(async () => {
  const path = require("node:path");
  const out = path.resolve(__dirname, "../dist");
  const file = path.join(out, "index.html");
  let html = await fs.readFile(file, "utf8");
  html = html
    .replace('<html lang="en">', '<html lang="es-MX">')
    .replace(
      "</head>",
      '<link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#39224F"><link rel="apple-touch-icon" href="/icons/icon-192.png"></head>',
    );
  await fs.writeFile(file, html);
  const result = await generateSW({
    globDirectory: out,
    globPatterns: ["**/*.{html,js,css,png,json,webmanifest}"],
    swDest: path.join(out, "sw.js"),
    maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
    clientsClaim: true,
    skipWaiting: false,
    navigateFallback: "/index.html",
    navigateFallbackDenylist: [/^\/api\//],
    runtimeCaching: [
      {
        urlPattern: ({ request }) => request.destination === "image",
        handler: "StaleWhileRevalidate",
        options: {
          cacheName: "motel-images",
          expiration: { maxEntries: 60, maxAgeSeconds: 604800 },
        },
      },
      {
        urlPattern: /\/api\/(habitaciones|promociones)(\/|\?|$)/,
        handler: "NetworkFirst",
        options: {
          cacheName: "motel-public",
          networkTimeoutSeconds: 4,
          expiration: { maxEntries: 30, maxAgeSeconds: 86400 },
        },
      },
    ],
  });
  console.log(
    `PWA: ${result.count} archivos precacheados (${result.size} bytes).`,
  );
  if (result.warnings.length) console.warn(result.warnings);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
