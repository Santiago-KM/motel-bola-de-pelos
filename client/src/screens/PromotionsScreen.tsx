import { Text } from "react-native";
import { Page, Card, Loading, ErrorText, Button } from "../components/ui";
import { useResource } from "../hooks/useResource";
import { Promo } from "../types";
import { styles as s } from "../theme";
export function PromotionsScreen() {
  const { data, loading, error, reload } = useResource<Promo[]>("/promociones");
  return (
    <Page>
      <Text style={s.title}>Beneficios para tu estancia</Text>
      <Text style={s.muted}>
        Aplicamos automáticamente la mejor promoción disponible. Los descuentos
        no se acumulan.
      </Text>
      <ErrorText message={error} />
      {loading ? (
        <Loading />
      ) : (
        data?.map((p) => (
          <Card key={p.id_promocion}>
            <Text style={s.badge}>{p.porcentaje}% de descuento</Text>
            <Text style={s.subtitle}>{p.nombre}</Text>
            <Text style={s.text}>{p.requisitos}</Text>
            <Text style={s.muted}>
              Vigente hasta{" "}
              {new Date(p.vigencia_fin).toLocaleDateString("es-MX")}
            </Text>
          </Card>
        ))
      )}
      {data?.length === 0 && (
        <Text style={s.text}>No hay promociones vigentes.</Text>
      )}
      <Button
        title="Actualizar promociones"
        secondary
        onPress={() => void reload()}
      />
    </Page>
  );
}
