import '../styles/HomeScreen.css'
import { Link } from 'react-router-dom';
import NewExpenseModal from '../components/NewExpenseModal';
import { useExpenses } from '../context/ExpensesContext';
import { useState } from 'react';

const currencyFormatter = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
});

const HomeScreen = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const { expenses } = useExpenses();
    const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);

  return (
    <section className="dashboard-container" aria-labelledby="dashboard-title">
      <header className="dashboard-header">
        <p className="dashboard-eyebrow">Tu resumen</p>
        <h1 id="dashboard-title">Hola, bienvenido</h1>
        <p>Tené tus gastos bajo control, de un vistazo.</p>
      </header>

      <div className="dashboard-content">
        <article className="balance-card" aria-label="Resumen de gastos">
          <h2>Balance total</h2>
          <p className="balance">{currencyFormatter.format(total)}</p>
          <p className="movement-count">
            {expenses.length} {expenses.length === 1 ? 'movimiento' : 'movimientos'}
          </p>
        </article>

        <nav className="dashboard-actions" aria-label="Acciones de gastos">
          <button
            className="dashboard-action dashboard-action-primary"
            type="button"
            onClick={() => setIsModalOpen(true)}
          >
            <span className="dashboard-action-icon" aria-hidden="true">+</span>
            Agregar gasto
          </button>
          <Link className="dashboard-action dashboard-action-secondary" to="/expenses">
            Historial
            <span className="dashboard-action-icon" aria-hidden="true">→</span>
          </Link>
        </nav>
      </div>

      <NewExpenseModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </section>
  )
}

export default HomeScreen
