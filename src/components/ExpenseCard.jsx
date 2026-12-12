import { Link } from 'react-router-dom'
import CategoryBadge from './CategoryBadge'
import { getCategoryIcon } from '../data/categories'
import { formatAmount } from '../utils/expenses'

function ExpenseCard({ expense }) {
  return (
    <Link className="expense-card" to={`/expenses/${expense.id}`}>
      <span className="expense-icon" aria-hidden="true">
        {getCategoryIcon(expense.category)}
      </span>
      <span className="expense-card-copy">
        <span className="expense-card-title">{expense.description}</span>
        <span className="expense-card-meta">
          <CategoryBadge>{expense.category}</CategoryBadge>
        </span>
      </span>
      <span className="expense-card-amount">
        {formatAmount(expense.amount)}
      </span>
      <span className="expense-card-arrow" aria-hidden="true">
        ›
      </span>
    </Link>
  )
}

export default ExpenseCard