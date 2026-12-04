import { Platform } from "react-native";
import { storage } from "./api/storage";
export async function enableNotifications() {
  if (Platform.OS === "web") {
    if (!("Notification" in window) || !("serviceWorker" in navigator))
      throw new Error(
        "Este navegador no permite notificaciones. Prueba la app instalada en Chrome o Android.",
      );
    const permission = await Notification.requestPermission();
    if (permission !== "granted")
      throw new Error(
        "No se autorizaron las notificaciones. Puedes habilitarlas desde los permisos del navegador.",
      );
  } else {
    const Notifications = await import("expo-notifications");
    if (Platform.OS === "android")
      await Notifications.setNotificationChannelAsync("reservas", {
        name: "Reservaciones",
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    const result = await Notifications.requestPermissionsAsync();
    if (result.status !== "granted")
      throw new Error("No se autorizaron las notificaciones.");
  }
  await storage.setItem("motel.notifications", "enabled");
}
export async function notify(title: string, body: string) {
  if ((await storage.getItem("motel.notifications")) !== "enabled") return;
  if (Platform.OS === "web") {
    if (Notification.permission === "granted") {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification(title, {
        body,
        icon: (process.env.EXPO_PUBLIC_BASE_PATH || "") + "/icons/icon-192.png",
        tag: "motel-reserva",
      });
    }
  } else {
    const N = await import("expo-notifications");
    await N.scheduleNotificationAsync({
      content: { title, body },
      trigger: null,
    });
  }
}
