import { Link } from 'react-router-dom'
import CategoryBadge from './CategoryBadge'
import { getCategoryIcon } from '../data/categories'
import { formatAmount } from '../utils/expenses'
import { getReceiptThumbnail } from '../services/cloudinary'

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
          {expense.receiptPending && (
            <span className="receipt-pending">⏳ Comprobante pendiente</span>
          )}
        </span>
      </span>
      {expense.receiptUrl && (
        <img
          src={getReceiptThumbnail(expense.receiptUrl, 200)}
          alt={`Comprobante de ${expense.description}`}
          className="expense-card-thumb"
          loading="lazy"
        />
      )}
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