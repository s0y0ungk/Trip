import Icon from "./Icon";

function Header() {
  return (
    <header className="app-header">
      <div className="container app-header-inner flex items-center justify-between">
        <span className="logo">
          <Icon name="plane" size={16} className="logo-icon" />
          TRIP
        </span>
      </div>
    </header>
  );
}

export default Header;
