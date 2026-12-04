import { createContext, useContext } from "react";
export const NetworkContext = createContext(true);
export const useOnline = () => useContext(NetworkContext);
