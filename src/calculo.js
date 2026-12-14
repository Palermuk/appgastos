// Cuentas del viaje: saldos y pagos para saldar. Sin DOM, para poder probarlo
// con node (ver test/calculo.test.mjs).
(function (global) {
  const MONEDAS = ["USD", "ARS", "CLP"];
  const DECIMALES = { USD: 2, ARS: 2, CLP: 0 };

  // "12.500" -> 12500, "12,5" -> 12.5, "1.234,56" -> 1234.56, "10.5" -> 10.5
  function parsearMonto(texto) {
    let t = String(texto || "").replace(/[\s$]/g, "");
    if (!t || /[^0-9.,]/.test(t)) return NaN;
    const punto = t.lastIndexOf(".");
    const coma = t.lastIndexOf(",");
    if (punto >= 0 && coma >= 0) {
      const dec = punto > coma ? "." : ",";
      const mil = dec === "." ? "," : ".";
      t = t.split(mil).join("").replace(dec, ".");
    } else if (punto >= 0 || coma >= 0) {
      const sep = punto >= 0 ? "." : ",";
      const partes = t.split(sep);
      const esMiles =
        partes.length > 2 || (partes[1].length === 3 && partes[0] !== "0" && partes[0] !== "");
      t = esMiles ? partes.join("") : partes.join(".");
    }
    const n = Number(t);
    return Number.isFinite(n) ? n : NaN;
  }

  // Entre quiénes se comparte: la lista guardada en el gasto. Los gastos viejos
  // sin lista usan el interruptor del que se fue antes.
  function participantes(gasto, personas, opcional) {
    if (Array.isArray(gasto.participantes)) {
      const ids = personas.map((p) => p.id).filter((id) => gasto.participantes.includes(id));
      if (ids.length) return ids;
    }
    return personas
      .map((p) => p.id)
      .filter((id) => id !== opcional || gasto.incluye_opcional);
  }

  // Devuelve { moneda: { idPersona: { pago, toca } } }: cuánto puso cada uno y
  // cuánto le corresponde de los gastos en los que participa.
  // Si destino viene, convierte todo a esa moneda con tasas { ARS, CLP } por 1 USD.
  function aportes(gastos, personas, opcional, destino, tasas) {
    const out = {};
    const t = Object.assign({ USD: 1 }, tasas || {});
    for (const g of gastos) {
      let monto = Number(g.monto);
      let moneda = g.moneda;
      if (destino) {
        monto = (monto / t[g.moneda]) * t[destino];
        moneda = destino;
      }
      if (!Number.isFinite(monto)) continue;
      const a = (out[moneda] =
        out[moneda] || Object.fromEntries(personas.map((p) => [p.id, { pago: 0, toca: 0 }])));
      if (!a[g.pagador]) continue;
      const parts = participantes(g, personas, opcional);
      a[g.pagador].pago += monto;
      for (const id of parts) a[id].toca += monto / parts.length;
    }
    return out;
  }

  // Devuelve { moneda: { idPersona: saldo } }. Saldo positivo = le deben.
  function saldos(gastos, personas, opcional, destino, tasas) {
    const out = {};
    for (const [m, a] of Object.entries(aportes(gastos, personas, opcional, destino, tasas))) {
      out[m] = Object.fromEntries(Object.entries(a).map(([id, x]) => [id, x.pago - x.toca]));
    }
    return out;
  }

  // Lista corta de pagos [{ de, a, monto }] que deja a todos en cero.
  function pagos(saldo, moneda) {
    const f = Math.pow(10, DECIMALES[moneda] ?? 2);
    const unidades = Object.entries(saldo).map(([id, v]) => ({ id, v: Math.round(v * f) }));
    // El redondeo puede dejar una unidad suelta: se la lleva el saldo más grande.
    const resto = unidades.reduce((a, x) => a + x.v, 0);
    if (resto !== 0 && unidades.length) {
      unidades.sort((a, b) => Math.abs(b.v) - Math.abs(a.v))[0].v -= resto;
    }
    const deudores = unidades.filter((x) => x.v < 0).sort((a, b) => a.v - b.v);
    const acreedores = unidades.filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
    const out = [];
    let i = 0;
    let j = 0;
    while (i < deudores.length && j < acreedores.length) {
      const m = Math.min(-deudores[i].v, acreedores[j].v);
      if (m > 0) out.push({ de: deudores[i].id, a: acreedores[j].id, monto: m / f });
      deudores[i].v += m;
      acreedores[j].v -= m;
      if (deudores[i].v === 0) i++;
      if (acreedores[j].v === 0) j++;
    }
    return out;
  }

  const api = { MONEDAS, DECIMALES, parsearMonto, participantes, aportes, saldos, pagos };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else global.Calculo = api;
})(typeof window !== "undefined" ? window : globalThis);
