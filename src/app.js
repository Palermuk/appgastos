(function () {
  const { personas, opcional, supabaseUrl, supabaseKey } = window.CONFIG;
  const { MONEDAS, DECIMALES, parsearMonto, participantes, saldos, pagos } = window.Calculo;
  const $ = (id) => document.getElementById(id);
  const nombre = (id) => (personas.find((p) => p.id === id) || { nombre: id }).nombre;
  const pila = (id) => nombre(id).split(" ")[0];
  const corto = (id) => {
    const n = nombre(id).split(" ");
    return n.length > 1 ? `${n[0]} ${n[1][0]}.` : n[0];
  };
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const plata = (n, moneda) =>
    `${moneda} ${Number(n).toLocaleString("es-AR", {
      minimumFractionDigits: Number.isInteger(Math.round(Number(n) * 100) / 100) ? 0 : DECIMALES[moneda],
      maximumFractionDigits: DECIMALES[moneda],
    })}`;
  const hoy = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  // ---------- Datos: Supabase si está configurado, si no este navegador ----------
  const remoto = Boolean(supabaseUrl && supabaseKey);

  async function rest(ruta, opciones = {}) {
    const r = await fetch(`${supabaseUrl}/rest/v1/${ruta}`, {
      ...opciones,
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        "Content-Type": "application/json",
        ...(opciones.headers || {}),
      },
    });
    if (!r.ok) throw new Error(`Error ${r.status}: ${await r.text()}`);
    return r.status === 204 ? null : r.json().catch(() => null);
  }
  const leerLocal = (k, def) => {
    try {
      return JSON.parse(localStorage.getItem(k)) ?? def;
    } catch {
      return def;
    }
  };

  const datos = remoto
    ? {
        gastos: () => rest("gastos?select=*"),
        guardar: (g) =>
          rest("gastos?on_conflict=id", {
            method: "POST",
            headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
            body: JSON.stringify(g),
          }),
        borrar: (id) => rest(`gastos?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }),
        tasas: async () => ((await rest("ajustes?id=eq.1&select=tasas"))[0] || {}).tasas || {},
        guardarTasas: (tasas) =>
          rest("ajustes?on_conflict=id", {
            method: "POST",
            headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
            body: JSON.stringify({ id: 1, tasas }),
          }),
      }
    : {
        gastos: async () => leerLocal("gv-gastos", []),
        guardar: async (g) => {
          const l = leerLocal("gv-gastos", []).filter((x) => x.id !== g.id);
          localStorage.setItem("gv-gastos", JSON.stringify([...l, g]));
        },
        borrar: async (id) =>
          localStorage.setItem("gv-gastos", JSON.stringify(leerLocal("gv-gastos", []).filter((x) => x.id !== id))),
        tasas: async () => leerLocal("gv-tasas", {}),
        guardarTasas: async (t) => localStorage.setItem("gv-tasas", JSON.stringify(t)),
      };

  // ---------- Estado ----------
  let yo = null;
  let gastos = [];
  let tasas = {};
  let tab = "gastos";
  let verEn = localStorage.getItem("gv-ver-en") || "";
  let editando = null;

  // ---------- Login ----------
  let codigo = "";
  function pintarCodigo() {
    [0, 1].forEach((i) => {
      $(`d${i}`).textContent = codigo[i] ? "•" : "";
      $(`d${i}`).classList.toggle("lleno", Boolean(codigo[i]));
    });
  }
  function tecla(t) {
    $("login-error").textContent = "";
    if (t === "borrar") codigo = codigo.slice(0, -1);
    else if (codigo.length < 2) codigo += t;
    pintarCodigo();
    if (codigo.length === 2) {
      const p = personas.find((x) => x.codigo === codigo);
      codigo = "";
      if (p) {
        localStorage.setItem("gv-yo", p.id);
        entrar(p.id);
      } else {
        $("login-error").textContent = "Ese código no es de nadie. Probá de nuevo.";
        setTimeout(pintarCodigo, 250);
      }
    }
  }
  $("teclado").innerHTML =
    [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-t="${n}">${n}</button>`).join("") +
    `<button type="button" class="vacio" tabindex="-1" aria-hidden="true"></button>` +
    `<button type="button" data-t="0">0</button>` +
    `<button type="button" data-t="borrar" aria-label="Borrar">←</button>`;
  $("teclado").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-t]");
    if (b) tecla(b.dataset.t);
  });
  document.addEventListener("keydown", (e) => {
    if ($("login").hidden) return;
    if (/^[0-9]$/.test(e.key)) tecla(e.key);
    else if (e.key === "Backspace") tecla("borrar");
  });

  function mostrarLogin() {
    yo = null;
    $("app").hidden = true;
    $("login").hidden = false;
    pintarCodigo();
  }
  function entrar(id) {
    yo = id;
    $("login").hidden = true;
    $("app").hidden = false;
    $("quien").textContent = `Hola, ${nombre(yo)}`;
    cargar();
  }
  $("salir").addEventListener("click", () => {
    localStorage.removeItem("gv-yo");
    mostrarLogin();
  });

  // ---------- Carga ----------
  function aviso(texto) {
    $("aviso").hidden = !texto;
    $("aviso").textContent = texto || "";
  }
  async function cargar() {
    if (!yo) return;
    try {
      [gastos, tasas] = await Promise.all([datos.gastos(), datos.tasas()]);
      aviso(remoto ? "" : "Modo local: los gastos se guardan solo en este navegador, todavía no se comparten.");
    } catch (e) {
      console.error(e);
      aviso("No se pudo actualizar. Revisá la conexión; se reintenta solo.");
    }
    pintar();
  }
  setInterval(() => {
    if (yo && !document.hidden && !$("dlg").open && !document.activeElement.closest?.(".tasas")) cargar();
  }, 20000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !$("dlg").open) cargar();
  });

  // ---------- Vistas ----------
  document.querySelectorAll(".tab").forEach((b) =>
    b.addEventListener("click", () => {
      tab = b.dataset.tab;
      pintar();
    })
  );

  function pintar() {
    document.querySelectorAll(".tab").forEach((b) => {
      b.classList.toggle("activa", b.dataset.tab === tab);
      b.setAttribute("aria-selected", b.dataset.tab === tab);
    });
    $("vista-gastos").hidden = tab !== "gastos";
    $("vista-saldos").hidden = tab !== "saldos";
    if (tab === "gastos") pintarGastos();
    else pintarTotales();
  }

  function fechaLarga(iso) {
    const [a, m, d] = iso.split("-").map(Number);
    return new Date(a, m - 1, d).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });
  }

  function entreQuienes(g) {
    const ids = participantes(g, personas, opcional);
    if (ids.length === personas.length) return "Entre todos";
    if (ids.length === 1) return `Solo ${corto(ids[0])}`;
    const fuera = personas.map((p) => p.id).filter((id) => !ids.includes(id));
    if (fuera.length <= 2) return `Todos menos ${fuera.map(corto).join(" y ")}`;
    return `Entre ${ids.length}: ${ids.map(corto).join(", ")}`;
  }

  function pintarGastos() {
    const v = $("vista-gastos");
    if (!gastos.length) {
      v.innerHTML = `<p class="vacio-msg">Todavía no hay gastos.<br>Cargá el primero con el botón de abajo.</p>`;
      return;
    }
    const totales = {};
    gastos.forEach((g) => (totales[g.moneda] = (totales[g.moneda] || 0) + Number(g.monto)));
    let html = `<div class="tarjeta resumen"><span class="suave">Total cargado</span>${MONEDAS.filter((m) => totales[m])
      .map((m) => `<b>${plata(totales[m], m)}</b>`)
      .join("")}</div>`;
    const orden = [...gastos].sort(
      (a, b) => b.fecha.localeCompare(a.fecha) || String(b.creado_en).localeCompare(String(a.creado_en))
    );
    let dia = "";
    for (const g of orden) {
      if (g.fecha !== dia) {
        dia = g.fecha;
        html += `<div class="dia">${esc(fechaLarga(dia))}</div>`;
      }
      html += `<button class="tarjeta gasto" data-id="${esc(g.id)}">
        <span class="crece">
          <span class="desc">${esc(g.descripcion)}</span><br>
          <span class="meta">Pagó ${esc(corto(g.pagador))}</span>
          ${g.comentario ? `<br><span class="meta">${esc(g.comentario)}</span>` : ""}
          <br><span class="meta">${esc(entreQuienes(g))}</span>
        </span>
        <span class="monto">${plata(g.monto, g.moneda)}</span>
      </button>`;
    }
    v.innerHTML = html;
  }
  $("vista-gastos").addEventListener("click", (e) => {
    const b = e.target.closest("[data-id]");
    if (b) abrirForm(gastos.find((g) => g.id === b.dataset.id));
  });

  // Por ahora solo cuánto puso cada uno. La división (pintarSaldos, más abajo)
  // queda escrita pero apagada hasta que se pida.
  function pintarTotales() {
    const v = $("vista-saldos");
    if (!gastos.length) {
      v.innerHTML = `<p class="vacio-msg">Cuando haya gastos, acá aparece cuánto gastó cada uno.</p>`;
      return;
    }
    let html = "";
    for (const m of MONEDAS.filter((x) => gastos.some((g) => g.moneda === x))) {
      const deMoneda = gastos.filter((g) => g.moneda === m);
      const por = {};
      deMoneda.forEach((g) => (por[g.pagador] = (por[g.pagador] || 0) + Number(g.monto)));
      const total = deMoneda.reduce((a, g) => a + Number(g.monto), 0);
      html += `<div class="tarjeta">
        <h3>Gastos en ${m}</h3>
        <ul class="lista">${personas
          .map(
            (p) => `<li class="${p.id === yo ? "yo" : ""}"><span>${esc(p.nombre)}</span>
              <span class="num ${por[p.id] ? "" : "suave"}">${plata(por[p.id] || 0, m)}</span></li>`
          )
          .join("")}
          <li><span><b>Total</b></span><span class="num"><b>${plata(total, m)}</b></span></li>
        </ul>
      </div>`;
    }
    v.innerHTML = html;
  }

  function pintarSaldos() {
    const v = $("vista-saldos");
    const usadas = MONEDAS.filter((m) => gastos.some((g) => g.moneda === m));
    const faltan = verEn
      ? [...new Set([...usadas, verEn])].filter((m) => m !== "USD" && !(Number(tasas[m]) > 0))
      : [];

    let html = `<div class="tarjeta">
      <label style="margin-top:0">Ver las cuentas
        <select id="ver-en">
          <option value="">Cada moneda por separado</option>
          ${MONEDAS.map((m) => `<option value="${m}" ${verEn === m ? "selected" : ""}>Todo convertido a ${m}</option>`).join("")}
        </select>
      </label>
      ${
        verEn
          ? `<div class="tasas">
              <label>1 USD en ARS<input id="tasa-ARS" type="text" inputmode="decimal" value="${esc(tasas.ARS ?? "")}" placeholder="Ej: 1.450"></label>
              <label>1 USD en CLP<input id="tasa-CLP" type="text" inputmode="decimal" value="${esc(tasas.CLP ?? "")}" placeholder="Ej: 950"></label>
            </div>
            <p class="suave chico">El tipo de cambio lo ponen ustedes y es el mismo para todos.</p>`
          : ""
      }
    </div>`;

    if (!gastos.length) {
      html += `<p class="vacio-msg">Cuando haya gastos, acá aparece quién le paga a quién.</p>`;
    } else if (faltan.length) {
      html += `<p class="aviso">Falta el tipo de cambio de ${faltan.join(" y ")} para convertir.</p>`;
    } else {
      const porMoneda = saldos(gastos, personas, opcional, verEn || null, tasas);
      for (const m of MONEDAS.filter((x) => porMoneda[x])) {
        const s = porMoneda[m];
        const lista = pagos(s, m);
        html += `<div class="tarjeta">
          <h3>${verEn ? `Todo en ${m}` : `Gastos en ${m}`}</h3>
          <div class="sub">Para saldar</div>
          <ul class="lista">${
            lista.length
              ? lista
                  .map(
                    (p) => `<li class="pago ${p.de === yo || p.a === yo ? "yo" : ""}">
                      <span><b>${esc(corto(p.de))}</b> le paga a <b>${esc(corto(p.a))}</b></span>
                      <span class="num">${plata(p.monto, m)}</span></li>`
                  )
                  .join("")
              : `<li><span class="suave">Están a mano.</span></li>`
          }</ul>
          <div class="sub">Saldo de cada uno</div>
          <ul class="lista">${personas
            .map((p) => {
              const val = s[p.id];
              const cero = Math.abs(val) < Math.pow(10, -DECIMALES[m]) / 2;
              return `<li><span>${esc(p.nombre)}</span>
                <span class="num ${cero ? "" : val > 0 ? "favor" : "contra"}">${
                cero ? "a mano" : (val > 0 ? "le deben " : "debe ") + plata(Math.abs(val), m)
              }</span></li>`;
            })
            .join("")}</ul>
        </div>`;
      }
    }
    v.innerHTML = html;

    $("ver-en").addEventListener("change", (e) => {
      verEn = e.target.value;
      localStorage.setItem("gv-ver-en", verEn);
      pintarSaldos();
    });
    ["ARS", "CLP"].forEach((m) => {
      const inp = $(`tasa-${m}`);
      if (!inp) return;
      inp.addEventListener("change", async () => {
        const n = parsearMonto(inp.value);
        const nuevas = { ...tasas };
        if (n > 0) nuevas[m] = n;
        else delete nuevas[m];
        tasas = nuevas;
        pintarSaldos();
        try {
          await datos.guardarTasas(nuevas);
        } catch (e) {
          console.error(e);
          aviso("No se pudo guardar el tipo de cambio. Probá de nuevo.");
        }
      });
    });
  }

  // ---------- Formulario ----------
  $("f-pagador").innerHTML = personas.map((p) => `<option value="${p.id}">${esc(p.nombre)}</option>`).join("");
  $("f-quienes").innerHTML = personas
    .map((p) => `<label class="tilde"><input type="checkbox" value="${p.id}"><span class="caja"></span><span>${esc(p.nombre)}</span></label>`)
    .join("");
  const tildes = () => [...document.querySelectorAll("#f-quienes input")];
  const tildados = () => tildes().filter((c) => c.checked).map((c) => c.value);
  const monedaElegida = () => document.querySelector('input[name="moneda"]:checked')?.value;

  function refrescarForm() {
    const n = parsearMonto($("f-monto").value);
    const m = monedaElegida();
    $("f-monto-vista").textContent = n > 0 && m ? `Se guarda como ${plata(n, m)}` : "";
    const c = tildados().length;
    $("f-reparto").textContent =
      c === personas.length ? "Entre los 6." : c === 0 ? "Tildá al menos a uno." : `Entre ${c}.`;
  }
  ["f-monto", "f-quienes", "f-pagador", "f-moneda"].forEach((id) => {
    $(id).addEventListener("input", refrescarForm);
    $(id).addEventListener("change", refrescarForm);
  });

  function abrirForm(g) {
    editando = g || null;
    $("form-titulo").textContent = g ? "Editar gasto" : "Nuevo gasto";
    $("f-desc").value = g?.descripcion || "";
    $("f-monto").value = g ? String(g.monto).replace(".", ",") : "";
    const mon = g?.moneda || localStorage.getItem("gv-moneda") || "ARS";
    document.querySelectorAll('input[name="moneda"]').forEach((r) => (r.checked = r.value === mon));
    $("f-pagador").value = g?.pagador || yo;
    $("f-fecha").value = g?.fecha || hoy();
    const marcados = g ? participantes(g, personas, opcional) : personas.map((p) => p.id);
    tildes().forEach((c) => (c.checked = marcados.includes(c.value)));
    $("f-coment").value = g?.comentario || "";
    $("f-borrar").hidden = !g;
    $("form-error").textContent = "";
    $("f-guardar").disabled = false;
    refrescarForm();
    $("dlg").showModal();
  }
  $("agregar").addEventListener("click", () => abrirForm());
  $("f-cancelar").addEventListener("click", () => $("dlg").close());

  $("form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const monto = parsearMonto($("f-monto").value);
    const descripcion = $("f-desc").value.trim();
    const moneda = monedaElegida();
    const fecha = $("f-fecha").value;
    const err = !descripcion
      ? "Falta la descripción."
      : !(monto > 0)
      ? "El monto tiene que ser un número mayor a cero."
      : !moneda
      ? "Elegí la moneda."
      : !fecha
      ? "Falta la fecha."
      : !tildados().length
      ? "Tildá al menos a una persona para compartir el gasto."
      : "";
    $("form-error").textContent = err;
    if (err) return;
    const g = {
      id: editando?.id || crypto.randomUUID(),
      descripcion,
      monto: Math.round(monto * 100) / 100,
      moneda,
      fecha,
      pagador: $("f-pagador").value,
      participantes: tildados(),
      incluye_opcional: tildados().includes(opcional),
      comentario: $("f-coment").value.trim(),
      creado_por: editando?.creado_por || yo,
      creado_en: editando?.creado_en || new Date().toISOString(),
    };
    $("f-guardar").disabled = true;
    try {
      await datos.guardar(g);
      localStorage.setItem("gv-moneda", moneda);
      $("dlg").close();
      await cargar();
    } catch (e2) {
      console.error(e2);
      $("form-error").textContent = "No se pudo guardar. Revisá la conexión y probá de nuevo.";
      $("f-guardar").disabled = false;
    }
  });

  $("f-borrar").addEventListener("click", async () => {
    if (!editando || !confirm(`¿Borrar "${editando.descripcion}"?`)) return;
    try {
      await datos.borrar(editando.id);
      $("dlg").close();
      await cargar();
    } catch (e) {
      console.error(e);
      $("form-error").textContent = "No se pudo borrar. Probá de nuevo.";
    }
  });

  // ---------- Arranque ----------
  const guardado = localStorage.getItem("gv-yo");
  if (personas.some((p) => p.id === guardado)) entrar(guardado);
  else mostrarLogin();
})();
