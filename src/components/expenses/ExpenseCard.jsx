import ItemMenu from "../common/ItemMenu";
import { formatWon } from "../../data/mockData";
import { getExpenseCategoryInfo } from "../../utils/expenses";

function ExpenseCard({ item, tone, onEdit, onDelete }) {
  const category = getExpenseCategoryInfo(item.category);

  return (
    <div className="expense-item card card-hover">
      <span className={`expense-item-icon is-${tone}`} aria-hidden="true">
        {category.icon}
      </span>
      <div className="expense-item-body">
        <span className="expense-item-label">{item.title}</span>
        {item.memo && <span className="expense-item-memo">{item.memo}</span>}
      </div>
      <span className="expense-item-amount">{formatWon(item.amount)}</span>
      <ItemMenu
        label={item.title}
        confirmText="이 경비를 삭제할까요?"
        onEdit={() => onEdit(item)}
        onDelete={() => onDelete(item.id)}
      />
    </div>
  );
}

export default ExpenseCard;
