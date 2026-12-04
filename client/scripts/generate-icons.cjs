const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");
(async () => {
  const root = path.resolve(__dirname, "..");
  await fs.mkdir(path.join(root, "public/icons"), { recursive: true });
  for (const [name, size] of [
    ["icon-192.png", 192],
    ["icon-512.png", 512],
    ["icon-512-maskable.png", 512],
  ])
    await sharp(path.join(root, "assets/icon.svg"))
      .resize(size, size)
      .png()
      .toFile(path.join(root, "public/icons", name));
  await fs.copyFile(
    path.join(root, "public/icons/icon-512.png"),
    path.join(root, "assets/icon.png"),
  );
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
