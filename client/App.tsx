import { Text, View, Image, useWindowDimensions } from "react-native";
import { useState } from "react";
import {
  NavigationContainer,
  createNavigationContainerRef,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import { NetworkContext } from "./src/context/NetworkContext";
import { useNetwork } from "./src/hooks/useNetwork";
import { Button, Loading } from "./src/components/ui";
import { PwaControls } from "./src/components/PwaControls";
import { HomeScreen } from "./src/screens/HomeScreen";
import { RoomsScreen, RoomScreen } from "./src/screens/RoomScreens";
import { AuthScreen } from "./src/screens/AuthScreen";
import { PromotionsScreen } from "./src/screens/PromotionsScreen";
import {
  BookingsScreen,
  BookingFormScreen,
} from "./src/screens/BookingScreens";
import { AdminScreen } from "./src/screens/admin/AdminScreen";
import { DeviceScreen } from "./src/screens/DeviceScreen";
import { Routes } from "./src/types";
import { colors, styles as s } from "./src/theme";
const Stack = createNativeStackNavigator<Routes>();
const nav = createNavigationContainerRef<Routes>();
function Application() {
  const compact = useWindowDimensions().width < 650;
  const [menu, setMenu] = useState(false);
  const { user, loading, logout } = useAuth(),
    online = useNetwork();
  if (loading)
    return (
      <SafeAreaView
        style={{
          flex: 1,
          justifyContent: "center",
          backgroundColor: colors.background,
        }}
      >
        <Image
          source={require("./assets/icon.png")}
          style={{
            width: 100,
            height: 100,
            alignSelf: "center",
            borderRadius: 25,
          }}
        />
        <Text style={[s.title, { textAlign: "center", marginTop: 16 }]}>
          Motel Bola de Pelos
        </Text>
        <Loading />
      </SafeAreaView>
    );
  return (
    <NetworkContext.Provider value={online}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <StatusBar style="dark" />
        <View
          style={{
            padding: 16,
            borderBottomWidth: 1,
            borderColor: colors.border,
            gap: 12,
          }}
        >
          <View style={s.row}>
            <Image
              source={require("./assets/icon.png")}
              style={{ width: 34, height: 34, borderRadius: 9 }}
            />
            <Text style={[s.subtitle, { flex: 1 }]}>Motel Bola de Pelos</Text>
            {user && <Text style={s.muted}>{user.nombre}</Text>}
            {compact && (
              <Button
                title={menu ? "Cerrar menú" : "Menú"}
                secondary
                onPress={() => setMenu(!menu)}
              />
            )}
          </View>
          <View style={[s.row, compact && !menu && { display: "none" }]}>
            <Button
              title="Mi dispositivo"
              secondary
              onPress={() => nav.isReady() && nav.navigate("Device")}
            />
            <Button
              title="Inicio"
              secondary
              onPress={() => nav.isReady() && nav.navigate("Home")}
            />
            <Button
              title="Habitaciones"
              secondary
              onPress={() => nav.isReady() && nav.navigate("Rooms")}
            />
            <Button
              title="Promociones"
              secondary
              onPress={() => nav.isReady() && nav.navigate("Promotions")}
            />
            {user ? (
              <>
                <Button
                  title="Mis reservas"
                  secondary
                  onPress={() => nav.isReady() && nav.navigate("Bookings")}
                />
                {user.rol !== "cliente" && (
                  <Button
                    title="Panel"
                    secondary
                    onPress={() => nav.isReady() && nav.navigate("Admin")}
                  />
                )}
                <Button
                  title="Salir"
                  onPress={() => {
                    void logout().then(
                      () => nav.isReady() && nav.navigate("Home"),
                    );
                  }}
                />
              </>
            ) : (
              <Button
                title="Ingresar"
                onPress={() => nav.isReady() && nav.navigate("Login")}
              />
            )}
          </View>
          <PwaControls />
        </View>
        {!online && (
          <Text
            accessibilityRole="alert"
            style={{
              backgroundColor: "#F7E7BD",
              padding: 12,
              color: "#483513",
              textAlign: "center",
            }}
          >
            Sin conexión · Consultas guardadas disponibles. Conéctate para
            reservar o modificar.
          </Text>
        )}
        <NavigationContainer
          ref={nav}
          linking={{
            prefixes: ["motel://"],
            config: {
              path: (process.env.EXPO_PUBLIC_BASE_PATH || "").replace(
                /^\//,
                "",
              ),
              screens: {
                Home: "",
                Rooms: "habitaciones",
                Room: "habitaciones/:id",
                Login: "login",
                Register: "registro",
                Promotions: "promociones",
                Bookings: "reservaciones",
                BookingForm: "reservar/:roomId",
                Admin: "admin",
                Device: "dispositivo",
              },
            },
          }}
        >
          <Stack.Navigator
            initialRouteName="Home"
            screenOptions={{
              headerStyle: { backgroundColor: colors.background },
              headerTintColor: colors.ink,
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            <Stack.Screen
              name="Device"
              component={DeviceScreen}
              options={{ title: "Mi dispositivo" }}
            />
            <Stack.Screen
              name="Home"
              component={HomeScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="Rooms"
              component={RoomsScreen}
              options={{ title: "Habitaciones" }}
            />
            <Stack.Screen
              name="Room"
              component={RoomScreen}
              options={{ title: "Tu habitación" }}
            />
            <Stack.Screen
              name="Promotions"
              component={PromotionsScreen}
              options={{ title: "Promociones" }}
            />
            <Stack.Screen
              name="Login"
              component={AuthScreen}
              options={{ title: "Bienvenido" }}
            />
            <Stack.Screen
              name="Register"
              component={AuthScreen}
              options={{ title: "Registro" }}
            />
            <Stack.Screen
              name="Bookings"
              component={BookingsScreen}
              options={{ title: "Reservaciones" }}
            />
            <Stack.Screen
              name="BookingForm"
              component={BookingFormScreen}
              options={{ title: "Reserva tu estancia" }}
            />
            <Stack.Screen
              name="Admin"
              component={AdminScreen}
              options={{ title: "Panel del personal" }}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaView>
    </NetworkContext.Provider>
  );
}
export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Application />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
