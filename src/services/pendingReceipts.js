
const DB_NAME = 'expense-tracker-offline';
const STORE_NAME = 'pendingReceipts';
const DB_VERSION = 1;

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'expenseId' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function runRequest(mode, action) {
  return openDatabase().then(
    (db) =>
      new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, mode);
        const request = action(transaction.objectStore(STORE_NAME));
        transaction.oncomplete = () => {
          db.close();
          resolve(request.result);
        };
        transaction.onerror = () => {
          db.close();
          reject(transaction.error);
        };
        transaction.onabort = () => {
          db.close();
          reject(transaction.error);
        };
      })
  );
}

// Guarda/remplaza el comprobante pendiente de un gasto.
export function savePendingReceipt(expenseId, blob) {
  return runRequest('readwrite', (store) =>
    store.put({ expenseId, blob, savedAt: Date.now() })
  );
}

// Devuelve todos los comprobantes pendientes
export function getPendingReceipts() {
  return runRequest('readonly', (store) => store.getAll());
}

// Borra un comprobante
export function deletePendingReceipt(expenseId) {
  return runRequest('readwrite', (store) => store.delete(expenseId));
}