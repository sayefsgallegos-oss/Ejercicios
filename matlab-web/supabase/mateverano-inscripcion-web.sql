-- =====================================================================
-- MATEVERANO · INSCRIPCIÓN AUTOMÁTICA DESDE LA WEB (con Mercado Pago)
-- ---------------------------------------------------------------------
-- Se ejecuta UNA vez en el SQL Editor de Supabase de la PLATAFORMA
-- (el mismo proyecto que usa la plataforma interna).
-- No modifica ni borra datos existentes: solo agrega columnas, una tabla
-- y funciones nuevas. Se puede volver a ejecutar sin problema.
-- =====================================================================

-- 1) Precio y visibilidad en la web de cada taller ---------------------
alter table public.talleres add column if not exists precio     numeric(8,2) check (precio is null or precio > 0);
alter table public.talleres add column if not exists visible_web boolean not null default true;

comment on column public.talleres.precio      is 'Precio en soles para la inscripción web. Vacío = no se vende en la web.';
comment on column public.talleres.visible_web is 'false = el grupo no aparece en la web aunque esté Abierto.';

-- Ejemplo para poner precio por tipo de taller (cambiar los montos y ejecutar):
-- update public.talleres t set precio = 350 from public.taller_tipos tt where tt.id = t.tipo_id and tt.nombre = 'Mateverano'   and t.fecha_inicio = date '2027-01-04';
-- update public.talleres t set precio = 180 from public.taller_tipos tt where tt.id = t.tipo_id and tt.nombre <> 'Mateverano'  and t.fecha_inicio = date '2027-01-04';


-- 2) Inscripciones que llegan desde la web -----------------------------
--    Mientras la familia paga, la fila queda "separado" 15 minutos y
--    ocupa el cupo. Al confirmarse el pago pasa a "pagado" y se crea la
--    inscripción real en talleres_inscripciones.
create table if not exists public.inscripciones_web (
  id              uuid primary key default gen_random_uuid(),
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now(),
  taller_id       integer not null references public.talleres(id),
  estado          text not null default 'separado'
                  check (estado in ('separado','pagado','vencido','sin_cupo','ya_inscrito','reembolsado')),
  vence_en        timestamptz not null,
  monto           numeric(8,2) not null check (monto > 0),
  alumno_nombre   text not null check (char_length(alumno_nombre) between 3 and 120),
  nivel           text not null check (nivel in ('Primaria','Secundaria')),
  grado           text not null check (grado ~ '^[1-6]$'),
  apoderado       text not null check (char_length(apoderado) between 3 and 120),
  telefono        text not null check (char_length(telefono) between 6 and 20),
  email           text not null check (char_length(email) between 5 and 160),
  mp_preferencia  text,
  mp_pago         text unique,
  mp_detalle      jsonb,
  alumno_id       integer references public.alumnos(id),
  inscripcion_id  integer references public.talleres_inscripciones(id),
  origen          text not null default 'web'
);
create index if not exists idx_insc_web_taller on public.inscripciones_web (taller_id, estado, vence_en);

-- Solo el servidor (clave de servicio) puede leer o escribir: sin políticas.
alter table public.inscripciones_web enable row level security;


-- 3) Talleres que se muestran en la web, con cupos libres ---------------
--    cupos libres = cupo_maximo - inscritos - cupos separados vigentes
create or replace function public.talleres_web()
returns table (
  id integer, tipo text, nombre text, niveles_grados text, nivel_taller text, grados_taller text[],
  dias_semana text[], hora text, cantidad_clases integer, fecha_inicio date, fecha_fin_estimada date,
  precio numeric, cupos_libres integer
)
language sql stable security definer set search_path = public as $$
  select t.id, tt.nombre, t.nombre, t.niveles_grados, t.nivel_taller, t.grados_taller,
         t.dias_semana, t.hora, t.cantidad_clases, t.fecha_inicio, t.fecha_fin_estimada, t.precio,
         greatest(0, t.cupo_maximo
           - (select count(*) from talleres_inscripciones i where i.taller_id = t.id)
           - (select count(*) from inscripciones_web w where w.taller_id = t.id and w.estado = 'separado' and w.vence_en > now())
         )::int
    from talleres t
    left join taller_tipos tt on tt.id = t.tipo_id
   where t.estado = 'Abierto'
     and t.visible_web
     and t.precio is not null
     and t.fecha_inicio >= current_date - 7          -- se puede inscribir hasta una semana después de empezar
   order by tt.orden nulls last, tt.nombre, t.nivel_taller, t.grados_taller, t.hora;
