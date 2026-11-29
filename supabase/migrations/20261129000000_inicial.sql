-- Tablas de gastos-viaje. App temporal: acceso abierto con la clave pública,
-- sin usuarios. El "login" de dos dígitos vive en el frontend.

create table if not exists public.gastos (
  id uuid primary key,
  descripcion text not null,
  monto numeric(14, 2) not null check (monto > 0),
  moneda text not null check (moneda in ('USD', 'ARS', 'CLP')),
  fecha date not null,
  pagador text not null,
  incluye_opcional boolean not null default false,
  comentario text not null default '',
  creado_por text not null,
  creado_en timestamptz not null default now()
);

create table if not exists public.ajustes (
  id int primary key check (id = 1),
  tasas jsonb not null default '{}'
);

alter table public.gastos enable row level security;
alter table public.ajustes enable row level security;

create policy "abierto" on public.gastos for all to anon using (true) with check (true);
create policy "abierto" on public.ajustes for all to anon using (true) with check (true);

grant select, insert, update, delete on public.gastos, public.ajustes to anon;
