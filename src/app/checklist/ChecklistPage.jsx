import ChecklistItem from "../../components/checklist/ChecklistItem";
import { checklistItems } from "../../data/mockData";

function ChecklistPage({ checkedIds, onToggleItem }) {
  const progress = checklistItems.length
    ? Math.round((checkedIds.length / checklistItems.length) * 100)
    : 0;

  return (
    <div className="page-checklist container">
      <h1 className="page-title">준비물</h1>

      <div className="checklist-progress-wrap">
        <div className="checklist-progress">
          <span className="text-secondary text-sm">
            {checkedIds.length} / {checklistItems.length} 완료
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
              checked={checkedIds.includes(item.id)}
              onToggle={onToggleItem}
            />
          ))
        ) : (
          <p className="text-secondary text-sm">아직 준비물이 없어요.</p>
        )}
      </div>
    </div>
  );
}

export default ChecklistPage;
