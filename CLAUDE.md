# gastos-viaje

App web para cargar los gastos de un viaje entre amigos y saber quién le debe
cuánto a quién. Proyecto personal y **temporal**: no es de solvr, no usa su
infra ni sus credenciales, y no hereda las reglas del monorepo.

## Estado

App construida y probada en local (29-nov-2026). Falta publicarla: está
pendiente decidir en qué cuenta va el Supabase y el hosting. Ver `README.md`.

Decidido: HTML y JS a secas sin build; datos en Supabase por REST; login con
código de dos dígitos por persona (en `src/config.js`); tres monedas (USD, ARS,
CLP) con cuentas por moneda o convertidas con un tipo de cambio que cargan
ellos; móvil primero; Martín solo entra en los gastos que lo incluyen.

## Qué tiene que hacer (primera idea, a confirmar)

- Crear un viaje y sumar a los amigos que participan.
- Cargar un gasto: quién pagó, cuánto, en qué moneda, entre quiénes se reparte.
- Ver el saldo de cada uno y la forma más corta de saldar las deudas.

## Por decidir en la primera sesión

1. Stack (framework, dónde se guardan los datos, dónde se publica).
2. Si hace falta login o alcanza con un enlace compartido por viaje.
3. Una moneda o varias, y de dónde sale el tipo de cambio.
4. Si se usa sobre todo desde el teléfono (móvil primero).

## Estructura

- `docs/` — notas y decisiones del proyecto.
- `src/` — el código de la app, cuando se elija el stack.

## Cómo se trabaja

- Español, voseo, directo, sin emojis.
- Nada de secretos en el repo: valores en `.env.local` (gitignored).
- Por ser temporal: lo más simple que funcione, sin abstraer de más.
