# gastos-viaje

App web para cargar los gastos de un viaje entre amigos y saber quién le debe
cuánto a quién. Proyecto personal y **temporal**: no es de solvr, no usa su
infra ni sus credenciales, y no hereda las reglas del monorepo.

## Estado

Publicada el 29-nov-2026 en https://palermuk.github.io/appgastos/ (GitHub
Pages, repo público `Palermuk/appgastos`, rama `gh-pages` = carpeta `src/`).
Datos en el proyecto Supabase `gastos-viaje` (ref `ievkuapllwsfciuyzmrb`), en
una organización gratuita aparte de solvr.

Para republicar tras un cambio: commit y `git subtree push --prefix src origin gh-pages`.

Al terminar el viaje: borrar el proyecto y la organización `gastos-viaje` de
Supabase y el repo `Palermuk/appgastos`.

Decidido: HTML y JS a secas sin build; datos en Supabase por REST; login con
código de dos dígitos por persona (en `src/config.js`); tres monedas (USD, ARS,
CLP) con cuentas por moneda o convertidas con un tipo de cambio que cargan
ellos; móvil primero; Martín solo entra en los gastos que lo incluyen.

Desde el 29-nov-2026 la división está apagada a pedido: la pestaña Totales solo
muestra cuánto pagó cada uno por moneda. El cálculo sigue en `src/calculo.js` y
`pintarSaldos` (en `src/app.js`) para reactivarlo después. El interruptor de
Martín se sigue cargando para tener el dato cuando vuelva la división.

Desde el 29-nov-2026 (tarde) el interruptor de Martín se reemplazó por una
lista de los seis, todos tildados por defecto: cada gasto guarda en
`participantes` entre quiénes se comparte. `incluye_opcional` se sigue
escribiendo por compatibilidad. Hay gastos reales cargados: no borrar datos.

Desde el 14-dic-2026 la división está activa de nuevo: la pestaña Cuentas
muestra por moneda quién le paga a quién y cuánto puso y le toca a cada uno,
con opción de convertir todo a una moneda. El tipo de cambio está en la tabla
`ajustes` (1 USD = 1615 ARS, dólar oficial vendedor; 1028,38 CLP, dólar
observado; promedios del 21 al 28-nov-2026) y se edita desde la app.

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
