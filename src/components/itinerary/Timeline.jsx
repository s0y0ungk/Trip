import Icon from "../common/Icon";
import ScheduleCard from "./ScheduleCard";
import { getCategoryInfo } from "../../utils/schedule";

function Timeline({ items, variant = "compact", placesList = [], onEdit, onDelete }) {
  return (
    <div className="timeline">
      {items.map((item, index) => {
        const tone = index % 2 === 0 ? "is-sky" : "is-green";
        const category = getCategoryInfo(item.category);
        const place = item.placeId ? placesList.find((candidate) => candidate.id === item.placeId) : null;

        if (variant === "full") {
          return (
            <ScheduleCard
              key={item.id}
              item={item}
              category={category}
              place={place}
              tone={tone}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          );
        }

        return (
          <div className="timeline-item" key={item.id}>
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
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default Timeline;
