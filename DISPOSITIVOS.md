# Uso de Dispositivos - Sprint 4 (PWA)

## US #3: Captura y optimización de comprobantes

### Optimización de imágenes
Antes de guardar o subir el comprobante, la imagen seleccionada se procesa en el navegador mediante un elemento `<canvas>` y `toBlob()` con las siguientes reglas:
- **Ancho máximo:** 1200 px (manteniendo la proporción y sin agrandar imágenes más chicas).
- **Formato y compresión:** JPEG con calidad `0.6`.
- **Vista previa y memoria:** Se genera una URL temporal con `URL.createObjectURL()` y se libera con `URL.revokeObjectURL()` al quitar la foto, reemplazarla o cerrar el modal.

#### Comparativa de peso (prueba real)
| Imagen | Peso original | Peso optimizado | Reducción |
| --- | --- | --- | --- |
| Comprobante de prueba | 225 KB | 88 KB | ~61% |

---

### Comportamiento del atributo `capture="environment"` por dispositivo
Para la captura se implementaron dos `<input type="file" accept="image/*">` ocultos: uno con `capture="environment"` (botón **Fotografiar comprobante**) y otro sin `capture` (botón **Elegir de la galería**).

- **Computadora (Windows / Chrome):** El navegador ignora el atributo `capture` y abre el selector de archivos del sistema operativo en ambos botones.

- **Teléfono móvil (Android / Chrome en HTTPS):** Al tocar **Fotografiar comprobante**, el navegador abrió directamente la cámara trasera sin mostrar un diálogo de permisos propio del sitio (ya que el enfoque con `<input type="file" capture="environment">` delega la captura a la app nativa de cámara del sistema). Al tocar **Elegir de la galería**, abrió el selector de archivos/galería. Al cancelar la captura, el formulario continuó funcionando con normalidad.

---

## Subida de comprobantes y manejo sin conexión (US #4)

A diferencia de `addDoc()` de Firestore —que cuenta con caché local persistente y permite cerrar el formulario de inmediato sin esperar respuesta del servidor—, la subida de imágenes a Cloudinary requiere conexión activa para obtener la `secure_url`.

Para resolver este escenario sin bloquear la aplicación:

1. **Con conexión y con comprobante:** al presionar *Guardar*, el modal espera la respuesta de `uploadReceipt()`, muestra el estado `"Subiendo comprobante..."` y deshabilita los botones para evitar envíos duplicados. Una vez recibida la `secure_url`, llama a `addExpense()` pasando `receiptUrl` (nunca se guarda la imagen ni base64 en Firestore).
2. **Sin comprobante:** se llama directamente a `addExpense()` con `receiptUrl: null` y se cierra el formulario de forma inmediata, manteniendo el soporte offline del Sprint 3.
3. **Sin conexión o fallo en la subida:** si el dispositivo está offline al abrir el formulario, se avisa al usuario y se deshabilita la carga de fotos. Si la conexión se corta luego de seleccionar la imagen y falla `uploadReceipt()`, se captura el error, se reactiva el formulario y se ofrecen dos acciones explícitas: **Reintentar** o **Guardar sin comprobante** (`receiptUrl: null`).

## US #5: Sensor de Red

### 1. Qué sensor usamos y para qué
Usamos el sensor de **Red** (conectividad). En el Expense Tracker sirve para saber si el dispositivo tiene conexión y adaptar la app en consecuencia: cuando no hay red se avisa al usuario con un mensaje de "Sin conexión" y se deshabilitan los botones de cámara, galería y subida de comprobante, porque dependen de internet. Aun sin conexión, el usuario puede seguir guardando un gasto sin comprobante. Al volver la red, la app reacciona y vuelve a habilitar esas opciones.

Todo el acceso al sensor está encapsulado en el hook `src/hooks/useNetworkStatus.js`, de modo que las pantallas no usan `navigator` directamente.

### 2. API elegida y por qué
Se combinan dos APIs del navegador:

- **`navigator.onLine` con los eventos `online` y `offline`** (base): tiene soporte amplio en todos los navegadores y permite saber si hay conexión y reaccionar cuando cambia, sin recargar la página.
- **Network Information API (`navigator.connection`)** (complemento): aporta datos extra como el tipo de conexión estimado (`effectiveType`), la velocidad de bajada estimada (`downlink`) y el tiempo de ida y vuelta (`rtt`). Se escucha su evento `change` para mantener los datos actualizados.

