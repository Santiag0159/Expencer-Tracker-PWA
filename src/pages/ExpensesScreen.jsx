import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import ExpenseCard from '../components/ExpenseCard'
import CategoryBadge from '../components/CategoryBadge'
import NewExpenseModal from '../components/NewExpenseModal'
import CameraCapture from '../components/CameraCapture'
import { useExpenses } from '../context/ExpensesContext'
import { getCategoryIcon } from '../data/categories'
import { countInvalidAmounts, formatAmount, sumAmounts } from '../utils/expenses'
import useNetworkStatus from '../hooks/useNetworkStatus'
import { optimizarImagen } from '../utils/optimizarImagen'
import { getReceiptThumbnail, uploadReceipt } from '../services/cloudinary'

const dateFormatter = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

const hiddenFileInputStyle = {
  position: 'fixed',
  top: '-1000px',
  left: '-1000px',
  width: '1px',
  height: '1px',
  opacity: 0,
}

function ExpensesScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const { expenses, syncError, updateExpense, removeExpense } = useExpenses()
  const { isOnline } = useNetworkStatus()
  const [isUpdatingReceipt, setIsUpdatingReceipt] = useState(false)
  const [receiptError, setReceiptError] = useState('')
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isCameraOpen, setIsCameraOpen] = useState(false)
  const cameraInputRef = useRef(null)
  const galleryInputRef = useRef(null)

  useEffect(() => {
    setConfirmingDelete(false)
    setReceiptError('')
    setIsCameraOpen(false)
  }, [id])

  const invalidAmountCount = countInvalidAmounts(expenses)
  const expense = id
    ? expenses.find((item) => item.id === id)
    : undefined
  const total = sumAmounts(expenses)

  const processAndUploadReceipt = async (archivo) => {
    if (!archivo || !expense) return

    setReceiptError('')
    setIsCameraOpen(false)
    setIsUpdatingReceipt(true)

    try {
      const { blob } = await optimizarImagen(archivo)
      const secureUrl = await uploadReceipt(blob)
      await updateExpense(expense.id, { receiptUrl: secureUrl })
    } catch (err) {
      setReceiptError(err.message || 'No se pudo actualizar el comprobante.')
    } finally {
      setIsUpdatingReceipt(false)
    }
  }

  const handleReceiptChange = async (e) => {
    const archivo = e.target.files?.[0]
    if (!archivo) return
    await processAndUploadReceipt(archivo)
    e.target.value = ''
  }

  const handleRemoveReceipt = async () => {
    if (!expense) return

    setReceiptError('')
    setIsUpdatingReceipt(true)

    try {
      await updateExpense(expense.id, { receiptUrl: null })
    } catch {
      setReceiptError('No se pudo quitar el comprobante.')
    } finally {
      setIsUpdatingReceipt(false)
    }
  }

  const handleDeleteExpense = async () => {
    if (!expense || isDeleting) return

    setIsDeleting(true)
    try {
      await removeExpense(expense.id)
      navigate('/expenses', { replace: true })
    } finally {
      setIsDeleting(false)
    }
  }

  if (id && !expense) {
    return (
      <section className="not-found" aria-labelledby="expense-not-found">
        <h1 id="expense-not-found">No encontramos ese gasto</h1>
        <p>Es posible que el gasto ya no exista o que el enlace no sea válido.</p>
        <button
          className="back-button"
          type="button"
          onClick={() => navigate(-1)}
        >
          <span aria-hidden="true">←</span>
          Volver a la lista de gastos
        </button>
      </section>
    )
  }

  if (expense) {
    return (
      <section aria-labelledby="expense-detail-title">
        <button className="back-button" type="button" onClick={() => navigate(-1)}>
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
                {formatAmount(expense.amount)}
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
                {dateFormatter.format(
                  new Date(expense.date ? `${expense.date}T00:00:00` : expense.createdAt)
                )}
              </dd>
            </div>
            <div className="detail-field detail-notes">
              <dt>Notas</dt>
              <dd>{expense.notes || 'Sin notas'}</dd>
            </div>
            <div className="detail-field detail-receipt">
              <dt>Comprobante</dt>
              <dd>
                {expense.receiptUrl ? (
                  <a href={expense.receiptUrl} target="_blank" rel="noreferrer">
                    <img
                      src={getReceiptThumbnail(expense.receiptUrl, 800)}
                      alt={`Comprobante de ${expense.description}`}
                      className="detail-receipt-img"
                    />
                  </a>
                ) : (
                  <p className="detail-receipt-empty">Sin comprobante adjunto</p>
                )}

                {!isOnline && (
                  <p className="offline-warning" role="status">
                    Sin conexión: necesitás internet para subir o cambiar el comprobante.
                  </p>
                )}

                {receiptError && (
                  <p className="form-error" role="alert">
                    {receiptError}
                  </p>
                )}

                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleReceiptChange}
                  style={hiddenFileInputStyle}
                  tabIndex={-1}
                />
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleReceiptChange}
                  style={hiddenFileInputStyle}
                  tabIndex={-1}
                />

                {isCameraOpen ? (
                  <CameraCapture
                    onCapture={processAndUploadReceipt}
                    onCancel={() => setIsCameraOpen(false)}
                    onFallbackSystemCamera={() => {
                      setIsCameraOpen(false)
                      cameraInputRef.current?.click()
                    }}
                  />
                ) : (
                  <div className="detail-receipt-actions">
                    <button
                      type="button"
                      className="btn-receipt"
                      onClick={() => setIsCameraOpen(true)}
                      disabled={isUpdatingReceipt || !isOnline}
                    >
                      {isUpdatingReceipt
                        ? 'Subiendo...'
                        : expense.receiptUrl
                          ? '📷 Cambiar foto'
                          : '📷 Agregar foto'}
                    </button>
                    <button
                      type="button"
                      className="btn-receipt btn-receipt-secondary"
                      onClick={() => galleryInputRef.current?.click()}
                      disabled={isUpdatingReceipt || !isOnline}
                    >
                      Galería
                    </button>
                    {expense.receiptUrl && (
                      <button
                        type="button"
                        className="btn-receipt btn-receipt-remove"
                        onClick={handleRemoveReceipt}
                        disabled={isUpdatingReceipt}
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                )}
              </dd>
            </div>
          </dl>
          <div className="detail-danger-zone">
            {!confirmingDelete ? (
              <button
                type="button"
                className="btn-delete-expense"
                onClick={() => setConfirmingDelete(true)}
                disabled={isUpdatingReceipt}
              >
                Eliminar gasto
              </button>
            ) : (
              <div className="detail-delete-confirm">
                <p className="detail-delete-text">¿Seguro que querés eliminar este gasto?</p>
                <div className="detail-delete-actions">
                  <button
                    type="button"
                    className="btn-delete-expense"
                    onClick={handleDeleteExpense}
                    disabled={isDeleting}
                  >
                    {isDeleting ? 'Eliminando...' : 'Sí, eliminar'}
                  </button>
                  <button
                    type="button"
                    className="btn-delete-cancel"
                    onClick={() => setConfirmingDelete(false)}
                    disabled={isDeleting}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        </article>
      </section>
    )
  }

  return (
    <section aria-labelledby="expenses-title">
      <div className="page-heading">
        <p className="eyebrow">Tu actividad</p>
        <h1 id="expenses-title">Gastos recientes</h1>
        <p className="page-subtitle">
          {expenses.length} gastos · {formatAmount(total)} en total
        </p>
        {syncError && (
          <p className="page-subtitle" role="alert">
            {syncError}
          </p>
        )}
        {invalidAmountCount > 0 && (
          <p className="page-subtitle" role="alert">
            Hay {invalidAmountCount} gastos con un monto no válido. No se
            incluyen en el total; revisá esos registros en Firebase.
          </p>
        )}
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
          {expenses.map((item) => (
            <li key={item.id}>
              <ExpenseCard expense={item} />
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