import { ArrowDownRight } from 'lucide-react';
import boardGameImg from '../assets/Kafe Board Game Agam Mustika.png';
import warkopImg from '../assets/warkop.png';

export default function Hero() {
  const scrollToMenu = () => {
    document.getElementById('all-menu')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="bg-[#FFFCF6] border-b border-[#E4DED2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left: Editorial Copy (7 cols on desktop) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-3 text-xs font-semibold tracking-[0.18em] uppercase text-[#77766F]">
              <span className="w-8 h-px bg-[#174B38]" />
              <span>Self-Order Table Service</span>
            </div>

            <h1 className="font-serif text-[38px] sm:text-[52px] lg:text-[72px] leading-[1.05] text-[#174B38] tracking-tight">
              A little break, <br className="hidden sm:inline" />a better day.
            </h1>

            <p className="text-base sm:text-lg text-[#77766F] leading-[1.6] max-w-xl">
              Discover your favorite coffee, delicious meals, and little moments worth enjoying at
              Agam Mustika.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={scrollToMenu}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#174B38] text-[#FFFCF6] text-[15px] font-semibold hover:bg-[#245B45] transition-colors cursor-pointer"
              >
                <span>Explore Our Menu</span>
                <ArrowDownRight className="w-4 h-4" />
              </button>
              <a
                href="#customer-favorites"
                className="px-5 py-3.5 text-[15px] font-semibold text-[#174B38] border border-[#E4DED2] hover:border-[#174B38] transition-colors"
              >
                Customer Favorites
              </a>
            </div>
          </div>

          {/* Right: Asymmetric Editorial Photography (5 cols on desktop) */}
          <div className="lg:col-span-5">
            <div className="grid grid-cols-12 gap-3 sm:gap-4 items-end">
              <div className="col-span-8 aspect-[4/5] overflow-hidden bg-[#EDE2CC]">
                <img
                  src={boardGameImg}
                  alt="Agam Mustika Coffee & Board Game Lounge"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="col-span-4 space-y-3 sm:space-y-4">
                <div className="aspect-[3/4] overflow-hidden bg-[#EDE2CC]">
                  <img
                    src={warkopImg}
                    alt="Agam Mustika Warkop"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="bg-[#EDE2CC] p-3 sm:p-4">
                  <p className="text-[11px] uppercase tracking-[0.15em] text-[#77766F] font-semibold">
                    Daily Roast
                  </p>
                  <p className="font-serif text-lg sm:text-xl text-[#174B38] mt-0.5">
                    07:00 — 22:00
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
