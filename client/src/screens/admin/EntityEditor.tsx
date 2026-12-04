import { useState } from "react";
import { Text } from "react-native";
import { z } from "zod";
import { Card, Field, Button, Choice, ErrorText } from "../../components/ui";
import { styles as s } from "../../theme";
import { api } from "../../services/api";
import { localISO, localInput, errorMessage } from "../../services/validation";
import { useOnline } from "../../context/NetworkContext";
export function EntityEditor({
  kind,
  initial,
  onDone,
  onCancel,
}: {
  kind: "habitaciones" | "promociones";
  initial: any;
  onDone: () => void;
  onCancel: () => void;
}) {
  const isRoom = kind === "habitaciones",
    online = useOnline();
  const [d, set] = useState<Record<string, string>>(
    (): Record<string, string> =>
      isRoom
        ? {
            nombre: initial?.nombre || "",
            descripcion: initial?.descripcion || "",
            servicios: initial?.servicios?.join(", ") || "Wi-Fi, TV",
            capacidad: String(initial?.capacidad || 2),
            tarifa_hora: String(initial?.tarifa_hora || 150),
            foto_url:
              initial?.foto_url ||
              "https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=900",
            condicion: initial?.condicion || "disponible",
            activa:
              initial?.activa === false || initial?.activa === 0 ? "no" : "sí",
          }
        : {
            nombre: initial?.nombre || "",
            tipo: initial?.tipo || "estudiante",
            porcentaje: String(initial?.porcentaje || 10),
            requisitos: initial?.requisitos || "Credencial vigente",
            min_alumnos: String(initial?.min_alumnos || 1),
            vigencia_inicio: initial
              ? localInput(initial.vigencia_inicio)
              : "2026-01-01 00:00",
            vigencia_fin: initial
              ? localInput(initial.vigencia_fin)
              : "2030-12-31 23:59",
            activa:
              initial?.activa === false || initial?.activa === 0 ? "no" : "sí",
          },
  );
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const field = (key: string, label: string) => (
    <Field
      key={key}
      label={label}
      value={d[key]}
      onChangeText={(v) => set({ ...d, [key]: v })}
    />
  );
  const save = async () => {
    setBusy(true);
    setError("");
    try {
      const base = z.object({ nombre: z.string().min(2), activa: z.boolean() });
      const payload = isRoom
        ? base
            .extend({
              descripcion: z.string().min(5),
              servicios: z.array(z.string().min(1)),
              capacidad: z.number().int().min(1).max(30),
              tarifa_hora: z.number().positive(),
              foto_url: z.string().url(),
              condicion: z.string(),
            })
            .parse({
              ...d,
              servicios: d.servicios.split(",").map((s) => s.trim()),
              capacidad: Number(d.capacidad),
              tarifa_hora: Number(d.tarifa_hora),
              activa: d.activa === "sí",
            })
        : base
            .extend({
              tipo: z.string(),
              porcentaje: z.number().min(0).max(100),
              requisitos: z.string(),
              min_alumnos: z.number().int().min(1),
              vigencia_inicio: z.string().datetime(),
              vigencia_fin: z.string().datetime(),
            })
            .parse({
              ...d,
              porcentaje: Number(d.porcentaje),
              min_alumnos: Number(d.min_alumnos),
              vigencia_inicio: localISO(d.vigencia_inicio),
              vigencia_fin: localISO(d.vigencia_fin),
              activa: d.activa === "sí",
            });
      const id = initial?.[isRoom ? "id_habitacion" : "id_promocion"];
      await api(
        "/" + kind + (id ? "/" + id : ""),
        id ? "PUT" : "POST",
        payload,
      );
      onDone();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card>
      <Text style={s.subtitle}>
        {initial ? "Editar" : "Crear"} {isRoom ? "habitación" : "promoción"}
      </Text>
      {field("nombre", "Nombre")}
      {isRoom ? (
        <>
          {field("descripcion", "Descripción")}
          {field("servicios", "Servicios separados por coma")}
          {field("capacidad", "Capacidad")}
          {field("tarifa_hora", "Tarifa por hora MXN")}
          {field("foto_url", "URL HTTPS de fotografía")}
          <Choice
            label="Condición"
            value={d.condicion}
            values={["disponible", "ocupada", "limpieza", "mantenimiento"]}
            onChange={(v) => set({ ...d, condicion: v })}
          />
        </>
      ) : (
        <>
          <Choice
            label="Tipo"
            value={d.tipo}
            values={["estudiante", "docente", "grupo_docente_alumnos"]}
            onChange={(v) => set({ ...d, tipo: v })}
          />
          {field("porcentaje", "Porcentaje")}
          {field("requisitos", "Requisitos")}
          {field("min_alumnos", "Mínimo de alumnos")}
          {field("vigencia_inicio", "Inicio AAAA-MM-DD HH:mm")}
          {field("vigencia_fin", "Fin AAAA-MM-DD HH:mm")}
        </>
      )}
      <Choice
        label="Activa"
        values={["sí", "no"]}
        value={d.activa}
        onChange={(v) => set({ ...d, activa: v })}
      />
      <ErrorText message={error} />
      <Button
        title={busy ? "Guardando…" : "Guardar"}
        disabled={busy || !online}
        onPress={() => void save()}
      />
      <Button title="Regresar" secondary onPress={onCancel} />
    </Card>
  );
}
