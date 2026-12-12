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
- **Teléfono móvil (PWA publicada en HTTPS):** *(Pendiente de completar al probar en Vercel: indicar si en Android Chrome / iOS Safari abrió directamente la cámara trasera al tocar "Fotografiar comprobante" y la galería en el otro botón).*