create or replace function public.motel_api(actor uuid,operation text,payload jsonb default '{}') returns jsonb language plpgsql security invoker set search_path='' as $$
#variable_conflict use_column
declare u public.usuarios;r public.reservaciones;h public.habitaciones;result jsonb;q jsonb;rid integer;hid integer;customer uuid;st text;n integer;start_at timestamptz;end_at timestamptz;verified boolean;
begin
 if operation='health' then return jsonb_build_object('ok',true,'database','Supabase PostgreSQL','server_time',now());end if;
 if operation='auth_limit' then
  delete from motel_private.auth_attempts where window_start<now()-interval '1 day';
  insert into motel_private.auth_attempts(key) values(payload->>'key') on conflict(key) do update set
  attempts=case when motel_private.auth_attempts.window_start<now()-interval '15 minutes' then 1 else motel_private.auth_attempts.attempts+1 end,
  window_start=case when motel_private.auth_attempts.window_start<now()-interval '15 minutes' then now() else motel_private.auth_attempts.window_start end returning attempts into n;
  return jsonb_build_object('allowed',n<=30);
 end if;
 if operation='rooms' then select coalesce(jsonb_agg(to_jsonb(t)),'[]') into result from(select * from public.habitaciones where activa and capacidad>=coalesce((payload->>'huespedes')::integer,1) order by tarifa_hora)t;return result;end if;
 if operation='room' then select to_jsonb(t) into result from public.habitaciones t where id_habitacion=(payload->>'id')::integer and activa;if result is null then raise exception 'Habitación no encontrada' using errcode='P0002';end if;return result;end if;
 if operation='available' then
  start_at=(payload->>'entrada')::timestamptz;end_at=(payload->>'salida')::timestamptz;
  if end_at<=start_at then raise exception 'Periodo inválido' using errcode='22023';end if;
  select coalesce(jsonb_agg(to_jsonb(t)),'[]') into result from(select * from public.habitaciones h where h.activa and h.condicion='disponible' and h.capacidad>=(payload->>'huespedes')::integer and not exists(select 1 from public.reservaciones r where r.id_habitacion=h.id_habitacion and r.estado in('pendiente','confirmada','en_curso') and r.fecha_hora_entrada<end_at and r.fecha_hora_salida>start_at) order by tarifa_hora)t;return result;
 end if;
 if operation='promos' then select coalesce(jsonb_agg(to_jsonb(t)),'[]') into result from public.promociones t where activa and now() between vigencia_inicio and vigencia_fin;return result;end if;
 if operation='server_view' then return jsonb_build_object('titulo','Disponibilidad desde el servidor','descripcion','Vista construida por Supabase PostgreSQL y entregada por Edge Functions.','generada_en',now(),'habitaciones_activas',(select count(*) from public.habitaciones where activa),'habitaciones_disponibles',(select count(*) from public.habitaciones where activa and condicion='disponible'));end if;
 select * into u from public.usuarios where id_usuario=actor;
 if u.id_usuario is null then raise exception 'Inicia sesión para continuar' using errcode='42501';end if;
 if operation='me' then return to_jsonb(u);end if;
 if operation in('users','summary','all_rooms','condition','validate_user') and u.rol not in('admin','recepcion') then raise exception 'Acceso exclusivo del personal' using errcode='42501';end if;
 if operation in('all_promos','save_room','delete_room','save_promo','delete_promo','delete_booking','role') and u.rol<>'admin' then raise exception 'Acceso exclusivo de administración' using errcode='42501';end if;
 if operation='all_rooms' then select coalesce(jsonb_agg(to_jsonb(t) order by id_habitacion),'[]') into result from public.habitaciones t;return result;end if;
 if operation='all_promos' then select coalesce(jsonb_agg(to_jsonb(t) order by id_promocion),'[]') into result from public.promociones t;return result;end if;
 if operation='users' then select coalesce(jsonb_agg(to_jsonb(t) order by nombre),'[]') into result from public.usuarios t;return result;end if;
 if operation='bookings' then select coalesce(jsonb_agg(to_jsonb(t) order by fecha_hora_entrada desc),'[]') into result from(select r.*,h.nombre as habitacion,c.nombre as cliente from public.reservaciones r join public.habitaciones h using(id_habitacion) join public.usuarios c on c.id_usuario=r.id_cliente where u.rol<>'cliente' or r.id_cliente=actor)t;return result;end if;
 if operation in('booking','delete_booking','state') or(operation='save_booking' and payload?'id') then
  select * into r from public.reservaciones where id_reservacion=(payload->>'id')::integer for update;
  if not found then raise exception 'Reservación no encontrada' using errcode='P0002';end if;
  if u.rol='cliente' and r.id_cliente<>actor then raise exception 'Esta reservación no te pertenece' using errcode='42501';end if;
 end if;
 if operation='booking' then return to_jsonb(r);end if;
 if operation='quote' then
  customer=actor;
  if payload?'id_reservacion' then select * into r from public.reservaciones where id_reservacion=(payload->>'id_reservacion')::integer;if not found then raise exception 'Reservación no encontrada' using errcode='P0002';end if;if u.rol='cliente' and r.id_cliente<>actor then raise exception 'Esta reservación no te pertenece' using errcode='42501';end if;customer=r.id_cliente;end if;
  return public.motel_quote(customer,payload);
 end if;
 if operation='save_booking' then
  if r.id_reservacion is not null and r.estado not in('pendiente','confirmada') then raise exception 'No puedes editar esta reservación' using errcode='23P01';end if;
  hid=(payload->>'id_habitacion')::integer;start_at=(payload->>'fecha_hora_entrada')::timestamptz;end_at=(payload->>'fecha_hora_salida')::timestamptz;
  select * into h from public.habitaciones where id_habitacion=hid for update;
  if not found or not h.activa or h.condicion<>'disponible' then raise exception 'Habitación no disponible' using errcode='23P01';end if;
  if start_at<=now() then raise exception 'La entrada debe ser futura' using errcode='22023';end if;
  if exists(select 1 from public.reservaciones t where t.id_habitacion=hid and t.id_reservacion<>coalesce(r.id_reservacion,0) and t.estado in('pendiente','confirmada','en_curso') and t.fecha_hora_entrada<end_at and t.fecha_hora_salida>start_at) then raise exception 'El horario ya está reservado' using errcode='23P01';end if;
  customer=coalesce(r.id_cliente,actor);q=public.motel_quote(customer,payload);
  if r.id_reservacion is null then insert into public.reservaciones(id_cliente,id_habitacion,fecha_hora_entrada,fecha_hora_salida,numero_huespedes,alumnos_acompanantes,id_promocion,importe_base,descuento_aplicado,total) values(customer,hid,start_at,end_at,(payload->>'numero_huespedes')::integer,coalesce(payload->'alumnos_acompanantes','[]'),(q->>'id_promocion')::integer,(q->>'importe_base')::numeric,(q->>'descuento_aplicado')::numeric,(q->>'total')::numeric) returning id_reservacion into rid;
  else update public.reservaciones set id_habitacion=hid,fecha_hora_entrada=start_at,fecha_hora_salida=end_at,numero_huespedes=(payload->>'numero_huespedes')::integer,alumnos_acompanantes=coalesce(payload->'alumnos_acompanantes','[]'),id_promocion=(q->>'id_promocion')::integer,importe_base=(q->>'importe_base')::numeric,descuento_aplicado=(q->>'descuento_aplicado')::numeric,total=(q->>'total')::numeric,alumnos_verificados=false where id_reservacion=r.id_reservacion returning id_reservacion into rid;end if;
  return q||jsonb_build_object('id_reservacion',rid);
 end if;
 if operation='delete_booking' then if r.estado='en_curso' then raise exception 'Registra la salida antes de eliminar' using errcode='23P01';end if;delete from public.reservaciones where id_reservacion=r.id_reservacion;return jsonb_build_object('ok',true);end if;
 if operation='state' then
  st=payload->>'estado';verified=coalesce((payload->>'alumnos_verificados')::boolean,false);
  if u.rol='cliente' and st<>'cancelada' then raise exception 'Solo el personal puede realizar esta acción' using errcode='42501';end if;
  if not ((r.estado='pendiente' and st in('confirmada','cancelada'))or(r.estado='confirmada' and st in('en_curso','cancelada'))or(r.estado='en_curso' and st='finalizada')) then raise exception 'Cambio de estado no permitido' using errcode='23P01';end if;
  select * into h from public.habitaciones where id_habitacion=r.id_habitacion for update;
  if st in('confirmada','en_curso') then
   if not h.activa or h.condicion<>'disponible' then raise exception 'La habitación no está disponible' using errcode='23P01';end if;
   if r.fecha_hora_salida<=now() then raise exception 'La reservación ya venció' using errcode='23P01';end if;
   if exists(select 1 from public.reservaciones t where t.id_habitacion=r.id_habitacion and t.id_reservacion<>r.id_reservacion and t.estado in('pendiente','confirmada','en_curso') and t.fecha_hora_entrada<r.fecha_hora_salida and t.fecha_hora_salida>r.fecha_hora_entrada) then raise exception 'Hay un traslape de horarios' using errcode='23P01';end if;
   if exists(select 1 from public.promociones where id_promocion=r.id_promocion and tipo='grupo_docente_alumnos') and not verified and not r.alumnos_verificados then raise exception 'Verifica los alumnos acompañantes antes de confirmar' using errcode='22023';end if;
  end if;
  update public.reservaciones set estado=st,alumnos_verificados=(r.alumnos_verificados or verified) where id_reservacion=r.id_reservacion;
  if st='en_curso' then update public.habitaciones set condicion='ocupada' where id_habitacion=r.id_habitacion;end if;
  if st='finalizada' then update public.habitaciones set condicion='limpieza' where id_habitacion=r.id_habitacion;end if;
  return jsonb_build_object('estado',st);
 end if;
 if operation='condition' then
  select * into h from public.habitaciones where id_habitacion=(payload->>'id')::integer for update;
  if not found then raise exception 'Habitación no encontrada' using errcode='P0002';end if;
  if exists(select 1 from public.reservaciones where id_habitacion=h.id_habitacion and estado='en_curso') then raise exception 'Registra la salida antes de cambiar la condición' using errcode='23P01';end if;
  update public.habitaciones set condicion=payload->>'condicion' where id_habitacion=h.id_habitacion;return jsonb_build_object('ok',true);
 end if;
 if operation='save_room' then
  if payload?'id' then
   select * into h from public.habitaciones where id_habitacion=(payload->>'id')::integer for update;if not found then raise exception 'Habitación no encontrada' using errcode='P0002';end if;
   if exists(select 1 from public.reservaciones where id_habitacion=h.id_habitacion and estado='en_curso') and payload->>'condicion'<>'ocupada' then raise exception 'Registra la salida antes de cambiar la condición' using errcode='23P01';end if;
   update public.habitaciones set nombre=payload->>'nombre',descripcion=payload->>'descripcion',servicios=payload->'servicios',capacidad=(payload->>'capacidad')::integer,tarifa_hora=(payload->>'tarifa_hora')::numeric,foto_url=payload->>'foto_url',condicion=payload->>'condicion',activa=(payload->>'activa')::boolean where id_habitacion=h.id_habitacion;rid=h.id_habitacion;
  else insert into public.habitaciones(nombre,descripcion,servicios,capacidad,tarifa_hora,foto_url,condicion,activa) values(payload->>'nombre',payload->>'descripcion',payload->'servicios',(payload->>'capacidad')::integer,(payload->>'tarifa_hora')::numeric,payload->>'foto_url',payload->>'condicion',(payload->>'activa')::boolean) returning id_habitacion into rid;end if;return jsonb_build_object('id_habitacion',rid);
 end if;
 if operation='delete_room' then update public.habitaciones set activa=false where id_habitacion=(payload->>'id')::integer;return jsonb_build_object('ok',true);end if;
 if operation='save_promo' then
  if payload?'id' then update public.promociones set nombre=payload->>'nombre',tipo=payload->>'tipo',porcentaje=(payload->>'porcentaje')::numeric,requisitos=payload->>'requisitos',min_alumnos=(payload->>'min_alumnos')::integer,vigencia_inicio=(payload->>'vigencia_inicio')::timestamptz,vigencia_fin=(payload->>'vigencia_fin')::timestamptz,activa=(payload->>'activa')::boolean where id_promocion=(payload->>'id')::integer returning id_promocion into rid;if rid is null then raise exception 'Promoción no encontrada' using errcode='P0002';end if;
  else insert into public.promociones(nombre,tipo,porcentaje,requisitos,min_alumnos,vigencia_inicio,vigencia_fin,activa) values(payload->>'nombre',payload->>'tipo',(payload->>'porcentaje')::numeric,payload->>'requisitos',(payload->>'min_alumnos')::integer,(payload->>'vigencia_inicio')::timestamptz,(payload->>'vigencia_fin')::timestamptz,(payload->>'activa')::boolean) returning id_promocion into rid;end if;return jsonb_build_object('id_promocion',rid);
 end if;
 if operation='delete_promo' then update public.promociones set activa=false where id_promocion=(payload->>'id')::integer;return jsonb_build_object('ok',true);end if;
 if operation='validate_user' then update public.usuarios set validado=(payload->>'validado')::boolean where id_usuario=(payload->>'id')::uuid and tipo_cliente in('estudiante','docente');if not found then raise exception 'Estudiante o docente no encontrado' using errcode='P0002';end if;return jsonb_build_object('ok',true);end if;
 if operation='role' then if actor=(payload->>'id')::uuid then raise exception 'No puedes cambiar tu propio rol' using errcode='22023';end if;update public.usuarios set rol=payload->>'rol' where id_usuario=(payload->>'id')::uuid;return jsonb_build_object('ok',true);end if;
 if operation='summary' then return jsonb_build_object(
 'estados',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from(select estado,count(*) as cantidad from public.reservaciones group by estado)t),
 'ocupacion',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from(select condicion,count(*) as cantidad from public.habitaciones where activa group by condicion)t),
 'entradas',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from(select r.*,h.nombre as habitacion,c.nombre as cliente from public.reservaciones r join public.habitaciones h using(id_habitacion) join public.usuarios c on c.id_usuario=r.id_cliente where (fecha_hora_entrada at time zone 'America/Mexico_City')::date=(now() at time zone 'America/Mexico_City')::date)t));end if;
 raise exception 'Operación desconocida' using errcode='22023';
end;$$;
revoke all on function public.motel_api(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.motel_api(uuid,text,jsonb) to service_role;