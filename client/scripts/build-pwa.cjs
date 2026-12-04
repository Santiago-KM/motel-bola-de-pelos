const fs = require("node:fs/promises");
const { generateSW } = require("workbox-build");
(async () => {
  const path = require("node:path");
  const out = path.resolve(__dirname, "../dist");
  const base = (process.env.EXPO_PUBLIC_BASE_PATH || "").replace(/\/$/, "");
  const manifest = JSON.parse(
    await fs.readFile(path.join(out, "manifest.webmanifest"), "utf8"),
  );
  manifest.start_url = base + "/";
  manifest.scope = base + "/";
  manifest.icons = manifest.icons.map((icon) => ({
    ...icon,
    src: base + icon.src,
  }));
  await fs.writeFile(
    path.join(out, "manifest.webmanifest"),
    JSON.stringify(manifest),
  );
  const file = path.join(out, "index.html");
  let html = await fs.readFile(file, "utf8");
  html = html
    .replace('<html lang="en">', '<html lang="es-MX">')
    .replace(
      "</head>",
      `<link rel="manifest" href="${base}/manifest.webmanifest"><meta name="theme-color" content="#39224F"><link rel="apple-touch-icon" href="${base}/icons/icon-192.png"></head>`,
    );
  await fs.writeFile(file, html);
  await fs.writeFile(path.join(out, "404.html"), html);
  await fs.writeFile(path.join(out, ".nojekyll"), "");
  const result = await generateSW({
    globDirectory: out,
    globPatterns: ["**/*.{html,js,css,png,json,webmanifest}"],
    swDest: path.join(out, "sw.js"),
    maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
    clientsClaim: true,
    skipWaiting: false,
    navigateFallback: base + "/index.html",
    modifyURLPrefix: { "": base + "/" },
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
        urlPattern: /\/(?:api|motel-api)\/(habitaciones|promociones)(\/|\?|$)/,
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
