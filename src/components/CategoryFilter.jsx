import { CATEGORIES } from '../data/categories';

export default function CategoryFilter({ activeCategory, onSelectCategory }) {
  return (
    <section className="bg-[#F5EFE5] border-b border-[#E4DED2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#77766F] mb-1.5">
              Curated Selection
            </p>
            <h2 className="text-[28px] sm:text-[36px] font-semibold text-[#252923] tracking-tight leading-tight">
              Find Your Favorite
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
          {CATEGORIES.map((category) => {
            const isActive = activeCategory === category.id;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => onSelectCategory(category.id)}
                className={`shrink-0 px-4 sm:px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#174B38] text-[#FFFCF6]'
                    : 'bg-[#FFFCF6] text-[#252923] border border-[#E4DED2] hover:border-[#174B38]'
                }`}
              >
                {category.label}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
