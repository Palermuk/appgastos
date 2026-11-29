# gastos-viaje

App web para cargar los gastos de un viaje entre amigos y repartirlos.

Proyecto temporal. El contexto está en `CLAUDE.md`.

## Qué hay

- `src/index.html`, `src/estilos.css`, `src/app.js` — la app (HTML y JS a secas, sin build).
- `src/calculo.js` — las cuentas: reparto, saldos y pagos para saldar.
- `src/config.js` — los seis nombres con su código de dos dígitos y la conexión a Supabase.
- `supabase/migrations/` — las dos tablas (`gastos`, `ajustes`).
- `test/` — pruebas de las cuentas.

## Probar en local

```bash
python3 -m http.server 4319 --directory src
```

Con `supabaseUrl` vacío en `src/config.js` corre en modo local: los gastos se
guardan solo en ese navegador.

```bash
node --test test/calculo.test.mjs
```

## Publicar

1. Crear un proyecto de Supabase y correr la migración de `supabase/migrations/`.
2. Poner la URL y la clave pública (anon / publishable) en `src/config.js`.
3. Subir la carpeta `src/` a cualquier hosting estático.

## Al terminar el viaje

Borrar el proyecto de Supabase y despublicar el sitio.
