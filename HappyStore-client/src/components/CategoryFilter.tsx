export interface CategoryItem {
  id: number;
  code: string;
  name: string;
  slug: string;
}

interface CategoryFilterProps {
  categories: CategoryItem[];
  selectedCategoryId: number | null;
  onSelectCategory: (categoryId: number | null) => void;
}

export function CategoryFilter({
  categories,
  selectedCategoryId,
  onSelectCategory,
}: CategoryFilterProps) {
  return (
    <section className="category-filter" aria-label="Lọc loại đồ chơi">
      <button
        type="button"
        onClick={() => onSelectCategory(null)}
        className={`category-filter__btn ${
          selectedCategoryId === null ? 'category-filter__btn--active' : ''
        }`}
      >
        <span>Tất cả</span>
      </button>

      {categories.map((cat) => {
        const isActive = selectedCategoryId === cat.id;
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelectCategory(cat.id)}
            className={`category-filter__btn ${
              isActive ? 'category-filter__btn--active' : ''
            }`}
          >
            <span className="category-filter__code">{cat.code}</span>
            <span>{cat.name}</span>
          </button>
        );
      })}
    </section>
  );
}