import { useEffect, useState } from "react";
import { Platform } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { setOnline } from "../services/api";
export function useNetwork() {
  const [online, update] = useState(true);
  useEffect(() => {
    const apply = (next: boolean) => {
      setOnline(next);
      update(next);
    };
    if (Platform.OS === "web") {
      const change = () => apply(navigator.onLine);
      change();
      window.addEventListener("online", change);
      window.addEventListener("offline", change);
      return () => {
        window.removeEventListener("online", change);
        window.removeEventListener("offline", change);
      };
    }
    return NetInfo.addEventListener((state) =>
      apply(state.isConnected !== false),
    );
  }, []);
  return online;
}
