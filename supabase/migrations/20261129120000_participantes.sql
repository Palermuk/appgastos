-- Cada gasto guarda entre quiénes se comparte (lista de ids de persona).
-- Los gastos ya cargados se completan con lo que decía el interruptor de
-- Martín: los cinco de siempre, más Martín si estaba prendido.

alter table public.gastos add column if not exists participantes jsonb;

update public.gastos
set participantes = case
  when incluye_opcional
    then '["julian","matias-o","martin","andres","javier","matias-p"]'::jsonb
  else '["julian","matias-o","andres","javier","matias-p"]'::jsonb
end
where participantes is null;
