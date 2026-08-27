import ChecklistAddForm from "../../components/checklist/ChecklistAddForm";
import ChecklistItem from "../../components/checklist/ChecklistItem";

function ChecklistPage({ checklistItems, onAddItem, onToggleItem, onUpdateItemTitle, onDeleteItem }) {
  const checkedCount = checklistItems.filter((item) => item.checked).length;
  const progress = checklistItems.length ? Math.round((checkedCount / checklistItems.length) * 100) : 0;

  return (
    <div className="page-checklist container">
      <h1 className="page-title">준비물</h1>
      <p className="text-secondary text-sm">여행에 필요한 준비물을 적어보세요.</p>

      <ChecklistAddForm onAdd={onAddItem} />

      <div className="checklist-progress-wrap">
        <div className="checklist-progress">
          <span className="text-secondary text-sm">
            {checkedCount} / {checklistItems.length} 완료
          </span>
          <span className="text-secondary text-sm">{progress}%</span>
        </div>
        <div className="checklist-progress-bar">
          <div
            className="checklist-progress-fill"
            style={{ "--progress": `${progress}%` }}
          />
        </div>
      </div>

      <div className="checklist">
        {checklistItems.length > 0 ? (
          checklistItems.map((item) => (
            <ChecklistItem
              key={item.id}
              item={item}
              onToggle={onToggleItem}
              onUpdateTitle={onUpdateItemTitle}
              onDelete={onDeleteItem}
            />
          ))
        ) : (
          <p className="text-secondary text-sm">아직 준비물이 없어요. 위에서 첫 준비물을 추가해보세요.</p>
        )}
      </div>
    </div>
  );
}

export default ChecklistPage;
