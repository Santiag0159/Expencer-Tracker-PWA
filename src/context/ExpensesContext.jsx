import { createContext, useContext, useEffect, useState } from "react";
import { collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc, updateDoc, writeBatch } from "firebase/firestore";
import { db } from "../services/firebase";
import { normalizeAmount } from "../utils/expenses";

const ExpensesContext = createContext();

async function normalizeStoredExpenses(documents) {
  const changes = [];

  for (const documentSnapshot of documents) {
    const data = documentSnapshot.data({ serverTimestamps: "estimate" });
    const amount = normalizeAmount(data.amount);

    if (amount === null || amount <= 0) {
      changes.push({ type: "delete", ref: documentSnapshot.ref });
    } else if (typeof data.amount !== "number" || data.amount !== amount) {
      changes.push({ type: "update", ref: documentSnapshot.ref, amount });
    }
  }

  for (let index = 0; index < changes.length; index += 500) {
    const batch = writeBatch(db);

    for (const change of changes.slice(index, index + 500)) {
      if (change.type === "delete") {
        batch.delete(change.ref);
      } else {
        batch.update(change.ref, { amount: change.amount });
      }
    }

    await batch.commit();
  }
}

export function ExpensesProvider({ children }) {
  const [expenses, setExpenses] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [syncError, setSyncError] = useState("");

  useEffect(() => {
    let migrationInProgress = false;
    let isActive = true;
    const gastosQuery = collection(db, "expenses");

    const unsubscribe = onSnapshot(
      gastosQuery,
      (snapshot) => {
        const listaActualizada = snapshot.docs
          .map((documento) => {
            const data = documento.data({ serverTimestamps: "estimate" });
            const amount = normalizeAmount(data.amount);
            return {
              ...data,
              id: documento.id,
              description: data.description ?? data.title,
              amount: amount !== null && amount > 0 ? amount : null,
              createdAt: data.createdAt?.toDate
                ? data.createdAt.toDate().toISOString()
                : new Date().toISOString(),
            };
          })
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        setExpenses(listaActualizada);
        setIsLoaded(true);

        if (
          !snapshot.metadata.fromCache &&
          !snapshot.metadata.hasPendingWrites &&
          !migrationInProgress
        ) {
          migrationInProgress = true;
          normalizeStoredExpenses(snapshot.docs)
            .then(() => {
              if (isActive) setSyncError("");
            })
            .catch((error) => {
              console.error("Error al normalizar los gastos guardados: ", error);
              if (isActive) {
                setSyncError(
                  "No se pudieron normalizar los gastos guardados. Revisá los permisos de Firestore."
                );
              }
            })
            .finally(() => {
              migrationInProgress = false;
            });
        }
      },
      (error) => {
        console.error("Error al cargar los gastos: ", error);
        if (isActive) {
          setSyncError("No se pudieron cargar los gastos desde Firestore.");
        }
      }
    );

    return () => {
      isActive = false;
      unsubscribe();
    };
  }, []);

  const addExpense = (nuevoGasto) => {
    const description = nuevoGasto.description ?? nuevoGasto.title;
    const amount = normalizeAmount(nuevoGasto.amount);

    if (!description || amount === null || amount <= 0) {
      console.error("No se puede guardar el gasto: descripción o monto inválido.");
      return null;
    }

    // El id se genera en el momento, aunque no haya conexión.
    const expenseRef = doc(collection(db, "expenses"));

    setDoc(expenseRef, {
      description,
      amount,
      category: nuevoGasto.category,
      notes: nuevoGasto.notes || "",
      receiptUrl: nuevoGasto.receiptUrl ?? null,
      receiptPending: nuevoGasto.receiptPending ?? false,
      createdAt: serverTimestamp(),
    }).catch((error) => {
      console.error("Error al guardar el gasto: ", error);
    });

    return expenseRef.id;
  };

  const removeExpense = async (id) => {
    try {
      await deleteDoc(doc(db, "expenses", id));
    } catch (error) {
      console.error("Error al eliminar el gasto: ", error);
    }
  };

  const updateExpense = async (id, cambios) => {
  try {
    await updateDoc(doc(db, "expenses", id), cambios);
  } catch (error) {
    console.error("Error al actualizar el gasto: ", error);
    throw error;
  }
 };

  return (
    <ExpensesContext.Provider
      value={{ expenses, isLoaded, syncError, addExpense, removeExpense, updateExpense }}
    >
      {children}
    </ExpensesContext.Provider>
  );
}

export const useExpenses = () => useContext(ExpensesContext);