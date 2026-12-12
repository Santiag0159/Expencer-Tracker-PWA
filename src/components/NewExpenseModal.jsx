import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useExpenses } from '../context/ExpensesContext';
import { normalizeAmount } from '../utils/expenses';
import { optimizarImagen } from '../utils/optimizarImagen';
import useNetworkStatus from '../hooks/useNetworkStatus';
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
  const { addExpense } = useExpenses();
  const { isOnline } = useNetworkStatus();

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [error, setError] = useState('');

  const [receiptBlob, setReceiptBlob] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [receiptStats, setReceiptStats] = useState(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);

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
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  };

  const resetAndClose = () => {
    setDescription('');
    setAmount('');
    setCategory('');
    setError('');
    clearReceipt();
    onClose();
  };

  const handleImageChange = async (e) => {
    const archivo = e.target.files?.[0];
    e.target.value = '';

    if (!archivo) return;

    setError('');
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

  const handleSubmit = (e) => {
    e.preventDefault();

    const trimmedDescription = description.trim();
    if (!trimmedDescription) {
      setError('El nombre del gasto no puede estar vacío.');
      return;
    }

    const parsedAmount = normalizeAmount(amount);
    if (parsedAmount === null || parsedAmount <= 0) {
      setError('El monto debe ser un número mayor a cero.');
      return;
    }

    if (!category) {
      setError('Seleccioná una categoría.');
      return;
    }

    addExpense({
      description: trimmedDescription,
      amount: parsedAmount,
      category,
      date: new Date().toISOString().split('T')[0],
      notes: '',
    });

    resetAndClose();
  };

  return createPortal(
    <dialog ref={dialogRef} className="bottom-sheet" onCancel={resetAndClose}>
      <form onSubmit={handleSubmit} className="expense-form" noValidate>
        <h2>Nuevo Gasto</h2>

        {error && <p className="form-error">{error}</p>}

        <div className="form-group">
          <label htmlFor="expenseName">Nombre del gasto</label>
          <input
            type="text"
            id="expenseName"
            name="name"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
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
          <label>Comprobante (opcional)</label>
          {!isOnline && (
            <p className="offline-warning" role="status">
              Sin conexión: la carga de comprobantes está deshabilitada. Podés guardar el gasto sin comprobante igualmente.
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

          {!previewUrl ? (
            <div className="receipt-actions">
              <button
                type="button"
                className="btn-receipt"
                onClick={() => cameraInputRef.current?.click()}
                disabled={isProcessingImage || !isOnline}
              >
                📷 Fotografiar comprobante
              </button>
              <button
                type="button"
                className="btn-receipt btn-receipt-secondary"
                onClick={() => galleryInputRef.current?.click()}
                disabled={isProcessingImage || !isOnline}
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
                  onClick={() => cameraInputRef.current?.click()}
                  disabled={isProcessingImage || !isOnline}
                >
                  Volver a tomar
                </button>
                <button
                  type="button"
                  className="btn-receipt btn-receipt-remove"
                  onClick={clearReceipt}
                  disabled={isProcessingImage}
                >
                  Quitar
                </button>
              </div>
            </div>
          )}

          {isProcessingImage && <p className="receipt-stats">Optimizando imagen...</p>}
        </div>

        <div className="button-group">
          <button type="button" className="btn-cancel" onClick={resetAndClose}>
            Cancelar
          </button>
          <button type="submit" className="btn-save" disabled={isProcessingImage}>
            Guardar
          </button>
        </div>
      </form>
    </dialog>,
    document.body
  );
}