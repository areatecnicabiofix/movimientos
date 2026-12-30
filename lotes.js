/* ============================================================
 * 22/12/2026 — LOTES POR MES Y POR SECTOR
 * Lo usan supervision.html y graficos.html: un solo cálculo, así las dos pantallas (y Power BI) muestran lo mismo.
 * Datos: rpc graficos_datos_rango (pbi.produccion_sectores), desde el primer registro. No depende del período elegido.
 * Reglas: cada lote cuenta una sola vez, en el mes en que ARRANCA en el sector (su primer movimiento ahí);
 *         solo implantes; el promedio usa solo meses completos.
 * 30/12/2026: ENVASADO es distinto: cuenta los LOTES GRUPALES LIBERADOS (MP-0202, IBT-0199...), por su salida de Sala Blanca (rpc lotes_liberados).
 *             Se sabe a qué lote grupal pertenece cada salida desde septiembre de 2026.
 * ============================================================ */
(function () {
  var INICIO = '2026-06-01';   // antes de esta fecha no hay movimientos cargados
  var SECTORES = ['Mecanizado', 'Lavado Primario', 'Control de Calidad', 'Lavado Grueso', 'Blasting', 'Lavado Final', 'Envasado'];
  var MESL = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
  var LIB = 'Envasado', LIB_INI = '2026-09-01';
  var ES_IMPLANTE = /^(monopieza|hex[aá]gono|compresivo|cono morse)/i;
  var CSS = '.bl{--a:var(--series-1,#2a78d6);--t1:var(--text-primary,#0b0b0b);--t2:var(--text-secondary,#52514e);--ln:var(--border,#e2e8f0);--sf:var(--surface-1,#fff);--av:#d97706}' +
    '.bl .bl-c{background:var(--sf);border:1px solid var(--ln);border-radius:12px;padding:14px 16px;min-width:0;margin-bottom:12px}' +
    '.bl h3{margin:0 0 2px;font-size:16px;color:var(--t1)}.bl p{margin:0 0 10px;font-size:12.5px;color:var(--t2)}' +
    '.bl .bl-top{display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:flex-start}' +
    '.bl .bl-tg{display:flex;border:1px solid var(--ln);border-radius:8px;overflow:hidden;margin-bottom:10px}' +
    '.bl .bl-tg button{padding:8px 12px;font:inherit;font-size:13px;font-weight:600;border:0;border-radius:0;background:var(--sf);color:var(--t2);cursor:pointer}' +
    '.bl .bl-tg button[aria-pressed=true]{background:var(--a);color:#fff}' +
    '.bl .bl-w{overflow:auto}.bl table{width:100%;border-collapse:collapse;font-size:13px}' +
    '.bl th,.bl td{padding:6px 8px;text-align:left;border:0;border-bottom:1px solid var(--ln);background:none;color:var(--t1)}.bl th{color:var(--t2);font-size:12px;font-weight:600;position:static;white-space:nowrap}' +
    '.bl .bl-ls{max-height:520px}.bl .bl-ls th{position:sticky;top:0;background:var(--sf)}.bl .r{text-align:right;font-variant-numeric:tabular-nums}' +
    '.bl .bl-mx{border-collapse:separate;border-spacing:3px;min-width:640px}.bl .bl-mx th,.bl .bl-mx td{border:0;text-align:center;padding:0;vertical-align:middle}' +
    '.bl .bl-mx th{padding:2px 4px;line-height:1.25}.bl .bl-mx th small{display:block;font-weight:400;font-size:11px}' +
    '.bl .bl-mx th:first-child{position:sticky;left:0;background:var(--sf);text-align:left;z-index:1}' +
    '.bl .bl-mx button{width:100%;height:36px;border:1px solid transparent;border-radius:6px;font:inherit;font-size:14px;font-weight:600;color:var(--t1);cursor:pointer;background:none;font-variant-numeric:tabular-nums}' +
    '.bl .bl-mx th button{text-align:left;font-size:13px;padding:0 6px;white-space:nowrap}.bl .bl-mx button:hover{border-color:var(--a)}' +
    '.bl .bl-mx button.on{border:2px solid var(--t1)}.bl .bl-mx button.par{border:1px dashed var(--t2)}.bl .bl-mx button.par.on{border:2px solid var(--t1)}.bl .bl-mx button.cero{color:var(--av);border-color:var(--av)}' +
    '.bl .bl-mx tr.on th button{background:var(--a);color:#fff}.bl .bl-mx td.pr{font-weight:700;font-size:15px;color:var(--t1)}' +
    '.bl .bl-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin-bottom:12px}.bl .bl-k .bl-c{margin:0}' +
    '.bl .bl-k .l{font-size:12.5px;color:var(--t2)}.bl .bl-k .n{font-size:28px;font-weight:700;color:var(--t1);line-height:1.25}.bl .bl-k .s{font-size:12.5px;color:var(--t2)}' +
    '.bl .bl-g{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:12px}' +
    '.bl svg{display:block;width:100%;height:auto}.bl svg text{font-size:12px;fill:var(--t2)}.bl svg text.v{fill:var(--t1);font-weight:600;font-size:14px}' +
    '.bl .bl-d td{background:rgba(42,120,214,.05)}.bl .bl-m{cursor:pointer}.bl .bl-m:hover .h{fill:var(--a);fill-opacity:.07}' +
    '@media(max-width:800px){.bl .bl-g{grid-template-columns:minmax(0,1fr)}.bl .bl-k{grid-template-columns:repeat(2,minmax(0,1fr))}.bl .bl-k .n{font-size:24px}' +
    '.bl .bl-c{padding:12px}.bl .bl-mx{min-width:0;border-spacing:2px;table-layout:fixed}.bl .bl-mx th:first-child{width:82px}.bl .bl-mx th{font-size:11px;padding:2px 0;white-space:normal}.bl .bl-mx th small{font-size:9px}.bl .bl-mx button{font-size:12px;padding:0;height:38px}.bl .bl-mx th button{font-size:11.5px;white-space:normal;line-height:1.15;padding:0 4px}.bl .bl-mx td.pr{font-size:13px}}';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function n0(x) { return x == null ? '—' : Math.round(x).toLocaleString('es-AR'); }
  function hoyAR() { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }); }
  function corto(m) { return MES[Number(m.slice(5)) - 1]; }
  function nomMes(m) { return MES[Number(m.slice(5)) - 1] + ' ' + m.slice(2, 4); }
  function mesL(m) { return MESL[Number(m.slice(5)) - 1]; }
  function may(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function ddmm(d) { return d.slice(8, 10) + '/' + d.slice(5, 7); }
  function sigMes(m) { var a = Number(m.slice(0, 4)), b = Number(m.slice(5)); return b === 12 ? (a + 1) + '-01' : a + '-' + String(b + 1).padStart(2, '0'); }
  function prom(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; }

  /* mov = filas de graficos_datos_rango().mov ; prodOk = filtro opcional de producto */
  function calcular(mov, hoy, prodOk, lib) {
    var S = {};
    SECTORES.forEach(function (s) { S[s] = { ini: null, lotes: {} }; });
    (mov || []).forEach(function (r) {
      var o = S[r.subetapa], dia = String(r.dia || '').slice(0, 10);
      if (!o || !dia || !r.lote || (lib && r.subetapa === LIB)) return;
      if (!o.ini || dia < o.ini) o.ini = dia;
      if (!ES_IMPLANTE.test(r.producto || '') || (prodOk && !prodOk(r.producto))) return;
      var l = o.lotes[r.lote] = o.lotes[r.lote] || { lote: r.lote, producto: r.producto, medida: r.medida, inicio: dia, piezas: 0 };
      if (dia < l.inicio) l.inicio = dia;
      l.piezas += Number(r.buenas) || 0;
    });
    if (lib) {
      S[LIB].ini = LIB_INI;
      lib.forEach(function (r) {
        if (prodOk && !prodOk(r.producto)) return;
        S[LIB].lotes[r.lote] = { lote: r.lote, producto: r.producto, medida: r.lotes, inicio: String(r.dia).slice(0, 10), piezas: Number(r.piezas) || 0, partes: r.partes, det: r.det || [] };
      });
    }
    var fin = hoy.slice(0, 7), out = {};
    SECTORES.forEach(function (s) {
      var o = S[s], L = Object.keys(o.lotes).map(function (k) { return o.lotes[k]; }), meses = [];
      if (o.ini) for (var m = o.ini.slice(0, 7); m <= fin; m = sigMes(m)) {
        var del = L.filter(function (l) { return l.inicio.slice(0, 7) === m; });
        meses.push({ mes: m, lotes: del, n: del.length, completo: o.ini <= m + '-01' && m < fin,
          impl: prom(del.filter(function (l) { return l.piezas > 0; }).map(function (l) { return l.piezas; })) });
      }
      out[s] = { meses: meses, promLotes: prom(meses.filter(function (x) { return x.completo; }).map(function (x) { return x.n; })),
        promImpl: prom(L.filter(function (l) { return l.piezas > 0; }).map(function (l) { return l.piezas; })) };
    });
    return out;
  }

  /* Cuadro sectores x meses: más oscuro = más lotes (dentro de cada sector). Es también el selector. */
  function cuadro(R, meses, hoy, chico) {
    var campo = MODO === 'impl' ? 'impl' : 'n', pr = MODO === 'impl' ? 'promImpl' : 'promLotes';
    return '<div class="bl-w"><table class="bl-mx"><thead><tr><th>Sector</th>' + meses.map(function (m) {
      return '<th>' + (chico ? corto(m) : nomMes(m)) + '<small>' + (m === hoy.slice(0, 7) ? 'en curso' : m === meses[0] ? 'parcial' : '&nbsp;') + '</small></th>'; }).join('') + '<th>' + (chico ? 'Prom.' : 'Promedio') + '<small>' + (MODO === 'impl' ? 'por lote' : 'por mes') + '</small></th></tr></thead><tbody>' +
      SECTORES.map(function (s) {
        var D = R[s], mx = Math.max.apply(null, D.meses.map(function (x) { return x[campo] || 0; }).concat(1));
        return '<tr class="' + (s === SEL ? 'on' : '') + '"><th scope="row"><button type="button" data-s="' + s + '">' + s + (s === LIB && !chico ? ' (liberados)' : '') + '</button></th>' + meses.map(function (m) {
          var x = D.meses.filter(function (y) { return y.mes === m; })[0];
          if (!x) return '<td></td>';
          var v = x[campo], on = s === SEL && m === MESSEL, cero = x.n === 0 && x.completo;
          return '<td><button type="button" data-s="' + s + '" data-mes="' + m + '" class="' + (on ? 'on ' : '') + (x.completo ? '' : 'par ') + (cero ? 'cero' : '') + '"' +
            (v ? ' style="background:rgba(42,120,214,' + (0.06 + 0.42 * v / mx).toFixed(2) + ')"' : '') + ' aria-label="' + s + ', ' + nomMes(m) + ': ' + n0(v) + '"' +
            ' title="' + (cero ? 'No hay ningún lote registrado este mes' : x.n + ' lotes' + (x.impl ? ' · ' + n0(x.impl) + ' implantes por lote' : '')) + '">' + (v == null ? '—' : n0(v)) + '</button></td>';
        }).join('') + '<td class="pr">' + n0(D[pr]) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  /* Columnas por mes con el promedio rotulado a la derecha */
  function columnas(meses, campo, promedio, ancho) {
    var W = Math.max(300, Math.min(760, ancho)), H = 250, mr = ancho < 480 ? 72 : 88, iw = W - mr, t = 24, b = 26, base = H - b, ih = base - t;
    var max = Math.max.apply(null, meses.map(function (m) { return m[campo] || 0; }).concat(promedio || 0, 1)) * 1.05, paso = iw / Math.max(meses.length, 1), bw = Math.min(56, paso * 0.62);
    var y = function (v) { return base - ih * v / max; }, g = '';
    var yp = promedio ? y(promedio) + 4 : null;
    g += meses.map(function (m, i) {
      var v = m[campo], cx = paso * i + paso / 2, top = y(v || 0), on = m.mes === MESSEL;
      return '<g class="bl-m" data-mes="' + m.mes + '"><rect class="h" x="' + paso * i + '" y="0" width="' + paso + '" height="' + H + '" fill="transparent"/>' +
        (v ? '<rect x="' + (cx - bw / 2) + '" y="' + top + '" width="' + bw + '" height="' + (base - top) + '" rx="3" style="fill:var(--a);fill-opacity:' + (on ? 1 : m.completo ? .55 : .15) + (m.completo ? '' : ';stroke:var(--a);stroke-dasharray:4 3') + '"/>' : '') +
        '<text x="' + cx + '" y="' + (H - 7) + '" text-anchor="middle"' + (on ? ' class="v" style="font-size:12px"' : '') + '>' + (paso < 50 ? corto(m.mes) : nomMes(m.mes)) + '</text></g>';
    }).join('');
    if (promedio) g += '<line x1="0" x2="' + iw + '" y1="' + y(promedio) + '" y2="' + y(promedio) + '" style="stroke:var(--t2)" stroke-width="1.5" stroke-dasharray="5 4"/>';
    g += meses.map(function (m, i) {   // los números van arriba de todo, con borde del color del fondo para que ninguna línea los tape
      return '<text class="v" pointer-events="none" x="' + (paso * i + paso / 2) + '" y="' + (y(m[campo] || 0) - 7) + '" text-anchor="middle" style="paint-order:stroke;stroke:var(--sf);stroke-width:5px;stroke-linejoin:round">' + n0(m[campo]) + '</text>'; }).join('');
    g += '<line x1="0" x2="' + iw + '" y1="' + base + '" y2="' + base + '" style="stroke:var(--ln)"/>';
    if (promedio) g += '<text x="' + (iw + 8) + '" y="' + (yp - 5) + '">Promedio</text><text x="' + (iw + 8) + '" y="' + (yp + 9) + '" class="v" style="font-size:12px">' + n0(promedio) + '</text>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img">' + g + '</svg>';
  }

  /* De qué tamaño son los lotes: total del sector, con el mes elegido más oscuro */
  function tamanos(D, m, ancho) {
    var B = [[1, 49, 'Menos de 50'], [50, 99, '50 a 99'], [100, 149, '100 a 149'], [150, 199, '150 a 199'], [200, 249, '200 a 249'], [250, 1e9, '250 o más']];
    if (SEL === LIB) B = [[1, 99, 'Menos de 100'], [100, 249, '100 a 249'], [250, 499, '250 a 499'], [500, 999, '500 a 999'], [1000, 1e9, '1.000 o más']];
    var todos = []; D.meses.forEach(function (x) { x.lotes.forEach(function (l) { if (l.piezas > 0) todos.push({ p: l.piezas, on: x.mes === m.mes }); }); });
    var F = B.map(function (b) { var d = todos.filter(function (l) { return l.p >= b[0] && l.p <= b[1]; }); return { t: b[2], n: d.length, on: d.filter(function (l) { return l.on; }).length }; });
    var W = Math.max(280, Math.min(520, ancho)), l = SEL === LIB ? 96 : 88, rh = 41, max = Math.max.apply(null, F.map(function (f) { return f.n; }).concat(1)), k = (W - l - 46) / max;
    return '<svg viewBox="0 0 ' + W + ' ' + rh * F.length + '" role="img">' + F.map(function (f, i) {
      var y = rh * i;
      return '<g><title>' + f.t + ' implantes: ' + f.n + ' lotes en total, ' + f.on + ' en ' + mesL(m.mes) + '</title><text x="' + (l - 8) + '" y="' + (y + 25) + '" text-anchor="end">' + f.t + '</text>' +
        '<rect x="' + l + '" y="' + (y + 7) + '" width="' + f.n * k + '" height="26" rx="3" style="fill:var(--a);fill-opacity:.3"/><rect x="' + l + '" y="' + (y + 7) + '" width="' + f.on * k + '" height="26" rx="3" style="fill:var(--a)"/>' +
        '<text class="v" x="' + (l + f.n * k + 7) + '" y="' + (y + 25) + '">' + f.n + '</text></g>';
    }).join('') + '</svg>';
  }

  function indicadores(D, hoy) {
    var comp = D.meses.filter(function (x) { return x.completo; }), ult = comp[comp.length - 1], act = D.meses[D.meses.length - 1], dia = hoy.slice(8, 10);
    var k = function (l, n, s) { return '<div class="bl-c"><div class="l">' + l + '</div><div class="n">' + n + '</div><div class="s">' + s + '</div></div>'; };
    var h = k('Promedio por mes', n0(D.promLotes) + ' lotes', comp.length ? 'de ' + mesL(comp[0].mes) + ' a ' + mesL(ult.mes) : 'faltan meses completos');
    if (ult) {
      var d = Math.round(ult.n - D.promLotes), est = d === 0 ? 'igual que el promedio' : Math.abs(d) + (d > 0 ? ' más' : ' menos') + ' que el promedio';
      h += k(may(mesL(ult.mes)) + ' (último mes completo)', ult.n + ' lotes', est);
    }
    if (act && !act.completo) {
      var ant = ult ? ult.lotes.filter(function (l) { return l.inicio.slice(8, 10) <= dia; }).length : null;
      h += k(may(mesL(act.mes)) + ' hasta hoy', act.n + ' lotes', ant == null ? '' : 'en ' + mesL(ult.mes) + ', a la misma altura: ' + ant);
    }
    return '<div class="bl-k">' + h + k('Implantes por lote', n0(D.promImpl), ult && ult.impl ? 'en ' + mesL(ult.mes) + ': ' + n0(ult.impl) : 'promedio de todos los lotes') + '</div>';
  }

  var SEL = 'Mecanizado', MESSEL = null, ABIERTO = null, MODO = 'n';
  function render(host, mov, prodOk, lib) {
    if (!document.getElementById('blCss')) { var st = document.createElement('style'); st.id = 'blCss'; st.textContent = CSS; document.head.appendChild(st); }
    var hoy = hoyAR(), R = calcular(mov, hoy, prodOk, lib), esLib = SEL === LIB, D = R[SEL], an = host.clientWidth || 1000, col = an < 800 ? an - 34 : an * 0.6 - 42;
    var meses = []; SECTORES.forEach(function (s) { R[s].meses.forEach(function (x) { if (meses.indexOf(x.mes) < 0) meses.push(x.mes); }); }); meses.sort();
    if (!meses.length) { host.innerHTML = '<p>No hay lotes registrados.</p>'; return; }
    var buscar = function (q) { return D.meses.filter(function (x) { return x.mes === q; })[0]; };
    var comp = D.meses.filter(function (x) { return x.completo; }), m = buscar(MESSEL) || comp[comp.length - 1] || D.meses[D.meses.length - 1];
    MESSEL = m.mes;
    var esImpl = MODO === 'impl', sx = host.querySelector('.bl-w') ? host.querySelector('.bl-w').scrollLeft : 0;
    host.innerHTML = '<div class="bl"><div class="bl-c"><div class="bl-top"><div><h3>' + (esImpl ? 'Implantes por lote, por sector y mes' : 'Lotes por mes en cada sector') + '</h3><p>Más oscuro = más ' + (esImpl ? 'implantes por lote' : 'lotes') + ' para ese sector. Tocá un casillero para ver el detalle abajo.</p></div>' +
      '<div class="bl-tg"><button type="button" data-modo="n" aria-pressed="' + !esImpl + '">Lotes</button><button type="button" data-modo="impl" aria-pressed="' + esImpl + '">Implantes por lote</button></div></div>' + cuadro(R, meses, hoy, an < 800) +
      '<p style="margin:8px 0 0">Solo implantes. Cada lote cuenta una vez, en el mes en que arranca en el sector. <b>Envasado</b> cuenta los lotes grupales liberados (por ejemplo MP-0202), en el mes en que salen de Sala Blanca, desde septiembre. CMU y CMU3 del mismo número son un solo lote. El promedio ' + (esImpl ? 'incluye todos los lotes.' : 'usa solo meses completos.') + '</p></div>' +
      '<h3 style="margin:18px 0 10px;font-size:18px">' + SEL + (esLib ? ': lotes liberados' : '') + '</h3>' + indicadores(D, hoy) +
      '<div class="bl-g"><div class="bl-c"><h3>' + (esImpl ? 'Implantes por lote, mes a mes' : 'Lotes por mes') + '</h3><p>Punteado: mes incompleto. Tocá una barra para elegir el mes.</p>' +
      (esImpl ? columnas(D.meses, 'impl', D.promImpl, col) : columnas(D.meses, 'n', D.promLotes, col)) + '</div>' +
      '<div class="bl-c"><h3>De qué tamaño son los lotes</h3><p>Cantidad de lotes según sus implantes. Oscuro: ' + mesL(m.mes) + '.</p>' + tamanos(D, m, an < 800 ? an - 34 : an * 0.4 - 42) + '</div></div>' +
      '<div class="bl-c"><h3>' + may(mesL(m.mes)) + ' ' + m.mes.slice(0, 4) + ': ' + m.n + (m.n === 1 ? ' lote' : ' lotes') + (m.impl ? ', ' + n0(m.impl) + ' implantes en promedio' : '') + '</h3>' +
      (m.n ? '<div class="bl-w bl-ls"><table><thead><tr>' + (esLib ? '<th>Lote grupal</th><th>Producto</th><th>Lotes que lo forman</th><th>Salió</th>' : '<th>Lote</th><th>Producto</th><th>Medida</th><th>Arrancó</th>') + '<th class="r">Implantes</th></tr></thead><tbody>' +
        m.lotes.slice().sort(function (a, b) { return a.inicio < b.inicio ? -1 : a.inicio > b.inicio ? 1 : a.lote.localeCompare(b.lote, 'es', { numeric: true }); }).map(function (l) {
          if (esLib) return '<tr class="bl-m" data-lg="' + esc(l.lote) + '"><td><b>' + (ABIERTO === l.lote ? '▾ ' : '▸ ') + esc(l.lote) + '</b></td><td>' + esc(l.producto) + '</td><td>' + n0(l.medida) + '</td><td>' + ddmm(l.inicio) + '</td><td class="r">' + n0(l.piezas) + '</td></tr>' +
            (ABIERTO !== l.lote ? '' : l.det.map(function (d, i) {
              var h = ''; if (l.partes > 1 && (!i || l.det[i - 1][3] !== d[3])) { var q = l.det.filter(function (z) { return z[3] === d[3]; }); h = '<tr class="bl-d"><td></td><td><b>' + esc(d[3]) + '</b> (envasado por separado)</td><td>' + q.length + ' lotes</td><td></td><td class="r"><b>' + n0(q.reduce(function (t, z) { return t + Number(z[2]); }, 0)) + '</b></td></tr>'; }
              return h + '<tr class="bl-d"><td></td><td>Lote ' + esc(d[0]) + '</td><td>' + esc(d[1]) + '</td><td></td><td class="r">' + n0(d[2]) + '</td></tr>'; }).join(''));
          return '<tr><td><b>' + esc(l.lote.replace(/^lote\s+/i, '')) + '</b></td><td>' + esc(l.producto) + '</td><td>' + esc(l.medida) + '</td><td>' + ddmm(l.inicio) + '</td><td class="r">' + (l.piezas ? n0(l.piezas) : 'en proceso') + '</td></tr>';
        }).join('') + '</tbody></table></div>' + (esLib ? '<p style="margin:8px 0 0">Tocá un lote grupal para ver los lotes que lo forman.</p>' : '') : '<p>' + (esLib ? 'No se liberó ningún lote ese mes.' : 'No hay ningún lote registrado en este sector ese mes.') + '</p>') + '</div></div>';
    host.querySelector('.bl-w').scrollLeft = sx;
    [].forEach.call(host.querySelectorAll('[data-modo],[data-s],.bl-m,[data-lg]'), function (b) {
      b.onclick = function () {
        var lg = b.getAttribute('data-lg'), ls = host.querySelector('.bl-ls'), sy = ls ? ls.scrollTop : 0;
        if (lg) ABIERTO = ABIERTO === lg ? null : lg;
        if (b.getAttribute('data-modo')) MODO = b.getAttribute('data-modo');
        if (b.getAttribute('data-s')) SEL = b.getAttribute('data-s');
        if (b.getAttribute('data-mes')) MESSEL = b.getAttribute('data-mes');
        render(host, mov, prodOk, lib);
        ls = host.querySelector('.bl-ls'); if (lg && ls) ls.scrollTop = sy;
      };
    });
  }

  /* pedir(nombre, args) -> Promise con los datos. Guarda el resultado 5 minutos. */
  var CACHE = null, CLIB = null, T = 0, turno = 0;
  function mostrar(host, pedir, prodOk, forzar) {
    var yo = ++turno;
    if (CACHE && !forzar && Date.now() - T < 300000) { render(host, CACHE, prodOk, CLIB); return Promise.resolve(); }
    if (!CACHE) host.innerHTML = '<p>Cargando lotes…</p>';
    return Promise.all([pedir('graficos_datos_rango', { p_desde: INICIO, p_hasta: hoyAR() }), pedir('lotes_liberados', {})]).then(function (x) {
      var d = x[0]; CLIB = x[1] || []; CACHE = (d && d.mov) || []; T = Date.now();
      if (yo === turno && host.isConnected) render(host, CACHE, prodOk, CLIB);
    }).catch(function (e) { if (yo === turno && host.isConnected) host.innerHTML = '<p style="color:#b91c1c">No se pudieron leer los lotes: ' + esc(e.message || e) + '</p>'; });
  }
  window.BFLotes = { mostrar: mostrar, calcular: calcular };
})();