$$;


-- 4) Separar un cupo (15 minutos) ---------------------------------------
--    Bloquea la fila del taller: si dos familias van por el último cupo
--    al mismo tiempo, la segunda recibe SIN_CUPO antes de pagar.
create or replace function public.separar_cupo_web(p jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  t talleres%rowtype;
  ocupados int;
  nuevo uuid;
begin
  select * into t from talleres where id = (p->>'taller_id')::int for update;
  if not found or t.estado <> 'Abierto' or not t.visible_web or t.precio is null then
    return jsonb_build_object('ok', false, 'motivo', 'NO_DISPONIBLE');
  end if;

  update inscripciones_web set estado = 'vencido', actualizado_en = now()
   where taller_id = t.id and estado = 'separado' and vence_en <= now();

  -- Una misma familia no puede tener más de 3 cupos apartados a la vez
  if (select count(*) from inscripciones_web
       where estado = 'separado' and vence_en > now()
         and (email = lower(trim(p->>'email'))
              or regexp_replace(telefono, '\D', '', 'g') = regexp_replace(p->>'telefono', '\D', '', 'g'))) >= 3 then
    return jsonb_build_object('ok', false, 'motivo', 'DEMASIADOS');
  end if;

  select (select count(*) from talleres_inscripciones i where i.taller_id = t.id)
       + (select count(*) from inscripciones_web w where w.taller_id = t.id and w.estado = 'separado')
    into ocupados;
  if ocupados >= t.cupo_maximo then
    return jsonb_build_object('ok', false, 'motivo', 'SIN_CUPO');
  end if;

  insert into inscripciones_web (taller_id, vence_en, monto, alumno_nombre, nivel, grado, apoderado, telefono, email)
  values (t.id, now() + interval '15 minutes', t.precio,
          trim(p->>'alumno_nombre'), p->>'nivel', p->>'grado',
          trim(p->>'apoderado'), trim(p->>'telefono'), lower(trim(p->>'email')))
  returning id into nuevo;

  return jsonb_build_object('ok', true, 'id', nuevo, 'monto', t.precio, 'vence_en', now() + interval '15 minutes',
                            'taller', coalesce(t.nombre, '') || ' · ' || array_to_string(t.dias_semana, ' y ') || ' ' || t.hora);
end $$;


-- 5) Confirmar el pago e inscribir -------------------------------------
--    La llama el servidor cuando Mercado Pago aprueba el pago.
--    Es segura de repetir: si ya se inscribió, devuelve lo mismo.
create or replace function public.confirmar_inscripcion_web(p_id uuid, p_pago text, p_monto numeric, p_detalle jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  w inscripciones_web%rowtype;
  t talleres%rowtype;
  ocupados int;
  v_alumno int;
  v_insc int;
begin
  select * into w from inscripciones_web where id = p_id for update;
  if not found then return jsonb_build_object('ok', false, 'motivo', 'NO_EXISTE'); end if;
  if w.estado = 'pagado' then return jsonb_build_object('ok', true, 'repetido', true, 'inscripcion_id', w.inscripcion_id); end if;
  if w.estado in ('sin_cupo','ya_inscrito','reembolsado') then return jsonb_build_object('ok', false, 'motivo', upper(w.estado), 'repetido', true); end if;
  if p_monto < w.monto then
    return jsonb_build_object('ok', false, 'motivo', 'MONTO_DISTINTO');
  end if;

  select * into t from talleres where id = w.taller_id for update;

  -- ¿Sigue habiendo lugar? (su propio cupo separado no cuenta en contra)
  select (select count(*) from talleres_inscripciones i where i.taller_id = t.id)
       + (select count(*) from inscripciones_web x where x.taller_id = t.id and x.estado = 'separado' and x.vence_en > now() and x.id <> w.id)
    into ocupados;
  if t.estado = 'Cerrado' or ocupados >= t.cupo_maximo then
    update inscripciones_web set estado = 'sin_cupo', mp_pago = p_pago, mp_detalle = p_detalle, actualizado_en = now() where id = w.id;
    return jsonb_build_object('ok', false, 'motivo', 'SIN_CUPO');
  end if;

  -- Alumno: se reutiliza si ya existe con el mismo nombre y el mismo correo o celular del apoderado
  select a.id into v_alumno from alumnos a
   where lower(trim(a.nombre)) = lower(w.alumno_nombre)
     and (lower(trim(coalesce(a.email, ''))) = w.email
          or regexp_replace(coalesce(a.telefono, ''), '\D', '', 'g') = regexp_replace(w.telefono, '\D', '', 'g'))
   order by a.id limit 1;

  if v_alumno is null then
    insert into alumnos (nombre, nivel, grado, nombre_ppff, telefono, email, canal_llegada, estado)
    values (w.alumno_nombre, w.nivel, w.grado, w.apoderado, w.telefono, w.email, 'Web (Mateverano)', 'Activo')
    returning id into v_alumno;
  end if;

  if exists (select 1 from talleres_inscripciones where taller_id = t.id and alumno_id = v_alumno) then
    update inscripciones_web set estado = 'ya_inscrito', alumno_id = v_alumno, mp_pago = p_pago, mp_detalle = p_detalle, actualizado_en = now() where id = w.id;
    return jsonb_build_object('ok', false, 'motivo', 'YA_INSCRITO');
  end if;

  insert into talleres_inscripciones (taller_id, alumno_id) values (t.id, v_alumno) returning id into v_insc;
  -- El trigger inscripciones_estado_taller pasa el taller a "Lleno" si corresponde.

  update inscripciones_web
     set estado = 'pagado', alumno_id = v_alumno, inscripcion_id = v_insc, mp_pago = p_pago, mp_detalle = p_detalle, actualizado_en = now()
   where id = w.id;

  -- Aviso en la campana de Académica (no detiene la inscripción si falla)
  begin
    insert into notificaciones (area_destino, mensaje)
    values ('academica', '🎓 *Inscripción web pagada*' || chr(10) ||
            'Alumno: ' || w.alumno_nombre || ' (' || w.grado || '° ' || w.nivel || ')' || chr(10) ||
            'Taller: ' || t.nombre || ' · ' || array_to_string(t.dias_semana, ' y ') || ' ' || t.hora || chr(10) ||
            'Apoderado: ' || w.apoderado || ' · ' || w.telefono || chr(10) ||
            'Pagó S/ ' || w.monto || ' (Mercado Pago ' || p_pago || ')');
  exception when others then
    raise warning 'No se pudo crear la notificación: %', sqlerrm;
  end;

  return jsonb_build_object('ok', true, 'inscripcion_id', v_insc, 'alumno_id', v_alumno);
end $$;


-- 6) Estado para la pantalla de resultado ------------------------------
create or replace function public.estado_inscripcion_web(p_id uuid)
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'estado', case when w.estado = 'separado' and w.vence_en <= now() then 'vencido' else w.estado end,
    'alumno', split_part(w.alumno_nombre, ' ', 1),
    'monto', w.monto,
    'taller', t.nombre,
    'dias', array_to_string(t.dias_semana, ' y '),
    'hora', t.hora,
    'inicio', to_char(t.fecha_inicio, 'DD/MM/YYYY'),
    'clases', t.cantidad_clases,
    'pedido', left(w.id::text, 8)
  )
  from inscripciones_web w join talleres t on t.id = w.taller_id
  where w.id = p_id;
$$;

-- Las funciones solo las puede llamar el servidor (clave de servicio)
revoke all on function public.talleres_web()                                     from public, anon, authenticated;
revoke all on function public.separar_cupo_web(jsonb)                            from public, anon, authenticated;
revoke all on function public.confirmar_inscripcion_web(uuid, text, numeric, jsonb) from public, anon, authenticated;
revoke all on function public.estado_inscripcion_web(uuid)                       from public, anon, authenticated;
grant execute on function public.talleres_web()                                     to service_role;
grant execute on function public.separar_cupo_web(jsonb)                            to service_role;
grant execute on function public.confirmar_inscripcion_web(uuid, text, numeric, jsonb) to service_role;
grant execute on function public.estado_inscripcion_web(uuid)                       to service_role;
