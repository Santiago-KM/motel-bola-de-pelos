import { useEffect, useState } from "react";
import { Text } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  Page,
  Card,
  Field,
  Button,
  ErrorText,
  Loading,
  Confirm,
  money,
  date,
} from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useOnline } from "../context/NetworkContext";
import { useResource } from "../hooks/useResource";
import { api } from "../services/api";
import { notify } from "../services/notifications";
import {
  bookingSchema,
  localISO,
  localInput,
  errorMessage,
} from "../services/validation";
import { Booking, Quote, Routes } from "../types";
import { styles as s } from "../theme";
export function BookingFormScreen({
  route,
  navigation,
}: NativeStackScreenProps<Routes, "BookingForm">) {
  const { user } = useAuth(),
    online = useOnline(),
    old = route.params.booking;
  const [roomId, setRoomId] = useState(String(route.params.roomId)),
    [entrada, setEntrada] = useState(
      old ? localInput(old.fecha_hora_entrada) : "",
    ),
    [salida, setSalida] = useState(
      old ? localInput(old.fecha_hora_salida) : "",
    ),
    [guests, setGuests] = useState(String(old?.numero_huespedes || 2)),
    [students, setStudents] = useState(
      old?.alumnos_acompanantes?.join("\n") || "",
    ),
    [quote, setQuote] = useState<Quote | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const payload = () =>
    bookingSchema.parse({
      id_habitacion: Number(roomId),
      fecha_hora_entrada: localISO(entrada),
      fecha_hora_salida: localISO(salida),
      numero_huespedes: Number(guests),
      alumnos_acompanantes: students
        .split("\n")
        .map((v) => v.trim())
        .filter(Boolean),
    });
  useEffect(() => {
    let active = true;
    setQuote(null);
    setError("");
    const timer = setTimeout(async () => {
      if (!entrada || !salida || !online) return;
      try {
        const d = payload();
        const result = await api<Quote>("/reservaciones/cotizar", "POST", {
          ...d,
          ...(old ? { id_reservacion: old.id_reservacion } : {}),
        });
        if (active) setQuote(result);
      } catch (e) {
        if (active) setError(errorMessage(e));
      }
    }, 500);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [entrada, salida, guests, students, roomId, online]);
  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await api(
        "/reservaciones" + (old ? "/" + old.id_reservacion : ""),
        old ? "PUT" : "POST",
        payload(),
      );
      void notify(
        "Reservación guardada",
        old
          ? "Los cambios en tu reservación se guardaron."
          : "Tu reservación quedó pendiente de confirmación por recepción.",
      ).catch(() => {});
      navigation.navigate("Bookings");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  if (!user)
    return (
      <Page>
        <Text style={s.title}>Inicia sesión para reservar</Text>
        <Button title="Ingresar" onPress={() => navigation.navigate("Login")} />
      </Page>
    );
  return (
    <Page>
      <Text style={s.title}>
        {old
          ? "Editar reservación #" + old.id_reservacion
          : "Tu próxima estancia"}
      </Text>
      <Card>
        <Field
          label="Número de habitación"
          value={roomId}
          onChangeText={setRoomId}
          keyboardType="numeric"
        />
        <Text style={s.muted}>
          Fechas en tu horario local. Formato AAAA-MM-DD HH:mm.
        </Text>
        <Field
          label="Fecha y hora de entrada"
          value={entrada}
          onChangeText={setEntrada}
        />
        <Field
          label="Fecha y hora de salida"
          value={salida}
          onChangeText={setSalida}
        />
        <Field
          label="Número de huéspedes"
          value={guests}
          onChangeText={setGuests}
          keyboardType="numeric"
        />
        {(user.tipo_cliente === "docente" ||
          old?.alumnos_acompanantes?.length) && (
          <Field
            label="Alumnos acompañantes (un nombre por línea)"
            value={students}
            onChangeText={setStudents}
            multiline
          />
        )}
        <Text style={s.muted}>
          Solicita la promoción correspondiente a tu perfil: el servidor elige
          automáticamente el mejor descuento vigente. Recepción verifica las
          credenciales y los acompañantes.
        </Text>
        <ErrorText message={error} />
      </Card>
      <Card>
        <Text style={s.subtitle}>Resumen del importe</Text>
        {quote ? (
          <>
            <Text style={s.text}>
              {quote.horas} horas · Base: {money(quote.importe_base)}
            </Text>
            <Text style={s.text}>
              Descuento: −{money(quote.descuento_aplicado)}
            </Text>
            <Text style={s.muted}>
              {quote.promocion || "Sin promoción aplicable"}
            </Text>
            <Text style={s.title}>{money(quote.total)}</Text>
          </>
        ) : (
          <Text style={s.muted}>
            Completa las fechas para consultar tu importe.
          </Text>
        )}
        {!online && (
          <ErrorText message="Sin conexión. Necesitas conexión para verificar disponibilidad y guardar la reservación." />
        )}
        <Button
          title={
            busy ? "Guardando…" : old ? "Guardar cambios" : "Crear reservación"
          }
          disabled={!online || busy || !quote}
          onPress={() => void save()}
        />
      </Card>
    </Page>
  );
}
export function BookingsScreen({
  navigation,
}: NativeStackScreenProps<Routes, "Bookings">) {
  const { user } = useAuth(),
    online = useOnline();
  const { data, loading, error, reload } =
    useResource<Booking[]>("/reservaciones");
  const [action, setAction] = useState<{ row: Booking; state: string } | null>(
      null,
    ),
    [failure, setFailure] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  const change = async () => {
    if (!action) return;
    setBusy(true);
    try {
      await api(
        "/reservaciones/" + action.row.id_reservacion + "/estado",
        "PATCH",
        { estado: action.state },
      );
      setAction(null);
      setNotice("Reservación actualizada correctamente");
      await reload();
    } catch (e) {
      setAction(null);
      setFailure(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  if (!user)
    return (
      <Page>
        <Text style={s.title}>Tus reservaciones</Text>
        <Button
          title="Iniciar sesión"
          onPress={() => navigation.navigate("Login")}
        />
      </Page>
    );
  return (
    <Page>
      <Text style={s.title}>
        {user.rol === "cliente" ? "Mis reservaciones" : "Reservaciones"}
      </Text>
      <ErrorText message={failure || error} />
      {notice && (
        <Text accessibilityLiveRegion="polite" style={s.badge}>
          {notice}
        </Text>
      )}
      {loading ? (
        <Loading />
      ) : (
        data?.map((r) => (
          <Card key={r.id_reservacion}>
            <Text style={s.subtitle}>
              #{r.id_reservacion} · {r.habitacion}
            </Text>
            <Text style={s.badge}>{r.estado}</Text>
            <Text style={s.text}>
              {date(r.fecha_hora_entrada)} → {date(r.fecha_hora_salida)}
            </Text>
            <Text style={s.text}>
              {r.numero_huespedes} huéspedes · {money(r.total)}
            </Text>
            <Text style={s.muted}>
              Base {money(r.importe_base)} · descuento{" "}
              {money(r.descuento_aplicado)}
            </Text>
            {r.alumnos_acompanantes?.length > 0 && (
              <Text style={s.muted}>
                Acompañantes: {r.alumnos_acompanantes.join(", ")}
              </Text>
            )}
            {["pendiente", "confirmada"].includes(r.estado) && (
              <>
                <Button
                  title="Editar"
                  disabled={!online || busy}
                  secondary
                  onPress={() =>
                    navigation.navigate("BookingForm", {
                      roomId: r.id_habitacion,
                      booking: r,
                    })
                  }
                />
                <Button
                  title="Cancelar reservación"
                  disabled={!online || busy}
                  onPress={() => setAction({ row: r, state: "cancelada" })}
                />
              </>
            )}
          </Card>
        ))
      )}
      {data?.length === 0 && (
        <Card>
          <Text style={s.text}>
            Aún no tienes reservaciones. Tu próxima estancia te espera.
          </Text>
          <Button
            title="Explorar habitaciones"
            onPress={() => navigation.navigate("Rooms")}
          />
        </Card>
      )}
      <Button title="Actualizar" secondary onPress={() => void reload()} />
      {action && (
        <Confirm
          title={"Cancelar reservación #" + action.row.id_reservacion}
          message={
            "Se cancelará tu estancia en " +
            action.row.habitacion +
            ". El registro se conservará en tu historial."
          }
          onClose={() => setAction(null)}
          onConfirm={() => void change()}
        />
      )}
    </Page>
  );
}
