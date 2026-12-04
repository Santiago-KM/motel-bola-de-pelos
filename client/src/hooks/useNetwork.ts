import { useEffect, useState } from "react";
import NetInfo from "@react-native-community/netinfo";
import { setOnline } from "../services/api";
export function useNetwork() {
  const [online, update] = useState(true);
  useEffect(
    () =>
      NetInfo.addEventListener((state) => {
        const next =
          state.isConnected !== false && state.isInternetReachable !== false;
        setOnline(next);
        update(next);
      }),
    [],
  );
  return online;
}
