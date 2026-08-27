import Icon from "./Icon";

const navItems = [
  { key: "home", label: "홈", icon: "home" },
  { key: "itinerary", label: "일정", icon: "calendar" },
  { key: "expenses", label: "경비", icon: "wallet" },
  { key: "checklist", label: "준비물", icon: "checklist" },
];

function NavBar({ current, onNavigate }) {
  const renderItem = (item) => {
    const isActive = current === item.key;
    return (
      <button
        key={item.key}
        type="button"
        className={`nav-item${isActive ? " is-active" : ""}`}
        aria-label={item.label}
        aria-current={isActive ? "page" : undefined}
        onClick={() => onNavigate(item.key)}
      >
        <span className="nav-item-icon">
          <Icon name={item.icon} size={20} />
        </span>
        <span className="nav-item-label">{item.label}</span>
      </button>
    );
  };

  return (
    <>
      <nav className="bottom-nav" aria-label="주요 메뉴">
        {navItems.map(renderItem)}
      </nav>
      <nav className="sidebar-nav" aria-label="주요 메뉴">
        <span className="sidebar-brand" aria-hidden="true">
          <Icon name="plane" size={18} />
        </span>
        {navItems.map(renderItem)}
      </nav>
    </>
  );
}

export default NavBar;
