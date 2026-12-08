import { Plus } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatIDR } from '../utils/format';

export default function ProductCard({ product, onSelect }) {
  const { addItem } = useCart();

  const handleQuickAdd = (e) => {
    e.stopPropagation();
    if (!product.available) return;
    const defaultOption = product.options?.[0] || '';
    addItem(product, 1, '', defaultOption);
  };

  return (
    <article
      onClick={() => onSelect(product)}
      className="group flex flex-col justify-between bg-[#FFFCF6] cursor-pointer"
    >
      <div>
        {/* Product Image */}
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EDE2CC] mb-3.5">
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${
              !product.available ? 'opacity-60 grayscale-[35%]' : ''
            }`}
          />

          {product.promoBadge && product.available && (
            <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#F04438] text-[#FFFCF6] text-[11px] font-bold uppercase tracking-wider">
              {product.promoBadge}
            </span>
          )}

          {!product.available && (
            <div className="absolute inset-0 bg-[#252923]/35 flex items-center justify-center">
              <span className="px-3.5 py-1.5 bg-[#FFFCF6] text-[#252923] text-xs font-bold uppercase tracking-widest">
                Sold Out
              </span>
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="space-y-1.5">
          <h3 className="text-[16px] sm:text-[18px] font-semibold text-[#252923] leading-snug group-hover:text-[#174B38] transition-colors">
            {product.name}
          </h3>
          <p className="text-[13px] sm:text-sm text-[#77766F] leading-relaxed line-clamp-2">
            {product.description}
          </p>
        </div>
      </div>

      {/* Price & Add to Cart */}
      <div className="pt-4 mt-2 flex items-center justify-between gap-2 border-t border-[#E4DED2]/70">
        <div className="flex items-baseline gap-2">
          <span className="text-[15px] sm:text-base font-semibold text-[#174B38]">
            {formatIDR(product.price)}
          </span>
          {product.originalPrice && (
            <span className="text-xs text-[#77766F] line-through">
              {formatIDR(product.originalPrice)}
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={!product.available}
          onClick={handleQuickAdd}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors ${
            product.available
              ? 'bg-[#174B38] text-[#FFFCF6] hover:bg-[#245B45] cursor-pointer'
              : 'bg-[#E4DED2] text-[#77766F] cursor-not-allowed'
          }`}
        >
          {product.available ? (
            <>
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </>
          ) : (
            <span>Sold Out</span>
          )}
        </button>
      </div>
    </article>
  );
}
