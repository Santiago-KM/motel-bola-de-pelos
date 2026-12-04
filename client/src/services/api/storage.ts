import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
export const storage = AsyncStorage;
export const tokenStore = {
  get: () =>
    Platform.OS === "web"
      ? AsyncStorage.getItem("motel.token")
      : SecureStore.getItemAsync("motel.token"),
  set: (v: string) =>
    Platform.OS === "web"
      ? AsyncStorage.setItem("motel.token", v)
      : SecureStore.setItemAsync("motel.token", v),
  remove: () =>
    Platform.OS === "web"
      ? AsyncStorage.removeItem("motel.token")
      : SecureStore.deleteItemAsync("motel.token"),
};
