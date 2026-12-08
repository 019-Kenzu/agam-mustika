import { Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import Hero from '../components/Hero';
import ProductCard from '../components/ProductCard';
import ProductDetail from '../components/ProductDetail';
import { PRODUCTS } from '../data/products';

export default function CustomerHome() {
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);

  const favoriteProducts = useMemo(
    () => PRODUCTS.filter((p) => p.isFavorite),
    []
  );

  const filteredProducts = useMemo(() => {
    return PRODUCTS.filter((product) => {
      const matchesCategory =
        activeCategory === 'all' || product.category === activeCategory;
      const matchesSearch =
        !searchQuery.trim() ||
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery]);

  return (
    <main className="pb-20 md:pb-0">
      <Hero />

      {/* Featured Menu: Customer Favorites */}
      <section id="customer-favorites" className="bg-[#FFFCF6] border-b border-[#E4DED2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#77766F] mb-1.5">
                Most Ordered
              </p>
              <h2 className="text-[28px] sm:text-[38px] font-semibold text-[#252923] tracking-tight leading-tight">
                Customer Favorites
              </h2>
            </div>
            <p className="text-sm text-[#77766F] max-w-sm">
              Crafted daily with single-origin beans and fresh kitchen ingredients.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10">
            {favoriteProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelect={setSelectedProduct}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Editorial Story Interlude */}
      <section id="our-story" className="bg-[#EDE2CC] border-b border-[#E4DED2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#77766F] mb-2">
                Our Story
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#174B38] leading-tight">
                Slow mornings, honest ingredients, and warm hospitality.
              </h2>
            </div>
            <div className="lg:col-span-7 text-sm sm:text-base text-[#252923]/85 leading-[1.7] space-y-4">
              <p>
                Agam Mustika began with a simple idea: a neighborhood coffee house where
                specialty Indonesian beans meet thoughtful comfort food. Every cup is dialed in
                each morning, and every plate is prepared to order from our open kitchen.
              </p>
              <p className="text-[#77766F] text-sm">
                Scan, order at your own pace, and let our team bring everything right to your
                table.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* All Menu Section */}
      <section id="all-menu" className="bg-[#FFFCF6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8 sm:mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#77766F] mb-1.5">
                Full Selection
              </p>
              <h2 className="text-[28px] sm:text-[38px] font-semibold text-[#252923] tracking-tight leading-tight">
                Explore Our Menu
              </h2>
            </div>

            {/* Search Input */}
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-[#77766F] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search coffee, pasta, pastry..."
                className="w-full pl-10 pr-9 py-2.5 text-sm bg-[#FFFCF6] border border-[#E4DED2] text-[#252923] placeholder:text-[#77766F] focus:outline-none focus:border-[#174B38]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#77766F] hover:text-[#252923] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="py-16 text-center border border-[#E4DED2] bg-[#F5EFE5]">
              <p className="text-base font-semibold text-[#252923]">No menu items found</p>
              <p className="text-sm text-[#77766F] mt-1">
                Try another keyword or switch back to All Menu.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('all');
                }}
                className="mt-4 px-5 py-2.5 bg-[#174B38] text-[#FFFCF6] text-sm font-semibold cursor-pointer"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelect={setSelectedProduct}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <ProductDetail
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </main>
  );
}
