# Caja MHC · Medellín Handball Cup

App para el celular: ventas de **Cafetería** y de **Entradas y parqueo** (dos cajas separadas), con inventario diario, cobro en efectivo (con vuelto) o QR, deshacer, cierre del día con cuadre y envío automático a Google Sheets.

## Archivos

| Archivo | Para qué |
|---|---|
| `index.html` | La app |
| `sw.js`, `manifest.json`, `icons/` | Permiten instalarla en el celular y abrirla sin internet |
| `apps-script/Codigo.gs` | Script que va en tu hoja de Google (copiarlo y pegarlo allá) |

## Paso 1: la hoja de Google (unos 10 minutos)

1. Crea una hoja nueva en Google Sheets, por ejemplo "Caja MHC".
2. Ve a **Extensiones → Apps Script**. Borra lo que aparece, pega el contenido de `apps-script/Codigo.gs` y guarda (ícono de disquete).
3. Arriba, elige la función **configurar** y presiona **Ejecutar**. Acepta los permisos (Google dice que la app "no está verificada": es tu propio script; ve a *Configuración avanzada → Ir a…*). Esto crea las pestañas.
4. Presiona **Implementar → Nueva implementación**. En el engranaje elige **Aplicación web**.
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario**
5. Presiona **Implementar** y copia la **URL de la aplicación web**, la que termina en `/exec`.

## Paso 2: pegar la URL en la app

En cada celular: **Ajustes → Google Sheets → Dirección del script**, pega la URL. Arriba, el indicador pasa a "Hoja al día".
(O pégala una sola vez en `index.html`, en la línea `const SHEETS_URL='';`, y así ningún celular tiene que configurarla.)

## Paso 3: instalarla en cada celular

- **Android (Chrome):** abre el enlace, menú ⋮ → **Agregar a pantalla principal** o **Instalar app**.
- **iPhone (Safari):** abre el enlace, Compartir → **Agregar a inicio**.

Luego, en **Ajustes → Este celular**: el de Coti con su nombre y **Solo cafetería**; el tuyo con **Solo entradas**.

## Cómo se vende

1. Toca los productos (cada toque suma uno; el número rojo es la cantidad).
2. Si pagan en efectivo con billete, toca el billete en **Recibe** y la app muestra el vuelto. Si pagan exacto, no toques nada.
3. Toca **Efectivo** o **QR Bancolombia**. Listo. Si te equivocas, toca **Deshacer** en el aviso de abajo (queda como anulada y vuelve al carrito).

Si un producto no tiene precio (entradas y parqueadero), al tocarlo la app lo pide una vez y lo guarda.

## Qué verás en la hoja

- **Ventas:** una fila por producto vendido, con fecha, caja, hora, pago, estado y celular. Las anuladas quedan marcadas.
- **Cierres:** una fila por día y por caja con base, efectivo, QR, efectivo esperado y contado, diferencia y faltante de inventario. Si se reabre y se vuelve a cerrar un día, la fila se actualiza.
- **Resumen diario:** efectivo y QR por día y por caja.
- **Por producto:** unidades y dinero por producto, por día y por caja.

## Si algo falla

- **"N por enviar" no baja a cero:** revisa la señal y que la URL termina en `/exec`. Las ventas no se pierden: quedan en el celular y se envían solas.
- **Faltan datos en la hoja:** *Ajustes → Reenviar todo el historial*. La hoja ignora las ventas repetidas.
- **Cambiaste el script:** *Implementar → Administrar implementaciones → editar → Versión: nueva*. Así se conserva la misma URL.
- **Cambiaste `index.html`:** súbelo otra vez y cambia `caja-v6` en `sw.js` por `caja-v7`. Los celulares reciben la versión nueva la próxima vez que abran la app con internet.
