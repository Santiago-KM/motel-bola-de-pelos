import { useEffect, useState } from "react";
import { Platform, View } from "react-native";
import { Button } from "./ui";
export function PwaControls() {
  const [install, setInstall] = useState<any>(null),
    [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  useEffect(() => {
    if (Platform.OS !== "web" || !("serviceWorker" in navigator)) return;
    const prompt = (e: Event) => {
      e.preventDefault();
      setInstall(e);
    };
    window.addEventListener("beforeinstallprompt", prompt);
    if (!__DEV__)
      navigator.serviceWorker
        .register((process.env.EXPO_PUBLIC_BASE_PATH || "") + "/sw.js")
        .then((reg) => {
          if (reg.waiting) setWaiting(reg.waiting);
          reg.addEventListener("updatefound", () => {
            const worker = reg.installing;
            worker?.addEventListener("statechange", () => {
              if (
                worker.state === "installed" &&
                navigator.serviceWorker.controller
              )
                setWaiting(worker);
            });
          });
        })
        .catch(console.warn);
    const changed = () => window.location.reload();
    navigator.serviceWorker.addEventListener("controllerchange", changed);
    return () => {
      window.removeEventListener("beforeinstallprompt", prompt);
      navigator.serviceWorker.removeEventListener("controllerchange", changed);
    };
  }, []);
  if (Platform.OS !== "web") return null;
  return (
    <View style={{ gap: 6 }}>
      {install && (
        <Button
          title="Instalar app"
          onPress={() => {
            void install.prompt();
            setInstall(null);
          }}
        />
      )}
      {waiting && (
        <Button
          title="Nueva versión disponible · Actualizar"
          onPress={() => waiting.postMessage({ type: "SKIP_WAITING" })}
        />
      )}
    </View>
  );
}
