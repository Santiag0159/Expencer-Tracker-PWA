import { useEffect, useRef, useState } from 'react';

export default function CameraCapture({ onCapture, onCancel, onFallbackSystemCamera }) {
  const videoRef = useRef(null);
  const [cameraError, setCameraError] = useState('');
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let activeStream = null;
    let isMounted = true;

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          'Tu navegador no permite acceso directo a la cámara en este contexto (requiere HTTPS o localhost).'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (!isMounted) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        activeStream = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        if (!isMounted) return;
        if (err.name === 'NotAllowedError') {
          setCameraError('Permiso de cámara denegado. Habilitalo en el navegador o usá la galería.');
        } else if (err.name === 'NotFoundError') {
          setCameraError('No se detectó ninguna cámara disponible en este dispositivo.');
        } else {
          setCameraError('No se pudo iniciar la cámara personalizada.');
        }
      }
    }

    startCamera();

    return () => {
      isMounted = false;
      if (activeStream) {
        activeStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setCameraError('No se pudo capturar la imagen.');
          return;
        }
        const file = new File([blob], `ticket-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        onCapture(file);
      },
      'image/jpeg',
      0.92
    );
  };

  return (
    <div className="camera-capture-box">
      {cameraError ? (
        <div className="camera-error-state">
          <p className="form-error">{cameraError}</p>
          <div className="receipt-actions">
            {onFallbackSystemCamera && (
              <button
                type="button"
                className="btn-receipt"
                onClick={onFallbackSystemCamera}
              >
                Subir desde la galería
              </button>
            )}
            <button
              type="button"
              className="btn-receipt btn-receipt-secondary"
              onClick={onCancel}
            >
              Cerrar
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="camera-viewport">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              onLoadedMetadata={() => setIsReady(true)}
              className="camera-video"
            />
            <div className="camera-guide-overlay" aria-hidden="true">
              <div className="camera-guide-frame">
                <span className="camera-guide-label">Encuadrá el ticket acá</span>
              </div>
            </div>
          </div>

          <div className="receipt-actions">
            <button
              type="button"
              className="btn-receipt"
              onClick={handleCapture}
              disabled={!isReady}
            >
              {isReady ? '📸 Capturar ticket' : 'Iniciando cámara...'}
            </button>
            <button
              type="button"
              className="btn-receipt btn-receipt-secondary"
              onClick={onCancel}
            >
              Cancelar
            </button>
          </div>
        </>
      )}
    </div>
  );
}