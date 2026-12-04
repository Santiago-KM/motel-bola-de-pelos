import { useEffect, useState } from "react";
import { Text, Image, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Page, Card, Button, ErrorText } from "../components/ui";
import { styles as s } from "../theme";
import { storage } from "../services/api/storage";
import { enableNotifications, notify } from "../services/notifications";
import { useResource } from "../hooks/useResource";
export function DeviceScreen() {
  const [photo, setPhoto] = useState(""),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  const {
    data: view,
    error: serverError,
    reload,
  } = useResource<any>("/vista-servidor");
  useEffect(() => {
    void storage.getItem("motel.local-photo").then((v) => setPhoto(v || ""));
  }, []);
  const camera = async () => {
    setBusy(true);
    setError("");
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted)
        throw new Error("Autoriza la cámara para capturar una imagen.");
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        quality: 0.4,
        base64: true,
      });
      if (!result.canceled) {
        const asset = result.assets[0];
        const uri = asset.base64
          ? `data:${asset.mimeType || "image/jpeg"};base64,${asset.base64}`
          : asset.uri;
        if (uri.length > 4000000)
          throw new Error(
            "La imagen es demasiado grande. Prueba de nuevo con menor resolución.",
          );
        await storage.setItem("motel.local-photo", uri);
        setPhoto(uri);
        setNotice("Imagen guardada solo en este dispositivo.");
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const notifications = async () => {
    setError("");
    try {
      await enableNotifications();
      await notify(
        "Motel Bola de Pelos",
        "Notificaciones activadas. Te avisaremos al guardar una reservación.",
      );
      setNotice("Notificaciones activadas.");
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <Page>
      <Text style={s.title}>Tu app, también en tu dispositivo</Text>
      <ErrorText message={error} />
      {notice && (
        <Text accessibilityLiveRegion="polite" style={s.badge}>
          {notice}
        </Text>
      )}
      <Card>
        <Text style={s.subtitle}>Notificaciones</Text>
        <Text style={s.text}>
          Recibe una confirmación local cuando crees o actualices una reserva en
          esta app. Solo se activa si lo autorizas; no enviamos publicidad.
        </Text>
        <Button
          title="Activar y probar notificación"
          onPress={() => void notifications()}
        />
      </Card>
      <Card>
        <Text style={s.subtitle}>Cámara y datos locales</Text>
        <Text style={s.text}>
          Puedes guardar una foto de referencia de tu equipaje o pertenencias.
          Permanece en este dispositivo y puedes consultarla sin conexión. Evita
          fotografiar identificaciones o datos sensibles.
        </Text>
        <Button
          title={busy ? "Abriendo cámara…" : "Tomar fotografía"}
          disabled={busy}
          onPress={() => void camera()}
        />
        {photo && (
          <>
            <Image
              source={{ uri: photo }}
              accessibilityLabel="Fotografía local de referencia"
              style={{ height: 240, borderRadius: 16, resizeMode: "contain" }}
            />
            <Button
              title="Eliminar fotografía local"
              secondary
              onPress={() => {
                void storage.removeItem("motel.local-photo");
                setPhoto("");
                setNotice("Fotografía local eliminada.");
              }}
            />
          </>
        )}
      </Card>
      <Card>
        <Text style={s.subtitle}>Vista generada en el servidor</Text>
        <ErrorText message={serverError} />
        {view ? (
          <View style={{ gap: 8 }}>
            <Text style={s.text}>{view.titulo}</Text>
            <Text style={s.muted}>{view.descripcion}</Text>
            <Text style={s.text}>
              {view.habitaciones_disponibles} disponibles de{" "}
              {view.habitaciones_activas} habitaciones activas
            </Text>
            <Text style={s.muted}>
              Generada: {new Date(view.generada_en).toLocaleString("es-MX")}
            </Text>
          </View>
        ) : (
          <Text style={s.muted}>
            Conéctate para consultar el estado del servicio.
          </Text>
        )}
        <Button
          title="Actualizar vista del servidor"
          secondary
          onPress={() => void reload()}
        />
      </Card>
    </Page>
  );
}
