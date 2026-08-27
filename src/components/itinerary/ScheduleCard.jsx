import Icon from "../common/Icon";
import ItemMenu from "../common/ItemMenu";

function ScheduleCard({ item, category, place, tone, onEdit, onDelete }) {
  return (
    <div className="timeline-item">
      <span className="timeline-time">{item.time || ""}</span>

      <div className="timeline-marker">
        <span className={`timeline-dot ${tone}`}>{category.icon}</span>
        <span className="timeline-line" />
      </div>

      <div className="timeline-content">
        <div className="timeline-content-main">
          <span className="timeline-title">{item.title}</span>
          {item.description && <span className="timeline-desc">{item.description}</span>}
          {place && (
            <span className="timeline-place">
              <Icon name="mapPin" size={11} />
              {place.name}
            </span>
          )}
        </div>

        <div className="timeline-content-side">
          <ItemMenu
            label={item.title}
            confirmText="일정을 삭제할까요?"
            onEdit={() => onEdit(item)}
            onDelete={() => onDelete(item.id)}
          />
        </div>
      </div>
    </div>
  );
}

export default ScheduleCard;
