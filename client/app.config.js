const base = require("./app.json");
module.exports = () => ({
  ...base.expo,
  experiments: {
    ...(base.expo.experiments || {}),
    baseUrl: process.env.EXPO_PUBLIC_BASE_PATH || "",
  },
  plugins: [
    ...(base.expo.plugins || []),
    [
      "expo-image-picker",
      {
        photosPermission: "Selecciona una imagen para tu comprobante local.",
        cameraPermission:
          "Usa la cámara para adjuntar una imagen local a tu estancia.",
      },
    ],
    ["expo-notifications", { color: "#A94F42" }],
  ],
});
