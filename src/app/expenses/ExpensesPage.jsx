import { useState } from "react";
import ExpenseSummary from "../../components/expenses/ExpenseSummary";
import ExpenseCard from "../../components/expenses/ExpenseCard";
import ExpenseModal from "../../components/expenses/ExpenseModal";
import Icon from "../../components/common/Icon";
import { calcTotalExpense } from "../../data/mockData";

function ExpensesPage({ expenseItems, onAddExpense, onUpdateExpense, onDeleteExpense }) {
  const [modalState, setModalState] = useState({ open: false, editingItem: null });

  const openAddModal = () => setModalState({ open: true, editingItem: null });
  const openEditModal = (item) => setModalState({ open: true, editingItem: item });
  const closeModal = () => setModalState({ open: false, editingItem: null });

  const handleSubmitExpense = (values) => {
    if (modalState.editingItem) {
      onUpdateExpense(modalState.editingItem.id, values);
    } else {
      onAddExpense({ id: `expense-${Date.now()}`, ...values });
    }
    closeModal();
  };

  const handleDeleteExpense = (id) => {
    onDeleteExpense(id);
  };

  return (
    <div className="page-expenses container">
      <h1 className="page-title">경비</h1>

      <div className="expenses-layout">
        <ExpenseSummary total={calcTotalExpense(expenseItems)} />

        <div className="expense-list">
          {expenseItems.length > 0 ? (
            <>
              <div className="expenses-add-row">
                <button type="button" className="btn btn-outline" onClick={openAddModal}>
                  <Icon name="plus" size={16} /> 경비 추가
                </button>
              </div>
              {expenseItems.map((item, index) => (
                <ExpenseCard
                  key={item.id}
                  item={item}
                  tone={index % 2 === 0 ? "sky" : "green"}
                  onEdit={openEditModal}
                  onDelete={handleDeleteExpense}
                />
              ))}
            </>
          ) : (
            <div className="expenses-empty">
              <p className="text-secondary text-sm">아직 등록된 경비가 없어요 ✈️</p>
              <button type="button" className="btn btn-primary" onClick={openAddModal}>
                + 첫 경비 추가
              </button>
            </div>
          )}
        </div>
      </div>

      <ExpenseModal
        open={modalState.open}
        onClose={closeModal}
        onSubmit={handleSubmitExpense}
        initialValues={modalState.editingItem}
      />
    </div>
  );
}

export default ExpensesPage;
