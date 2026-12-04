import { Text, View, Image } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  Page,
  Card,
  Button,
  Loading,
  ErrorText,
  money,
} from "../components/ui";
import { useResource } from "../hooks/useResource";
import { Room, Routes } from "../types";
import { styles as s } from "../theme";
import { useAuth } from "../context/AuthContext";
import { localISO } from "../services/validation";
export function RoomsScreen({
  route,
  navigation,
}: NativeStackScreenProps<Routes, "Rooms">) {
  let path = "/habitaciones",
    invalid = "";
  const p = route.params;
  try {
    if (p?.entrada || p?.salida) {
      const a = localISO(p.entrada || ""),
        b = localISO(p.salida || "");
      if (new Date(b) <= new Date(a))
        throw new Error("La salida debe ser posterior a la entrada");
      path += `/disponibles?entrada=${encodeURIComponent(a)}&salida=${encodeURIComponent(b)}&huespedes=${encodeURIComponent(p.huespedes || "1")}`;
    } else if (p?.huespedes)
      path += `?huespedes=${encodeURIComponent(p.huespedes)}`;
  } catch (e) {
    invalid = (e as Error).message;
  }
  const { data, loading, error, reload } = useResource<Room[]>(path);
  return (
    <Page>
      <Text style={s.title}>Tu espacio ideal</Text>
      <Text style={s.muted}>
        {p?.entrada
          ? "Disponibilidad para el periodo seleccionado"
          : "Explora nuestras habitaciones. Elige tus fechas al reservar."}
      </Text>
      <ErrorText message={invalid || error} />
      {invalid ? (
        <Button
          title="Corregir búsqueda"
          onPress={() => navigation.navigate("Home")}
        />
      ) : loading ? (
        <Loading />
      ) : (
        <>
          <View style={[s.row, { alignItems: "stretch" }]}>
            {data?.map((r) => (
              <View
                key={r.id_habitacion}
                style={{ flex: 1, minWidth: 260, maxWidth: 520 }}
              >
                <Card>
                  <Image
                    source={{ uri: r.foto_url }}
                    accessibilityLabel={r.nombre}
                    style={{ height: 180, borderRadius: 12 }}
                  />
                  <Text style={s.subtitle}>{r.nombre}</Text>
                  <Text style={s.muted}>
                    {r.capacidad} huéspedes · {r.condicion}
                  </Text>
                  <Text style={s.text}>{money(r.tarifa_hora)} / hora</Text>
                  <Button
                    title="Conocer habitación"
                    onPress={() =>
                      navigation.navigate("Room", { id: r.id_habitacion })
                    }
                  />
                </Card>
              </View>
            ))}
          </View>
          {data?.length === 0 && (
            <Text style={s.text}>
              No hay habitaciones para este periodo o capacidad.
            </Text>
          )}
          <Button title="Actualizar" secondary onPress={() => void reload()} />
        </>
      )}
    </Page>
  );
}
export function RoomScreen({
  route,
  navigation,
}: NativeStackScreenProps<Routes, "Room">) {
  const { user } = useAuth();
  const {
    data: r,
    loading,
    error,
  } = useResource<Room>("/habitaciones/" + route.params.id);
  return (
    <Page>
      {loading ? (
        <Loading />
      ) : (
        <>
          <ErrorText message={error} />
          {r && (
            <>
              <Image
                source={{ uri: r.foto_url }}
                style={{ height: 300, borderRadius: 22 }}
              />
              <Text style={s.title}>{r.nombre}</Text>
              <Text style={s.text}>{r.descripcion}</Text>
              <Card>
                <Text style={s.subtitle}>
                  {money(r.tarifa_hora)} / hora iniciada
                </Text>
                <Text style={s.text}>Capacidad: {r.capacidad} huéspedes</Text>
                <Text style={s.text}>{r.servicios.join(" · ")}</Text>
                <Text style={s.badge}>{r.condicion}</Text>
                <Button
                  title={user ? "Reservar" : "Inicia sesión para reservar"}
                  disabled={!r.activa}
                  onPress={() =>
                    user
                      ? navigation.navigate("BookingForm", {
                          roomId: r.id_habitacion,
                        })
                      : navigation.navigate("Login")
                  }
                />
              </Card>
            </>
          )}
        </>
      )}
    </Page>
  );
}
