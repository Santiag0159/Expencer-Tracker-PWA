import { createContext, useContext, useEffect, useState } from 'react'
import { mockExpenses } from '../data/mockExpenses'

const STORAGE_KEY = '@expensetracker/expenses'
const ExpensesContext = createContext(null)

function loadInitialExpenses() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) return mockExpenses

    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : mockExpenses
  } catch (error) {
    console.warn('No se pudieron leer los gastos desde localStorage:', error)
    return mockExpenses
  }
}

export function ExpensesProvider({ children }) {
  const [expenses, setExpenses] = useState(loadInitialExpenses)
  const [isLoaded] = useState(true)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses))
    } catch (error) {
      console.warn('No se pudieron guardar los gastos en localStorage:', error)
    }
  }, [expenses])

  const addExpense = (expense) => {
    const newExpense = { id: crypto.randomUUID(), ...expense }
    setExpenses((prev) => [newExpense, ...prev])
  }

  const removeExpense = (id) => {
    setExpenses((prev) => prev.filter((expense) => expense.id !== id))
  }

  return (
    <ExpensesContext.Provider
      value={{ expenses, isLoaded, addExpense, removeExpense }}
    >
      {children}
    </ExpensesContext.Provider>
  )
}

export function useExpenses() {
  const context = useContext(ExpensesContext)
  if (!context) {
    throw new Error('useExpenses debe usarse dentro de un ExpensesProvider')
  }
  return context
}