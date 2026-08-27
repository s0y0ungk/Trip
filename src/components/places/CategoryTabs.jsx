function CategoryTabs({ categories, active, onSelect }) {
  return (
    <div className="category-tabs" role="tablist" aria-label="카테고리 선택">
      {categories.map((category) => {
        const isActive = category === active;
        return (
          <button
            key={category}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`chip${isActive ? " is-active" : ""}`}
            onClick={() => onSelect(category)}
          >
            {category}
          </button>
        );
      })}
    </div>
  );
}

export default CategoryTabs;
