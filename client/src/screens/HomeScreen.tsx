import { useState } from "react";
import { View, Text, Image } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Page, Card, Button, Field } from "../components/ui";
import { styles as s } from "../theme";
import { Routes } from "../types";
export function HomeScreen({
  navigation,
}: NativeStackScreenProps<Routes, "Home">) {
  const [entrada, setEntrada] = useState(""),
    [salida, setSalida] = useState(""),
    [huespedes, setHuespedes] = useState("2");
  return (
    <Page>
      <View style={[s.card, { backgroundColor: "#39224F", padding: 32 }]}>
        <Text style={{ color: "#EBC6A5", fontWeight: "700", letterSpacing: 3 }}>
          TU PAUSA, A TU MANERA
        </Text>
        <Text style={[s.title, { color: "#FFF", fontSize: 42 }]}>
          Un lugar para{"\n"}desconectar.
        </Text>
        <Text style={[s.text, { color: "#EDE2F5", maxWidth: 550 }]}>
          Bienvenido a Motel Bola de Pelos. Encuentra tu espacio ideal y reserva
          con tranquilidad, en unos cuantos pasos.
        </Text>
        <Image
          source={require("../../assets/icon.png")}
          style={{ width: 88, height: 88, borderRadius: 24 }}
        />
      </View>
      <Card>
        <Text style={s.subtitle}>Encuentra tu próxima estancia</Text>
        <Text style={s.muted}>
          Fechas en horario local: AAAA-MM-DD HH:mm. Se cobra por hora iniciada.
        </Text>
        <Field
          label="Entrada (ej. 2027-01-15 14:00)"
          value={entrada}
          onChangeText={setEntrada}
        />
        <Field
          label="Salida (ej. 2027-01-15 18:00)"
          value={salida}
          onChangeText={setSalida}
        />
        <Field
          label="Huéspedes"
          value={huespedes}
          onChangeText={setHuespedes}
          keyboardType="numeric"
        />
        <Button
          title="Buscar habitaciones"
          onPress={() =>
            navigation.navigate("Rooms", { entrada, salida, huespedes })
          }
        />
      </Card>
      <View style={s.row}>
        <View style={[s.card, { flex: 1, minWidth: 230 }]}>
          <Text style={s.subtitle}>Espacios para descansar</Text>
          <Text style={s.muted}>
            Habitaciones cómodas, tarifas claras y servicios para tu estancia.
          </Text>
          <Button
            title="Ver habitaciones"
            secondary
            onPress={() => navigation.navigate("Rooms")}
          />
        </View>
        <View style={[s.card, { flex: 1, minWidth: 230 }]}>
          <Text style={s.subtitle}>Beneficios para ti</Text>
          <Text style={s.muted}>
            Conoce los descuentos para estudiantes, docentes y grupos.
          </Text>
          <Button
            title="Explorar promociones"
            secondary
            onPress={() => navigation.navigate("Promotions")}
          />
        </View>
      </View>
    </Page>
  );
}
