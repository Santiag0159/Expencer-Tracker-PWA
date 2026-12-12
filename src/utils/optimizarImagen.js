const MAX_ANCHO = 1200;
const CALIDAD_JPEG = 0.6;

export function optimizarImagen(archivo) {
  return new Promise((resolve, reject) => {
    if (!archivo || !archivo.type.startsWith('image/')) {
      reject(new Error('El archivo seleccionado no es una imagen válida.'));
      return;
    }

    const urlTemporal = URL.createObjectURL(archivo);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(urlTemporal);

      let ancho = img.width;
      let alto = img.height;

      if (ancho > MAX_ANCHO) {
        const proporcion = MAX_ANCHO / ancho;
        ancho = MAX_ANCHO;
        alto = Math.round(alto * proporcion);
      }

      const canvas = document.createElement('canvas');
      canvas.width = ancho;
      canvas.height = alto;

      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, ancho, alto);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('No se pudo optimizar la imagen.'));
            return;
          }

          resolve({
            blob,
            pesoOriginalKB: Math.round(archivo.size / 1024),
            pesoOptimizadoKB: Math.round(blob.size / 1024),
          });
        },
        'image/jpeg',
        CALIDAD_JPEG
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(urlTemporal);
      reject(new Error('No se pudo leer la imagen seleccionada.'));
    };

    img.src = urlTemporal;
  });
}