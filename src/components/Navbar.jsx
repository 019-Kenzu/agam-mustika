import { ShoppingBag, UtensilsCrossed } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { getLastOrderId } from '../services/orderService';

export default function Navbar() {
  const { tableNumber, itemCount, setIsCartOpen } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const lastOrderId = getLastOrderId();

  const handleSectionLink = (sectionId) => {
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FFFCF6]/95 backdrop-blur-sm border-b border-[#E4DED2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 md:h-20 flex items-center justify-between gap-4">
        {/* Left: Brand Logo */}
        <Link to="/" className="flex flex-col leading-none group">
          <span className="font-serif text-xl sm:text-2xl tracking-tight text-[#174B38] font-normal">
            AGAM MUSTIKA
          </span>
          <span className="text-[10px] sm:text-[11px] tracking-[0.22em] text-[#77766F] font-medium mt-0.5">
            COFFEE &amp; EATERY
          </span>
        </Link>

        {/* Center/Right: Table Badge + Navigation */}
        <div className="flex items-center gap-3 sm:gap-6 lg:gap-8">
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-[#EDE2CC] text-[#174B38] text-xs font-semibold tracking-wider uppercase">
            <UtensilsCrossed className="w-3.5 h-3.5" />
            <span>TABLE NO. {tableNumber}</span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#252923]">
            <button
              type="button"
              onClick={() => handleSectionLink('all-menu')}
              className="hover:text-[#174B38] transition-colors cursor-pointer"
            >
              Menu
            </button>
            <button
              type="button"
              onClick={() => handleSectionLink('our-story')}
              className="hover:text-[#174B38] transition-colors cursor-pointer"
            >
              Our Story
            </button>
            <Link
              to={lastOrderId ? `/tracking/${lastOrderId}` : '/tracking'}
              className="hover:text-[#174B38] transition-colors"
            >
              Order Status
            </Link>
          </nav>

          {/* Mobile Table Pill */}
          <div className="sm:hidden px-2.5 py-1 bg-[#EDE2CC] text-[#174B38] text-[11px] font-semibold tracking-wider uppercase">
            TBL {tableNumber}
          </div>

          {/* Cart Button */}
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label="Open shopping cart"
            className="relative inline-flex items-center gap-2 px-3.5 py-2 bg-[#174B38] text-[#FFFCF6] text-sm font-semibold hover:bg-[#245B45] transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">Cart</span>
            {itemCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-bold bg-[#F04438] text-[#FFFCF6]">
                {itemCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
