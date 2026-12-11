import { useState } from 'react'
import ExpenseCard from '../components/ExpenseCard'
import NewExpenseModal from '../components/NewExpenseModal'
import { useExpenses } from '../context/ExpensesContext'

const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
})

function ExpensesScreen() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const { expenses } = useExpenses()
  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0)


  return (
    <section aria-labelledby="expenses-title">
      <div className="page-heading">
        <p className="eyebrow">Tu actividad</p>
        <h1 id="expenses-title">Gastos recientes</h1>
        <p className="page-subtitle">
          {expenses.length} gastos · {currencyFormatter.format(total)} en total
        </p>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          style={{
            marginTop: 12,
            minHeight: 44,
            padding: '0 16px',
            backgroundColor: '#2a514b',
            color: '#ffffff',
            border: 'none',
            borderRadius: 8,
            fontSize: 16,
            fontWeight: 'bold',
            cursor: 'pointer',
          }}
        >
          + Nuevo Gasto
        </button>
      </div>
      {expenses.length === 0 ? (
        <div className="empty-state">
          <p>No hay gastos registrados todavía.</p>
          <p>Tocá "+ Nuevo Gasto" para cargar tu primer movimiento.</p>
        </div>
      ) : (
        <ul className="expense-list" aria-label="Lista de gastos">
          {expenses.map((expense) => (
            <li key={expense.id}>
              <ExpenseCard expense={expense} />
            </li>
          ))}
        </ul>
      )}


      <NewExpenseModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </section>
  )
}

export default ExpensesScreen