import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useExpenses } from '../context/ExpensesContext';
import { normalizeAmount } from '../utils/expenses';
import { optimizarImagen } from '../utils/optimizarImagen';
import { uploadReceipt } from '../services/cloudinary';
import { savePendingReceipt } from '../services/pendingReceipts';
import useNetworkStatus from '../hooks/useNetworkStatus';
import CameraCapture from './CameraCapture';
import '../styles/NewExpenseModal.css';

const DEFAULT_CATEGORIES = [
  'Alimentación',
  'Transporte',
  'Servicios',
  'Ocio',
  'Salud',
  'Otros',
];

export default function NewExpenseModal({ isOpen, onClose }) {
  const dialogRef = useRef(null);
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const { addExpense, updateExpense } = useExpenses();
  const { isOnline } = useNetworkStatus();

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [receiptBlob, setReceiptBlob] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [receiptStats, setReceiptStats] = useState(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadFailed, setUploadFailed] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      dialog.showModal();
    } else {
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const clearReceipt = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setReceiptBlob(null);
    setPreviewUrl('');
    setReceiptStats(null);
    setUploadFailed(false);
    setIsCameraOpen(false);
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  };

  const resetAndClose = () => {
    setDescription('');
    setAmount('');
    setCategory('');
    setNotes('');
    setError('');
    setUploadFailed(false);
    setIsCameraOpen(false);
    clearReceipt();
    onClose();
  };

  const processImageFile = async (archivo) => {
    if (!archivo) return;

    setError('');
    setUploadFailed(false);
    setIsCameraOpen(false);
    setIsProcessingImage(true);

    try {
      const { blob, pesoOriginalKB, pesoOptimizadoKB } = await optimizarImagen(archivo);

      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }

      const nuevaUrl = URL.createObjectURL(blob);
      setReceiptBlob(blob);
      setPreviewUrl(nuevaUrl);
      setReceiptStats({ pesoOriginalKB, pesoOptimizadoKB });
    } catch (err) {
      setError(err.message || 'No se pudo procesar el comprobante.');
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleImageChange = async (e) => {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    await processImageFile(archivo);
  };

  const validateFields = () => {
    const trimmedDescription = description.trim();
    if (!trimmedDescription) {
      setError('El nombre del gasto no puede estar vacío.');
      return null;
    }

    const parsedAmount = normalizeAmount(amount);
    if (parsedAmount === null || parsedAmount <= 0) {
      setError('El monto debe ser un número mayor a cero.');
      return null;
    }

    if (!category) {
      setError('Seleccioná una categoría.');
      return null;
    }

    return {
      description: trimmedDescription,
      amount: parsedAmount,
      category,
      notes: notes.trim(),
    };
  };

  const saveExpense = (datosValidos, receiptUrl, receiptPending = false) => {
    const expenseId = addExpense({
      description: datosValidos.description,
      amount: datosValidos.amount,
      category: datosValidos.category,
      date: new Date().toISOString().split('T')[0],
      notes: datosValidos.notes,
      receiptUrl,
      receiptPending,
    });

    resetAndClose();
    return expenseId;
  };

  // Guarda el gasto marcado como "comprobante pendiente" y deja la foto
  // en IndexedDB para subirla cuando vuelva la conexión.
  const queueReceipt = async (datosValidos) => {
    const blob = receiptBlob;
    const expenseId = saveExpense(datosValidos, null, true);
    if (!expenseId) return;

    try {
      await savePendingReceipt(expenseId, blob);
    } catch (err) {
      console.error('No se pudo guardar el comprobante pendiente: ', err);
      updateExpense(expenseId, { receiptPending: false }).catch(() => {});
      window.alert(
        'El gasto se guardó, pero no se pudo guardar el comprobante en este dispositivo.'
      );
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isUploading || isProcessingImage) return;

    const datosValidos = validateFields();
    if (!datosValidos) return;

    setError('');
    setUploadFailed(false);

    if (!receiptBlob) {
      saveExpense(datosValidos, null);
      return;
    }

    // Sin conexión: no intentamos subir, dejamos el comprobante en la cola.
    if (!isOnline) {
      await queueReceipt(datosValidos);
      return;
    }

    setIsUploading(true);

    try {
      const secureUrl = await uploadReceipt(receiptBlob);
      saveExpense(datosValidos, secureUrl);
    } catch (err) {
      setUploadFailed(true);
      setError(
        err.message ||
          'No se pudo subir el comprobante. Revisá tu conexión e intentá nuevamente.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveWithoutReceipt = () => {
    if (isUploading || isProcessingImage) return;

    const datosValidos = validateFields();
    if (!datosValidos) return;

    saveExpense(datosValidos, null);
  };

  const handleQueueForLater = async () => {
    if (isUploading || isProcessingImage || !receiptBlob) return;

    const datosValidos = validateFields();
    if (!datosValidos) return;

    await queueReceipt(datosValidos);
  };

  const handleDialogCancel = (e) => {
    if (isUploading) {
      e.preventDefault();
      return;
    }
    resetAndClose();
  };

  return createPortal(
    <dialog ref={dialogRef} className="bottom-sheet" onCancel={handleDialogCancel}>
      <form onSubmit={handleSubmit} className="expense-form" noValidate>
        <h2>Nuevo Gasto</h2>

        {error && <p className="form-error">{error}</p>}

        {uploadFailed && !isUploading && (
          <div className="receipt-actions">
            <button type="submit" className="btn-receipt">
              Reintentar
            </button>
            <button
              type="button"
              className="btn-receipt btn-receipt-secondary"
              onClick={handleQueueForLater}
            >
              Guardar y subir después
            </button>
            <button
              type="button"
              className="btn-receipt btn-receipt-secondary"
              onClick={handleSaveWithoutReceipt}
            >
              Guardar sin comprobante
            </button>
          </div>
        )}

        <div className="form-group">
          <label htmlFor="expenseName">Nombre del gasto</label>
          <input
            type="text"
            id="expenseName"
            name="name"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={isUploading}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="expenseAmount">Monto</label>
          <input
            type="text"
            id="expenseAmount"
            name="amount"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            disabled={isUploading}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="expenseCategory">Categoría</label>
          <select
            id="expenseCategory"
            name="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            disabled={isUploading}
            required
          >
            <option value="">Seleccionar...</option>
            {DEFAULT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="expenseNotes">Nota</label>
          <textarea
            id="expenseNotes"
            name="notes"
            rows={3}
            maxLength={200}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={isUploading}
          />
        </div>

        <div className="form-group">
          <label>Comprobante (opcional)</label>
          {!isOnline && (
            <p className="offline-warning" role="status">
              Sin conexión: podés sacar la foto igual. El comprobante se guarda en el dispositivo y se sube solo cuando vuelva internet.
            </p>
          )}
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleImageChange}
            hidden
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            hidden
          />

          {isCameraOpen ? (
            <CameraCapture
              onCapture={processImageFile}
              onCancel={() => setIsCameraOpen(false)}
              onFallbackSystemCamera={() => {
                setIsCameraOpen(false);
                cameraInputRef.current?.click();
              }}
            />
          ) : !previewUrl ? (
            <div className="receipt-actions">
              <button
                type="button"
                className="btn-receipt"
                onClick={() => setIsCameraOpen(true)}
                disabled={isProcessingImage || isUploading}
              >
                📷 Fotografiar comprobante
              </button>
              <button
                type="button"
                className="btn-receipt btn-receipt-secondary"
                onClick={() => galleryInputRef.current?.click()}
                disabled={isProcessingImage || isUploading}
              >
                Elegir de la galería
              </button>
            </div>
          ) : (
            <div className="receipt-preview">
              <img src={previewUrl} alt="Vista previa del comprobante" />
              {receiptStats && (
                <p className="receipt-stats">
                  Original: {receiptStats.pesoOriginalKB} KB → Optimizada: {receiptStats.pesoOptimizadoKB} KB
                </p>
              )}
              <div className="receipt-actions">
                <button
                  type="button"
                  className="btn-receipt"
                  onClick={() => setIsCameraOpen(true)}
                  disabled={isProcessingImage || isUploading}
                >
                  Volver a tomar
                </button>
                <button
                  type="button"
                  className="btn-receipt btn-receipt-remove"
                  onClick={clearReceipt}
                  disabled={isProcessingImage || isUploading}
                >
                  Quitar
                </button>
              </div>
            </div>
          )}

          {isProcessingImage && <p className="receipt-stats">Optimizando imagen...</p>}
          {isUploading && (
            <p className="receipt-stats" role="status">
              Subiendo comprobante...
            </p>
          )}
        </div>

        <div className="button-group">
          <button
            type="button"
            className="btn-cancel"
            onClick={resetAndClose}
            disabled={isUploading}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="btn-save"
            disabled={isProcessingImage || isUploading}
          >
            {isUploading ? 'Subiendo comprobante...' : 'Guardar'}
          </button>
        </div>
      </form>
    </dialog>,
    document.body
  );
}