/**
 * Respaldo de la Caja MHC (Medellín Handball Cup) en Google Sheets.
 * 1) Pega este código en Extensiones → Apps Script de tu hoja.
 * 2) Ejecuta la función "configurar" una vez (crea las pestañas).
 * 3) Implementar → Nueva implementación → Aplicación web
 *    (Ejecutar como: Yo · Quién tiene acceso: Cualquier usuario).
 * 4) Copia la URL que termina en /exec y pégala en la app.
 */

var VENTAS = 'Ventas';
var CIERRES = 'Cierres';
var RESUMEN = 'Resumen diario';
var PRODUCTOS = 'Por producto';

var COL_VENTAS = ['Fecha', 'Caja', 'Hora', 'Venta', 'Producto', 'Cantidad', 'Precio', 'Subtotal', 'Pago', 'Estado', 'Celular', 'Recibido'];
var COL_CIERRES = ['Fecha', 'Caja', 'Base', 'Efectivo', 'QR', 'Total vendido', 'N.º ventas', 'Efectivo esperado', 'Efectivo contado', 'Diferencia caja', 'Faltante inventario', 'Estado', 'Detalle inventario', 'Celular', 'Actualizado'];

function configurar() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var v = hoja_(ss, VENTAS, COL_VENTAS);
  var c = hoja_(ss, CIERRES, COL_CIERRES);
  v.getRange('A:A').setNumberFormat('@');
  c.getRange('A:A').setNumberFormat('@');
  v.getRange('F:H').setNumberFormat('0');
  v.getRange('G:H').setNumberFormat('$#,##0');
  c.getRange('C:F').setNumberFormat('$#,##0');
  c.getRange('H:K').setNumberFormat('$#,##0');

  var r = ss.getSheetByName(RESUMEN) || ss.insertSheet(RESUMEN);
  r.clear();
  r.getRange('A1').setFormula(
    '=IFERROR(QUERY(Ventas!A:L,"select A, B, sum(H) where J = \'OK\' and A is not null group by A, B pivot I label sum(H) \'\'",1),"Sin ventas todavía")');
  var p = ss.getSheetByName(PRODUCTOS) || ss.insertSheet(PRODUCTOS);
  p.clear();
  p.getRange('A1').setFormula(
    '=IFERROR(QUERY(Ventas!A:L,"select A, B, E, sum(F), sum(H) where J = \'OK\' and A is not null group by A, B, E label sum(F) \'Unidades\', sum(H) \'Total\'",1),"Sin ventas todavía")');
  [r, p].forEach(function (s) { s.setFrozenRows(1); s.getRange('1:1').setFontWeight('bold'); });
  var hoja1 = ss.getSheetByName('Hoja 1') || ss.getSheetByName('Sheet1');
  if (hoja1 && hoja1.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(hoja1);
  return 'Listo';
}

function hoja_(ss, nombre, cols) {
  var s = ss.getSheetByName(nombre) || ss.insertSheet(nombre);
  s.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold').setBackground('#2b1d15').setFontColor('#ffffff');
  s.setFrozenRows(1);
  return s;
}

function doGet() {
  return json_({ ok: true, msg: 'La hoja de la caja está lista.' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var body = JSON.parse(e.postData.contents || '{}');
    var lote = body.lote || [];
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var v = ss.getSheetByName(VENTAS) || hoja_(ss, VENTAS, COL_VENTAS);
    var c = ss.getSheetByName(CIERRES) || hoja_(ss, CIERRES, COL_CIERRES);
    var ventas = lote.filter(function (x) { return x.tipo === 'venta'; });
    var cierres = lote.filter(function (x) { return x.tipo === 'cierre'; });
    if (ventas.length) guardarVentas_(v, ventas);
    cierres.forEach(function (x) { guardarCierre_(c, x); });
    return json_({ ok: true, n: lote.length });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/* Una fila por producto vendido. Si la venta ya existe, solo se actualiza su estado (por ejemplo, Anulada). */
function guardarVentas_(s, ventas) {
  var last = s.getLastRow();
  var ids = last > 1 ? s.getRange(2, 4, last - 1, 1).getValues().map(function (r) { return String(r[0]); }) : [];
  var nuevas = [];
  ventas.forEach(function (x) {
    var filas = [];
    for (var i = 0; i < ids.length; i++) if (ids[i] === x.id) filas.push(i + 2);
    if (filas.length) {
      filas.forEach(function (f) { s.getRange(f, 10).setValue(x.estado); });
      return;
    }
    (x.items || []).forEach(function (l) {
      nuevas.push([x.fecha, x.caja, x.hora, x.id, l.n, l.q, l.p, l.q * l.p, x.pago, x.estado, x.cel || '', x.rc || '']);
    });
    ids.push(x.id);
  });
  if (nuevas.length) s.getRange(s.getLastRow() + 1, 1, nuevas.length, nuevas[0].length).setValues(nuevas);
}

/* Una fila por día y por caja. Si se reabre y se vuelve a cerrar, la fila se actualiza. */
function guardarCierre_(s, x) {
  var fila = [x.fecha, x.caja, x.base, x.ef, x.qr, x.tot, x.ventas, x.esperado,
    x.contado == null ? '' : x.contado, x.dif == null ? '' : x.dif, x.faltante, x.estado, x.detalle, x.cel || '', new Date()];
  var last = s.getLastRow();
  if (last > 1) {
    var k = s.getRange(2, 1, last - 1, 2).getDisplayValues();
    for (var i = 0; i < k.length; i++) {
      if (k[i][0] === x.fecha && k[i][1] === x.caja) {
        s.getRange(i + 2, 1, 1, fila.length).setValues([fila]);
        return;
      }
    }
  }
  s.getRange(last + 1, 1, 1, fila.length).setValues([fila]);
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
