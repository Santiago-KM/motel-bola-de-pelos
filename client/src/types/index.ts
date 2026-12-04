export type User = {
  id_usuario: string;
  nombre: string;
  correo: string;
  rol: "cliente" | "recepcion" | "admin";
  tipo_cliente: "general" | "estudiante" | "docente";
  validado: boolean;
};
export type Room = {
  id_habitacion: number;
  nombre: string;
  descripcion: string;
  servicios: string[];
  capacidad: number;
  tarifa_hora: number;
  foto_url: string;
  condicion: string;
  activa: boolean;
};
export type Promo = {
  id_promocion: number;
  nombre: string;
  tipo: string;
  porcentaje: number;
  requisitos: string;
  min_alumnos: number;
  vigencia_inicio: string;
  vigencia_fin: string;
  activa: boolean;
};
export type Booking = {
  id_reservacion: number;
  id_habitacion: number;
  habitacion: string;
  cliente: string;
  fecha_hora_entrada: string;
  fecha_hora_salida: string;
  numero_huespedes: number;
  alumnos_acompanantes: string[];
  estado: string;
  importe_base: number;
  descuento_aplicado: number;
  total: number;
};
export type Quote = {
  importe_base: number;
  descuento_aplicado: number;
  total: number;
  horas: number;
  promocion: string | null;
};
export type Routes = {
  Home: undefined;
  Rooms: { entrada?: string; salida?: string; huespedes?: string } | undefined;
  Room: { id: number };
  Login: undefined;
  Register: undefined;
  Promotions: undefined;
  Bookings: undefined;
  BookingForm: { roomId: number; booking?: Booking };
  Admin: undefined;
  Device: undefined;
};
