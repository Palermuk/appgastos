// node --test test/
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { parsearMonto, saldos, pagos } = createRequire(import.meta.url)("../src/calculo.js");

const P = ["julian", "matias-o", "martin", "andres", "javier", "matias-p"].map((id) => ({ id }));
const g = (pagador, monto, moneda = "USD", incluye_opcional = false) => ({ pagador, monto, moneda, incluye_opcional });
const suma = (o) => Object.values(o).reduce((a, b) => a + b, 0);

test("parsearMonto entiende miles y decimales", () => {
  assert.equal(parsearMonto("12.500"), 12500);
  assert.equal(parsearMonto("12,5"), 12.5);
  assert.equal(parsearMonto("1.234,56"), 1234.56);
  assert.equal(parsearMonto("1,234.56"), 1234.56);
  assert.equal(parsearMonto("10.5"), 10.5);
  assert.equal(parsearMonto("1.250.000"), 1250000);
  assert.equal(parsearMonto("0,500"), 0.5);
  assert.equal(parsearMonto("$ 300"), 300);
  assert.ok(Number.isNaN(parsearMonto("abc")));
  assert.ok(Number.isNaN(parsearMonto("")));
});

test("sin Martín se reparte entre 5 y Martín queda en cero", () => {
  const s = saldos([g("julian", 100)], P, "martin").USD;
  assert.equal(s.julian, 80);
  assert.equal(s.martin, 0);
  assert.equal(s.andres, -20);
  assert.ok(Math.abs(suma(s)) < 1e-9);
});

test("con Martín se reparte entre 6", () => {
  const s = saldos([g("julian", 120, "USD", true)], P, "martin").USD;
  assert.equal(s.julian, 100);
  assert.equal(s.martin, -20);
});

test("si paga Martín y no está incluido, le deben todo", () => {
  const s = saldos([g("martin", 100)], P, "martin").USD;
  assert.equal(s.martin, 100);
  assert.equal(s.julian, -20);
});

test("cada moneda va por separado", () => {
  const s = saldos([g("julian", 100, "USD"), g("andres", 50000, "CLP")], P, "martin");
  assert.deepEqual(Object.keys(s).sort(), ["CLP", "USD"]);
  assert.equal(s.CLP.andres, 40000);
});

test("convertir todo a una moneda usa las tasas por dólar", () => {
  const tasas = { ARS: 1000, CLP: 500 };
  const s = saldos([g("julian", 100, "USD"), g("andres", 50000, "CLP")], P, "martin", "ARS", tasas);
  assert.deepEqual(Object.keys(s), ["ARS"]);
  // 100 USD = 100.000 ARS; 50.000 CLP = 100 USD = 100.000 ARS. Cada uno pone 40.000.
  assert.equal(s.ARS.julian, 60000);
  assert.equal(s.ARS.andres, 60000);
  assert.equal(s.ARS.javier, -40000);
});

test("los pagos dejan a todos en cero y son pocos", () => {
  const lista = [g("julian", 100), g("andres", 33.33, "USD", true), g("matias-p", 250), g("martin", 10)];
  const s = saldos(lista, P, "martin").USD;
  const pg = pagos(s, "USD");
  assert.ok(pg.length <= P.length - 1);
  const fin = { ...s };
  for (const p of pg) {
    assert.ok(p.monto > 0);
    fin[p.de] += p.monto;
    fin[p.a] -= p.monto;
  }
  for (const v of Object.values(fin)) assert.ok(Math.abs(v) < 0.02, `quedó ${v}`);
});

test("CLP se salda sin decimales", () => {
  const pg = pagos(saldos([g("julian", 10000, "CLP", true)], P, "martin").CLP, "CLP");
  for (const p of pg) assert.equal(p.monto, Math.round(p.monto));
  assert.ok(Math.abs(pg.reduce((a, p) => a + p.monto, 0) - 8333.33) < 2);
});

test("sin gastos no hay pagos", () => {
  assert.deepEqual(saldos([], P, "martin"), {});
  assert.deepEqual(pagos({ a: 0, b: 0 }, "USD"), []);
});

test("la lista de participantes del gasto manda sobre el interruptor", () => {
  const s = saldos([{ ...g("julian", 90), participantes: ["julian", "martin", "andres"] }], P, "martin").USD;
  assert.equal(s.julian, 60);
  assert.equal(s.martin, -30);
  assert.equal(s.andres, -30);
  assert.equal(s.javier, 0);
});

test("aportes separa lo que puso de lo que le toca", () => {
  const { aportes } = createRequire(import.meta.url)("../src/calculo.js");
  const a = aportes(
    [{ ...g("julian", 90), participantes: ["julian", "martin", "andres"] }, { ...g("andres", 30), participantes: ["andres"] }],
    P,
    "martin"
  ).USD;
  assert.deepEqual(a.julian, { pago: 90, toca: 30 });
  assert.deepEqual(a.andres, { pago: 30, toca: 60 });
  assert.deepEqual(a.javier, { pago: 0, toca: 0 });
});
