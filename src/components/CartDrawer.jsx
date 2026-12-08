import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { formatIDR } from '../utils/format';

export default function CartDrawer() {
  const {
    tableNumber,
    items,
    itemCount,
    subtotal,
    serviceFee,
    total,
    updateQuantity,
    removeItem,
    isCartOpen,
    setIsCartOpen,
  } = useCart();
  const navigate = useNavigate();

  const handleCheckout = () => {
    setIsCartOpen(false);
    navigate('/checkout');
  };

  return (
    <>
      {/* Mobile Sticky Bottom Cart Bar */}
      {itemCount > 0 && !isCartOpen && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-30 p-3 bg-[#FFFCF6]/95 border-t border-[#E4DED2]">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="w-full flex items-center justify-between px-4 py-3.5 bg-[#174B38] text-[#FFFCF6] font-semibold text-sm cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-4 h-4" />
              <span>
                {itemCount} {itemCount === 1 ? 'Item' : 'Items'} · Table {tableNumber}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span>{formatIDR(total)}</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </button>
        </div>
      )}

      {/* Drawer Backdrop & Panel */}
      {isCartOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#252923]/55"
          onClick={() => setIsCartOpen(false)}
        >
          <aside
            className="w-full max-w-md h-full bg-[#FFFCF6] border-l border-[#E4DED2] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-[#E4DED2] flex items-center justify-between">
              <div>
                <h2 className="font-serif text-xl text-[#174B38]">Your Order</h2>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#77766F] mt-0.5">
                  Table No. {tableNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                aria-label="Close cart"
                className="w-9 h-9 flex items-center justify-center border border-[#E4DED2] text-[#252923] hover:bg-[#F5EFE5] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16">
                  <ShoppingBag className="w-10 h-10 text-[#77766F] mb-3 stroke-[1.5]" />
                  <p className="text-base font-semibold text-[#252923]">Your cart is empty</p>
                  <p className="text-sm text-[#77766F] mt-1 max-w-xs">
                    Browse our coffee and kitchen menu to add items for Table {tableNumber}.
                  </p>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.itemKey}
                    className="flex gap-3.5 pb-4 border-b border-[#E4DED2] last:border-b-0"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-20 h-20 object-cover bg-[#EDE2CC] shrink-0"
                    />
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[#252923] leading-snug">
                            {item.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => removeItem(item.itemKey)}
                            aria-label={`Remove ${item.name}`}
                            className="text-[#77766F] hover:text-[#F04438] transition-colors cursor-pointer p-0.5"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        {item.selectedOption && (
                          <p className="text-xs text-[#77766F] mt-0.5">{item.selectedOption}</p>
                        )}
                        {item.note && (
                          <p className="text-xs text-[#174B38] mt-0.5 italic">
                            Note: {item.note}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between mt-3">
                        <span className="text-sm font-semibold text-[#174B38]">
                          {formatIDR(item.price * item.quantity)}
                        </span>

                        <div className="inline-flex items-center border border-[#E4DED2]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.itemKey, -1)}
                            aria-label="Decrease quantity"
                            className="w-7 h-7 flex items-center justify-center hover:bg-[#F5EFE5] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.itemKey, 1)}
                            aria-label="Increase quantity"
                            className="w-7 h-7 flex items-center justify-center hover:bg-[#F5EFE5] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Totals */}
            {items.length > 0 && (
              <div className="p-5 bg-[#F5EFE5] border-t border-[#E4DED2] space-y-4">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#77766F]">
                    <span>Subtotal</span>
                    <span>{formatIDR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#77766F]">
                    <span>Service Charge (5%)</span>
                    <span>{formatIDR(serviceFee)}</span>
                  </div>
                  <div className="flex justify-between text-base font-semibold text-[#252923] pt-2 border-t border-[#E4DED2]">
                    <span>Total</span>
                    <span className="text-[#174B38]">{formatIDR(total)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCheckout}
                  className="w-full py-3.5 px-5 bg-[#174B38] text-[#FFFCF6] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#245B45] transition-colors cursor-pointer"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