Se eligió `navigator.onLine` como base porque funciona en todos los navegadores, y `navigator.connection` solo como extra porque no está disponible en todos. Sus valores son **estimaciones del navegador**, no mediciones exactas.

**Limitación importante:** en una PWA no se puede leer el nombre de la red Wi-Fi ni la intensidad de la señal. El navegador solo informa si hay conexión y, en algunos navegadores, una estimación de su calidad.

Además, `navigator.onLine` en `true` indica que el dispositivo está conectado a una red, pero **no garantiza que haya acceso real a internet**. Por eso el estado de red no reemplaza el manejo de errores de la subida de comprobantes (US #4A).

### 3. Permisos
Ninguno. Ni `navigator.onLine` ni `navigator.connection` piden permiso al usuario.

### 4. Tabla de compatibilidad
Resultados de pruebas reales en la PWA:

| Dispositivo / navegador | Versión | `navigator.onLine` + eventos | `navigator.connection` |
| --- | --- | --- | --- |
| Computadora (Windows) / Edge | (completar) | Funciona | Disponible (se observó tipo 4g, 8.8 Mbps, RTT 50 ms) |
| Computadora (Windows) / Brave | (completar) | Funciona | No disponible |
| Android / Chrome | (pendiente de probar) | (pendiente) | (pendiente) |
| iPhone / Safari | (pendiente de probar) | (pendiente) | (pendiente) |

Observación: Brave está basado en Chromium y aun así no ofrece `navigator.connection` en nuestra prueba, por lo que no alcanza con asumir que está disponible en todos los navegadores Chromium.

### 5. Qué pasa si no está disponible
Si el navegador no ofrece `navigator.connection` (por ejemplo, Brave en nuestra prueba), el hook devuelve `connection: null` y no registra el listener de `change`. La app **no se rompe**: sigue informando si hay conexión mediante `navigator.onLine` y los eventos `online` y `offline`, y las pantallas solo pierden los datos extra.

### 6. Diferencia con React Native
En React Native no existe `navigator.onLine` como en el navegador. Se usa la librería **NetInfo** (`@react-native-community/netinfo`), que hay que instalar y que accede a la información de red del sistema operativo del teléfono. Además de saber si hay conexión, permite distinguir el tipo de red (por ejemplo, Wi-Fi o datos móviles) y consultar si hay acceso real a internet. En la PWA, en cambio, estamos limitados a lo que el navegador expone.

### 7. Capturas
![Edge: conectado, con datos de conexión](capturas/edge-connection.jpeg)
![Brave: conectado, sin navigator.connection](capturas/brave-sin-connection.jpeg)
![Estado fuera de línea](capturas/offline.jpeg)

## Captura personalizada con `getUserMedia()` vs. cámara del sistema (Bonus)

Para mejorar el encuadre de tickets se implementó `CameraCapture` usando `navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })` con un recuadro guía superpuesto sobre el `<video>` y captura mediante `<canvas>`.

| Criterio | Captura personalizada (`getUserMedia()`) | Cámara del sistema (`<input capture="environment">`) |
| :--- | :--- | :--- |
| **Guía visual de encuadre** | Permite dibujar un recuadro guía sobre la vista en vivo para alinear el ticket. | Usa la interfaz estándar del sistema operativo, sin guías propias de la app. |
| **Flujo dentro de la PWA** | No abandona la aplicación ni suspende la pestaña en dispositivos con poca RAM. | Abre una actividad externa de cámara; en algunos móviles Android puede recargar la PWA al volver. |
| **Controles de hardware** | Básicos (depende de los constraints soportados por el navegador; sin flash/zoom nativo salvo APIs avanzadas). | Acceso completo a flash, zoom táctil, enfoque macro, modo noche y HDR del fabricante. |
| **Permisos y contexto seguro** | Requiere permiso explícito de cámara en el navegador y contexto seguro (`HTTPS` o `localhost`). | Delega el permiso a la app de cámara nativa del teléfono. |

Como respaldo ante equipos sin webcam o permisos denegados, el componente captura el error y ofrece volver al selector nativo del sistema o a la galería.

