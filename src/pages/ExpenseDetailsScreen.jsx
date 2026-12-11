import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import CategoryBadge from '../components/CategoryBadge'
import NewExpenseModal from '../components/NewExpenseModal'
import { useExpenses } from '../context/ExpensesContext'
import { getCategoryIcon } from '../data/categories'

const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
})

const dateFormatter = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

function ExpenseDetailsScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { getExpenseById, removeExpense } = useExpenses()
  const [isEditOpen, setIsEditOpen] = useState(false)
  const expense = getExpenseById(id)

  if (!expense) {
    return (
      <section className="not-found" aria-labelledby="expense-not-found">
        <h1 id="expense-not-found">No encontramos ese gasto</h1>
        <p>Es posible que el gasto ya no exista o que el enlace no sea válido.</p>
        <button
          className="back-button"
          type="button"
          onClick={() => navigate('/expenses')}
        >
          <span aria-hidden="true">←</span>
          Volver a la lista de gastos
        </button>
      </section>
    )
  }

  const handleDelete = () => {
    const confirmed = window.confirm(
      `¿Querés borrar el gasto "${expense.description}"?`,
    )

    if (!confirmed) return

    removeExpense(expense.id)
    navigate('/expenses', { replace: true })
  }

  return (
    <section aria-labelledby="expense-detail-title">
      <button
        className="back-button"
        type="button"
        onClick={() => navigate(-1)}
      >
        <span aria-hidden="true">←</span>
        Volver
      </button>
      <article className="detail-card">
        <header className="detail-overview">
          <span className="expense-icon" aria-hidden="true">
            {getCategoryIcon(expense.category)}
          </span>
          <div>
            <h1 id="expense-detail-title">{expense.description}</h1>
            <p className="detail-amount">
              {currencyFormatter.format(expense.amount)}
            </p>
          </div>
        </header>
        <dl className="detail-fields">
          <div className="detail-field">
            <dt>Categoría</dt>
            <dd>
              <CategoryBadge>{expense.category}</CategoryBadge>
            </dd>
          </div>
          <div className="detail-field">
            <dt>Fecha</dt>
            <dd>
              {dateFormatter.format(new Date(`${expense.date}T00:00:00`))}
            </dd>
          </div>
          <div className="detail-field detail-notes">
            <dt>Notas</dt>
            <dd>{expense.notes || 'Sin notas'}</dd>
          </div>
        </dl>
        <footer className="detail-actions">
          <button
            className="edit-expense-button"
            type="button"
            onClick={() => setIsEditOpen(true)}
          >
            Editar gasto
          </button>
          <button
            className="delete-expense-button"
            type="button"
            onClick={handleDelete}
          >
            Borrar gasto
          </button>
        </footer>
      </article>
      {isEditOpen && (
        <NewExpenseModal
          isOpen
          onClose={() => setIsEditOpen(false)}
          expense={expense}
        />
      )}
    </section>
  )
}

export default ExpenseDetailsScreen
