import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useExpenses } from '../context/ExpensesContext';
import '../styles/NewExpenseModal.css';

const DEFAULT_CATEGORIES = [
  'Alimentación',
  'Transporte',
  'Servicios',
  'Ocio',
  'Salud',
  'Otros',
];

const getToday = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .split('T')[0];

export default function NewExpenseModal({ isOpen, onClose, expense = null }) {
  const dialogRef = useRef(null);
  const { addExpense, updateExpense } = useExpenses();

  const [description, setDescription] = useState(() => expense?.description || '');
  const [amount, setAmount] = useState(() =>
    expense?.amount != null ? String(expense.amount) : '',
  );
  const [category, setCategory] = useState(() => expense?.category || '');
  const [date, setDate] = useState(() => expense?.date || getToday());
  const [notes, setNotes] = useState(() => expense?.notes || '');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      dialog.showModal();
    } else {
      dialog.close();
    }
  }, [isOpen]);

  const resetAndClose = () => {
    setDescription('');
    setAmount('');
    setCategory('');
    setDate('');
    setNotes('');
    setError('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSaving) return;

    const trimmedDescription = description.trim();
    if (!trimmedDescription) {
      setError('El nombre del gasto no puede estar vacío.');
      return;
    }

    const parsedAmount = Number(amount.replace(',', '.'));
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('El monto debe ser un número mayor a cero.');
      return;
    }

    if (!category) {
      setError('Seleccioná una categoría.');
      return;
    }

    if (!date) {
      setError('Seleccioná una fecha.');
      return;
    }

    setIsSaving(true);
    setError('');

    try {
      const updatedExpense = {
        description: trimmedDescription,
        amount: parsedAmount,
        category,
        date,
        notes: notes.trim(),
      };

      if (expense) {
        await updateExpense(expense.id, updatedExpense);
      } else {
        await addExpense(updatedExpense);
      }

      resetAndClose();
    } catch (saveError) {
      console.error('Error al guardar el gasto:', saveError);
      setError('No se pudo guardar el gasto. Revisá tu conexión e intentá de nuevo.');
    } finally {
      setIsSaving(false);
    }
  };

  return createPortal(
    <dialog ref={dialogRef} className="bottom-sheet" onCancel={resetAndClose}>
      <form onSubmit={handleSubmit} className="expense-form" noValidate>
        <h2>{expense ? 'Editar gasto' : 'Nuevo Gasto'}</h2>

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
          <label htmlFor="expenseDate">Fecha</label>
          <input
            type="date"
            id="expenseDate"
            name="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="expenseNotes">Notas</label>
          <textarea
            id="expenseNotes"
            name="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows="3"
          />
        </div>

        <div className="button-group">
          <button type="button" className="btn-cancel" onClick={resetAndClose}>
            Cancelar
          </button>
          <button type="submit" className="btn-save" disabled={isSaving}>
            {isSaving ? 'Guardando...' : expense ? 'Guardar cambios' : 'Guardar'}
          </button>
        </div>
      </form>
    </dialog>,
    document.body
  );
}