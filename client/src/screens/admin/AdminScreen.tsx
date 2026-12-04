import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  Page,
  Card,
  Choice,
  Button,
  ErrorText,
  Loading,
  Confirm,
  date,
  money,
} from "../../components/ui";
import { api } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { useOnline } from "../../context/NetworkContext";
import { EntityEditor } from "./EntityEditor";
import { Routes } from "../../types";
import { styles as s } from "../../theme";
export function AdminScreen({
  navigation,
}: NativeStackScreenProps<Routes, "Admin">) {
  const { user } = useAuth(),
    online = useOnline();
  const [tab, setTab] = useState("resumen"),
    [data, setData] = useState<any>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [editor, setEditor] = useState<any>(undefined),
    [confirm, setConfirm] = useState<{
      title: string;
      message: string;
      run: () => Promise<void>;
    } | null>(null);
  const allowed = user?.rol === "admin" || user?.rol === "recepcion";
  const load = useCallback(async () => {
    if (!allowed) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      setData(
        await api(
          tab === "resumen"
            ? "/admin/resumen"
            : tab === "clientes"
              ? "/clientes"
              : tab === "reservaciones"
                ? "/reservaciones"
                : "/admin/" + tab,
        ),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [tab, allowed]);
  useFocusEffect(
    useCallback(() => {
      setData(null);
      setEditor(undefined);
      void load();
    }, [load]),
  );
  const mutate = async (path: string, method: string, body?: unknown) => {
    setBusy(true);
    setError("");
    try {
      await api(path, method, body);
      setConfirm(null);
      setNotice("Cambios guardados correctamente");
      await load();
    } catch (e) {
      setConfirm(null);
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const state = (r: any, estado: string) =>
    setConfirm({
      title: `Reservación #${r.id_reservacion}`,
      message:
        estado === "confirmada" || estado === "en_curso"
          ? `Cambiar a ${estado}. Confirma que verificaste las credenciales y los alumnos acompañantes: ${(r.alumnos_acompanantes || []).join(", ") || "sin alumnos"}.`
          : `Cambiar a ${estado}. Se actualizará el estado de la estancia.`,
      run: () =>
        mutate(`/reservaciones/${r.id_reservacion}/estado`, "PATCH", {
          estado,
          alumnos_verificados: true,
        }),
    });
  if (!allowed)
    return (
      <Page>
        <Text style={s.title}>Acceso restringido al personal</Text>
      </Page>
    );
  const bookingCard = (r: any) => (
    <Card key={r.id_reservacion}>
      <Text style={s.subtitle}>
        #{r.id_reservacion} · {r.habitacion}
      </Text>
      <Text style={s.text}>
        {r.cliente} · {r.estado} · {money(r.total)}
      </Text>
      <Text style={s.muted}>
        {date(r.fecha_hora_entrada)} → {date(r.fecha_hora_salida)}
      </Text>
      {r.alumnos_acompanantes?.length > 0 && (
        <Text style={s.text}>Alumnos: {r.alumnos_acompanantes.join(", ")}</Text>
      )}
      <View style={s.row}>
        {r.estado === "pendiente" && (
          <Button
            title="Confirmar"
            disabled={!online || busy}
            onPress={() => state(r, "confirmada")}
          />
        )}{" "}
        {r.estado === "confirmada" && (
          <Button
            title="Registrar entrada"
            disabled={!online || busy}
            onPress={() => state(r, "en_curso")}
          />
        )}{" "}
        {r.estado === "en_curso" && (
          <Button
            title="Registrar salida"
            disabled={!online || busy}
            onPress={() => state(r, "finalizada")}
          />
        )}{" "}
        {["pendiente", "confirmada"].includes(r.estado) && (
          <>
            <Button
              title="Editar"
              secondary
              onPress={() =>
                navigation.navigate("BookingForm", {
                  roomId: r.id_habitacion,
                  booking: r,
                })
              }
            />
            <Button
              title="Cancelar"
              disabled={!online || busy}
              secondary
              onPress={() => state(r, "cancelada")}
            />
          </>
        )}{" "}
        {user?.rol === "admin" && r.estado !== "en_curso" && (
          <Button
            title="Eliminar registro"
            disabled={!online || busy}
            secondary
            onPress={() =>
              setConfirm({
                title: `Eliminar #${r.id_reservacion}`,
                message:
                  "El registro se eliminará permanentemente. Úsalo solo para pruebas o capturas erróneas.",
                run: () =>
                  mutate("/reservaciones/" + r.id_reservacion, "DELETE"),
              })
            }
          />
        )}
      </View>
    </Card>
  );
  return (
    <Page>
      <Text style={s.title}>
        Panel de {user?.rol === "admin" ? "administración" : "recepción"}
      </Text>
      <Choice
        label="Secciones"
        values={[
          "resumen",
          "reservaciones",
          "habitaciones",
          "clientes",
          ...(user?.rol === "admin" ? ["promociones"] : []),
        ]}
        value={tab}
        onChange={setTab}
      />
      <ErrorText message={error} />
      {notice && (
        <Text accessibilityLiveRegion="polite" style={s.badge}>
          {notice}
        </Text>
      )}
      {!online && (
        <ErrorText message="Sin conexión: los cambios requieren acceso al servidor." />
      )}
      {loading ? (
        <Loading />
      ) : editor !== undefined &&
        (tab === "habitaciones" || tab === "promociones") ? (
        <EntityEditor
          kind={tab}
          initial={editor}
          onDone={() => {
            setEditor(undefined);
            setNotice("Cambios guardados");
            void load();
          }}
          onCancel={() => setEditor(undefined)}
        />
      ) : (
        <>
          {tab === "resumen" && data && (
            <>
              <Card>
                <Text style={s.subtitle}>Ocupación actual</Text>
                {data.ocupacion.map((r: any) => (
                  <Text key={r.condicion} style={s.text}>
                    {r.condicion}: {r.cantidad}
                  </Text>
                ))}
                <Text style={s.subtitle}>Reservaciones por estado</Text>
                {data.estados.map((r: any) => (
                  <Text key={r.estado} style={s.text}>
                    {r.estado}: {r.cantidad}
                  </Text>
                ))}
              </Card>
              <Text style={s.subtitle}>
                Entradas del día · Ciudad de México
              </Text>
              {data.entradas.length === 0 && (
                <Text style={s.muted}>
                  No hay entradas programadas para hoy.
                </Text>
              )}
              {data.entradas.map(bookingCard)}
            </>
          )}
          {tab === "reservaciones" && Array.isArray(data) && (
            <>
              {data.length === 0 && (
                <Text style={s.muted}>No hay reservaciones.</Text>
              )}
              {data.map(bookingCard)}
            </>
          )}
          {tab === "clientes" &&
            Array.isArray(data) &&
            data.map((u: any) => (
              <Card key={u.id_usuario}>
                <Text style={s.subtitle}>{u.nombre}</Text>
                <Text style={s.text}>
                  {u.correo} · {u.tipo_cliente} · {u.rol}
                </Text>
                <Text style={s.muted}>
                  {u.validado
                    ? "Credencial validada"
                    : "Pendiente de validación"}
                </Text>
                {u.tipo_cliente !== "general" && (
                  <Button
                    title={
                      u.validado ? "Revocar validación" : "Validar credencial"
                    }
                    disabled={!online || busy}
                    onPress={() =>
                      setConfirm({
                        title: "Validación de " + u.nombre,
                        message:
                          "Confirma que revisaste la identidad y la credencial vigente del cliente.",
                        run: () =>
                          mutate(
                            `/usuarios/${u.id_usuario}/validacion`,
                            "PATCH",
                            { validado: !u.validado },
                          ),
                      })
                    }
                  />
                )}{" "}
                {user?.rol === "admin" && u.id_usuario !== user.id_usuario && (
                  <Choice
                    label="Permiso del usuario"
                    value={u.rol}
                    values={["cliente", "recepcion", "admin"]}
                    onChange={(rol) =>
                      setConfirm({
                        title: "Cambiar permisos de " + u.nombre,
                        message: "El usuario tendrá el rol " + rol + ".",
                        run: () =>
                          mutate(`/usuarios/${u.id_usuario}/rol`, "PATCH", {
                            rol,
                          }),
                      })
                    }
                  />
                )}
              </Card>
            ))}
          {(tab === "habitaciones" || tab === "promociones") &&
            Array.isArray(data) && (
              <>
                {user?.rol === "admin" && (
                  <Button
                    title={
                      "Crear " +
                      (tab === "habitaciones" ? "habitación" : "promoción")
                    }
                    disabled={!online}
                    onPress={() => setEditor(null)}
                  />
                )}{" "}
                {data.map((r: any) => {
                  const id = r.id_habitacion || r.id_promocion;
                  return (
                    <Card key={id}>
                      <Text style={s.subtitle}>
                        #{id} · {r.nombre}
                      </Text>
                      <Text style={s.text}>
                        {tab === "habitaciones"
                          ? money(r.tarifa_hora) + " / hora · " + r.condicion
                          : r.porcentaje + "% · " + r.tipo}
                      </Text>
                      <Text style={s.muted}>
                        {r.activa ? "Activa" : "Inactiva"}
                      </Text>
                      {user?.rol === "admin" && (
                        <>
                          <Button
                            title="Editar"
                            disabled={!online}
                            onPress={() => setEditor(r)}
                          />
                          <Button
                            title="Desactivar"
                            secondary
                            disabled={!online || busy}
                            onPress={() =>
                              setConfirm({
                                title: "Desactivar " + r.nombre,
                                message:
                                  "Dejará de estar disponible para nuevas reservaciones.",
                                run: () =>
                                  mutate("/" + tab + "/" + id, "DELETE"),
                              })
                            }
                          />
                        </>
                      )}
                      {tab === "habitaciones" && (
                        <Choice
                          label="Condición (registra la salida antes de cambiar)"
                          values={["disponible", "limpieza", "mantenimiento"]}
                          value={r.condicion}
                          onChange={(condicion) => {
                            if (online && !busy)
                              void mutate(
                                "/habitaciones/" + id + "/condicion",
                                "PATCH",
                                { condicion },
                              );
                          }}
                        />
                      )}
                    </Card>
                  );
                })}
              </>
            )}
        </>
      )}
      <Button
        title="Actualizar panel"
        secondary
        disabled={busy}
        onPress={() => void load()}
      />
      {confirm && (
        <Confirm
          title={confirm.title}
          message={confirm.message}
          onClose={() => setConfirm(null)}
          onConfirm={() => {
            if (!busy && online) void confirm.run();
          }}
        />
      )}
    </Page>
  );
}
