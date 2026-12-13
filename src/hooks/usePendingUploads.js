import { useEffect, useRef } from 'react';
import { useExpenses } from '../context/ExpensesContext';
import useNetworkStatus from './useNetworkStatus';
import { uploadReceipt } from '../services/cloudinary';
import {
  getPendingReceipts,
  deletePendingReceipt,
} from '../services/pendingReceipts';

const RETRY_DELAY_MS = 30000;

// Recorre la cola: sube cada foto, actualiza el gasto y la borra de IndexedDB.
// Devuelve cuántas quedaron sin subir (para reintentar más tarde).
export async function processPendingQueue(upload, update) {
  const pending = await getPendingReceipts();
  let remaining = 0;

  for (const item of pending) {
    try {
      const receiptUrl = await upload(item.blob);
      await update(item.expenseId, { receiptUrl, receiptPending: false });
      await deletePendingReceipt(item.expenseId);
    } catch (error) {
      if (error?.code === 'not-found') {
        // El gasto se eliminó mientras esperaba: no hay nada que actualizar.
        await deletePendingReceipt(item.expenseId);
      } else {
        console.error('No se pudo subir el comprobante pendiente: ', error);
        remaining += 1;
      }
    }
  }

  return remaining;
}

export default function usePendingUploads() {
  const { updateExpense } = useExpenses();
  const { isOnline } = useNetworkStatus();
  const updateRef = useRef(updateExpense);
  const runningRef = useRef(false);

  useEffect(() => {
    updateRef.current = updateExpense;
  }, [updateExpense]);

  useEffect(() => {
    if (!isOnline) return undefined;

    let cancelled = false;
    let timerId;

    const run = async () => {
      if (runningRef.current) return;
      runningRef.current = true;

      try {
        const remaining = await processPendingQueue(uploadReceipt, (id, changes) =>
          updateRef.current(id, changes)
        );
        // Si algo falló (por ejemplo, hay red pero no internet real), reintenta.
        if (remaining > 0 && !cancelled) {
          timerId = setTimeout(run, RETRY_DELAY_MS);
        }
      } catch (error) {
        console.error('Error al procesar la cola de comprobantes: ', error);
      } finally {
        runningRef.current = false;
      }
    };

    run();

    return () => {
      cancelled = true;
      clearTimeout(timerId);
    };
  }, [isOnline]);
}