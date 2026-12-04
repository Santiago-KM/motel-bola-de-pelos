import { ReactNode, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Modal,
} from "react-native";
import { colors, styles as s } from "../theme";
export function Page({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={s.page}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}
export function Card({ children }: { children: ReactNode }) {
  return <View style={s.card}>{children}</View>;
}
export function Button({
  title,
  onPress,
  disabled = false,
  secondary = false,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
}) {
  const [focus, setFocus] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLabel={title}
      disabled={disabled}
      onPress={onPress}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
      style={({ pressed }) => [
        s.button,
        secondary && { backgroundColor: colors.purple },
        { opacity: disabled ? 0.45 : pressed ? 0.75 : 1 },
        focus &&
          ({
            outlineColor: colors.purple,
            outlineWidth: 3,
            outlineOffset: 3,
          } as any),
      ]}
    >
      <Text style={s.buttonText}>{title}</Text>
    </Pressable>
  );
}
export function Field({
  label,
  value,
  onChangeText,
  secure = false,
  keyboardType = "default",
  multiline = false,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  secure?: boolean;
  keyboardType?: "default" | "email-address" | "numeric";
  multiline?: boolean;
}) {
  const [focused, focus] = useState(false);
  return (
    <View>
      <Text style={s.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholder={label}
        placeholderTextColor="#7A7D83"
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secure}
        keyboardType={keyboardType}
        autoCapitalize="none"
        multiline={multiline}
        onFocus={() => focus(true)}
        onBlur={() => focus(false)}
        style={[
          s.input,
          focused && { borderColor: colors.primary, borderWidth: 2 },
        ]}
      />
    </View>
  );
}
export function Choice({
  label,
  values,
  value,
  onChange,
}: {
  label: string;
  values: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.label}>{label}</Text>
      <View style={s.row}>
        {values.map((v) => (
          <Button
            key={v}
            title={(v === value ? "✓ " : "") + v}
            secondary={v !== value}
            onPress={() => onChange(v)}
          />
        ))}
      </View>
    </View>
  );
}
export function ErrorText({ message }: { message: string }) {
  return message ? (
    <Text accessibilityRole="alert" style={s.error}>
      {message}
    </Text>
  ) : null;
}
export function Loading() {
  return (
    <View style={{ padding: 40, gap: 16 }}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={[s.text, { textAlign: "center" }]}>Cargando…</Text>
    </View>
  );
}
export function Confirm({
  title,
  message,
  onConfirm,
  onClose,
}: {
  title: string;
  message: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          padding: 24,
          backgroundColor: "#0008",
        }}
      >
        <Card>
          <Text style={s.subtitle}>{title}</Text>
          <Text style={s.text}>{message}</Text>
          <Button title="Confirmar" onPress={onConfirm} />
          <Button title="Regresar" secondary onPress={onClose} />
        </Card>
      </View>
    </Modal>
  );
}
export const money = (n: number) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(
    n,
  );
export const date = (v: string) => new Date(v).toLocaleString("es-MX");
