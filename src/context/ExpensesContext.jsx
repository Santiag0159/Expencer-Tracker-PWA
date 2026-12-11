import { createContext, useContext, useEffect, useState } from "react";
import {collection,addDoc,deleteDoc,doc,onSnapshot,orderBy,query,serverTimestamp,} from "firebase/firestore";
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

  const addExpense = (nuevoGasto) => {
    addDoc(collection(db, "expenses"), {
      title: nuevoGasto.title,
      amount: Number(nuevoGasto.amount),
      category: nuevoGasto.category,
      notes: nuevoGasto.notes || "",
      createdAt: serverTimestamp(),
    }).catch((error) => {
      console.error("Error al guardar el gasto: ", error);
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
      value={{ expenses, isLoaded, addExpense, removeExpense, getExpenseById }}
    >
      {children}
    </ExpensesContext.Provider>
  );
}

export const useExpenses = () => useContext(ExpensesContext);