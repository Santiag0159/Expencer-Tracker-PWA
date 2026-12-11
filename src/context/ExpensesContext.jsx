import { createContext, useContext, useEffect, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "../services/firebase";

const ExpensesContext = createContext();

export function ExpensesProvider({ children }) {
  const [expenses, setExpenses] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const gastosQuery = query(
      collection(db, "expenses"),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(gastosQuery, (snapshot) => {
      const listaActualizada = snapshot.docs.map((documento) => {
        const data = documento.data({ serverTimestamps: "estimate" });
        return {
          id: documento.id,
          ...data,
          description: data.description || data.title || "",
          date:
            data.date ||
            (data.createdAt?.toDate
              ? data.createdAt.toDate().toISOString().split("T")[0]
              : ""),
          createdAt: data.createdAt?.toDate
            ? data.createdAt.toDate().toISOString()
            : new Date().toISOString(),
        };
      });

      setExpenses(listaActualizada);
      setIsLoaded(true);
    });

    return () => unsubscribe();
  }, []);

  const addExpense = async (nuevoGasto) => {
    await addDoc(collection(db, "expenses"), {
      description: nuevoGasto.description,
      amount: Number(nuevoGasto.amount),
      category: nuevoGasto.category,
      date: nuevoGasto.date,
      notes: nuevoGasto.notes || "",
      createdAt: serverTimestamp(),
    });
  };

  const updateExpense = async (id, updatedExpense) => {
    await updateDoc(doc(db, "expenses", id), {
      description: updatedExpense.description,
      amount: Number(updatedExpense.amount),
      category: updatedExpense.category,
      date: updatedExpense.date,
      notes: updatedExpense.notes || "",
    });
  };

  const removeExpense = async (id) => {
    try {
      await deleteDoc(doc(db, "expenses", id));
    } catch (error) {
      console.error("Error al eliminar el gasto: ", error);
    }
  };

  const getExpenseById = (id) => expenses.find((expense) => expense.id === id)

  return (
    <ExpensesContext.Provider
      value={{
        expenses,
        isLoaded,
        addExpense,
        updateExpense,
        removeExpense,
        getExpenseById,
      }}
    >
      {children}
    </ExpensesContext.Provider>
  );
}

export const useExpenses = () => useContext(ExpensesContext);