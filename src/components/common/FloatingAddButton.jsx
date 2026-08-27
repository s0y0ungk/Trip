import Icon from "./Icon";

function FloatingAddButton({ onClick, label = "장소 추가하기" }) {
  return (
    <button type="button" className="fab" aria-label={label} onClick={onClick}>
      <Icon name="plus" size={24} strokeWidth={2} />
    </button>
  );
}

export default FloatingAddButton;
