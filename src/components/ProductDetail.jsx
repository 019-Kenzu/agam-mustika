import { Minus, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useCart } from '../context/CartContext';
import { formatIDR } from '../utils/format';

const QUICK_NOTES = ['Tidak pedas', 'Less sugar', 'No ice', 'Extra sauce'];

export default function ProductDetail({ product, onClose }) {
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [selectedOption, setSelectedOption] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (product) {
      setQuantity(1);
      setSelectedOption(product.options?.[0] || '');
      setNote('');
    }
  }, [product]);

  if (!product) return null;

  const handleAddToCart = () => {
    if (!product.available) return;
    addItem(product, quantity, note, selectedOption);
    onClose();
  };

  const appendQuickNote = (chip) => {
    setNote((prev) => {
      if (!prev.trim()) return chip;
      if (prev.toLowerCase().includes(chip.toLowerCase())) return prev;
      return `${prev.trim()}, ${chip}`;
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#252923]/60 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto bg-[#FFFCF6] border border-[#E4DED2] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product detail"
          className="absolute top-3 right-3 z-10 w-9 h-9 bg-[#FFFCF6]/95 border border-[#E4DED2] flex items-center justify-center text-[#252923] hover:bg-[#EDE2CC] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Product Image */}
        <div className="w-full aspect-[16/10] sm:aspect-[16/9] bg-[#EDE2CC] overflow-hidden shrink-0">
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Content */}
        <div className="p-5 sm:p-7 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              {product.promoBadge && (
                <span className="inline-block mb-2 px-2.5 py-0.5 bg-[#F04438] text-[#FFFCF6] text-[11px] font-bold uppercase tracking-wider">
                  {product.promoBadge}
                </span>
              )}
              <h2 className="font-serif text-2xl sm:text-3xl text-[#174B38] leading-tight">
                {product.name}
              </h2>
            </div>
            <div className="text-right shrink-0">
              <p className="text-lg sm:text-xl font-semibold text-[#174B38]">
                {formatIDR(product.price)}
              </p>
              {product.originalPrice && (
                <p className="text-xs text-[#77766F] line-through">
                  {formatIDR(product.originalPrice)}
                </p>
              )}
            </div>
          </div>

          <p className="text-sm sm:text-[15px] text-[#77766F] leading-relaxed">
            {product.description}
          </p>

          {/* Options */}
          {product.options && product.options.length > 0 && (
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#252923]">
                Select Option
              </label>
              <div className="flex flex-wrap gap-2">
                {product.options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSelectedOption(opt)}
                    className={`px-3.5 py-2 text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                      selectedOption === opt
                        ? 'bg-[#174B38] text-[#FFFCF6] border-[#174B38]'
                        : 'bg-[#FFFCF6] text-[#252923] border-[#E4DED2] hover:border-[#174B38]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Special Notes */}
          <div className="space-y-2.5">
            <label
              htmlFor="product-note"
              className="block text-xs font-semibold uppercase tracking-wider text-[#252923]"
            >
              Special Notes (Optional)
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {QUICK_NOTES.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => appendQuickNote(chip)}
                  className="px-2.5 py-1 text-xs bg-[#F5EFE5] text-[#252923] border border-[#E4DED2] hover:border-[#174B38] transition-colors cursor-pointer"
                >
                  + {chip}
                </button>
              ))}
            </div>
            <textarea
              id="product-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Less sugar, no ice, extra sauce..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FFFCF6] border border-[#E4DED2] text-[#252923] placeholder:text-[#77766F] focus:outline-none focus:border-[#174B38]"
            />
          </div>

          {/* Quantity & Add to Cart */}
          <div className="pt-2 border-t border-[#E4DED2] flex items-center justify-between gap-4">
            <div className="inline-flex items-center border border-[#E4DED2] bg-[#FFFCF6]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-11 h-11 flex items-center justify-center text-[#252923] hover:bg-[#F5EFE5] transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center text-sm font-semibold text-[#252923]">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Increase quantity"
                className="w-11 h-11 flex items-center justify-center text-[#252923] hover:bg-[#F5EFE5] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!product.available}
              onClick={handleAddToCart}
              className={`flex-1 py-3.5 px-6 text-sm sm:text-[15px] font-semibold transition-colors ${
                product.available
                  ? 'bg-[#174B38] text-[#FFFCF6] hover:bg-[#245B45] cursor-pointer'
                  : 'bg-[#E4DED2] text-[#77766F] cursor-not-allowed'
              }`}
            >
              {product.available
                ? `Add to Cart — ${formatIDR(product.price * quantity)}`
                : 'Sold Out'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
