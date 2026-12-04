import { useState } from "react";
import { Image, Text, View } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Page, Card, Field, Button, Choice, ErrorText } from "../components/ui";
import { styles as s } from "../theme";
import { useAuth } from "../context/AuthContext";
import { Routes } from "../types";
import {
  credentials,
  registration,
  errorMessage,
} from "../services/validation";
export function AuthScreen({
  navigation,
  route,
}: NativeStackScreenProps<Routes, "Login" | "Register">) {
  const register = route.name === "Register";
  const { login } = useAuth();
  const [nombre, name] = useState(""),
    [correo, email] = useState(""),
    [password, pass] = useState(""),
    [type, setType] = useState("general"),
    [show, setShow] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const d = (register ? registration : credentials).parse({
        nombre,
        correo,
        password,
        tipo_cliente: type,
      });
      await login(d, register);
      navigation.navigate("Bookings");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Page>
      <View style={{ width: "100%", maxWidth: 480, alignSelf: "center" }}>
        <Card>
          <Image
            source={require("../../assets/icon.png")}
            style={{
              width: 78,
              height: 78,
              alignSelf: "center",
              borderRadius: 20,
            }}
          />
          <Text style={[s.title, { textAlign: "center" }]}>
            {register ? "Crea tu cuenta" : "Iniciar sesión"}
          </Text>
          <Text style={[s.muted, { textAlign: "center" }]}>
            Accede para consultar y gestionar tus reservaciones
          </Text>
          {register && (
            <Field label="Nombre completo" value={nombre} onChangeText={name} />
          )}
          <Field
            label="Correo electrónico"
            value={correo}
            onChangeText={email}
            keyboardType="email-address"
          />
          <Field
            label="Contraseña"
            value={password}
            onChangeText={pass}
            secure={!show}
          />
          <Button
            title={show ? "Ocultar contraseña" : "Mostrar contraseña"}
            secondary
            onPress={() => setShow(!show)}
          />
          {register && (
            <>
              <Choice
                label="Tipo de cliente"
                values={["general", "estudiante", "docente"]}
                value={type}
                onChange={setType}
              />
              <Text style={s.muted}>
                Los descuentos requieren credencial vigente y validación en
                recepción. Todas las personas acompañantes deben ser mayores de
                edad.
              </Text>
            </>
          )}
          <ErrorText message={error} />
          <Button
            title={busy ? "Espera…" : register ? "Regístrate" : "Ingresar"}
            disabled={busy}
            onPress={() => void submit()}
          />
          {!register && (
            <Button
              title="¿Olvidaste tu contraseña?"
              secondary
              onPress={() =>
                setError(
                  "Contacta a recepción de forma presencial para verificar tu identidad. Esta versión no incluye recuperación por correo.",
                )
              }
            />
          )}
          <Button
            title={
              register ? "Ya tengo cuenta" : "¿No tienes cuenta? Regístrate"
            }
            secondary
            onPress={() => navigation.navigate(register ? "Login" : "Register")}
          />
        </Card>
      </View>
    </Page>
  );
}
