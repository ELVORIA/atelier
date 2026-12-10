import { ShoppingBag } from 'lucide-react';
import { buildHash, type ActiveRoute } from '../utils/router';

export type { ActiveRoute };

interface NavbarProps {
  brandName: string;
  activeRoute: ActiveRoute;
  cartCount: number;
  onNavigate: (route: ActiveRoute) => void;
  onOpenCart: () => void;
}

export function Navbar({
  brandName,
  activeRoute,
  cartCount,
  onNavigate,
  onOpenCart,
}: NavbarProps) {
  const navItems: { route: ActiveRoute; label: string }[] = [
    { route: 'store', label: 'Bộ sưu tập' },
    { route: 'orders', label: 'Tra cứu đơn' },
    { route: 'policies', label: 'Chính sách' },
    { route: 'admin', label: 'Quản trị' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-zinc-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <a
          href={buildHash({ route: 'store' })}
          onClick={(e) => {
            e.preventDefault();
            onNavigate('store');
          }}
          className="font-serif text-xl sm:text-2xl font-semibold tracking-wide text-zinc-950 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-950"
        >
          {brandName}
        </a>

        {/* Zone 2: 4 Concise Single-Line Text Navigation Links */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600"
        >
          {navItems.map((item) => {
            const isActive =
              activeRoute === item.route || (activeRoute === 'checkout' && item.route === 'store');
            return (
              <a
                key={item.route}
                href={buildHash({ route: item.route })}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.route);
                }}
                className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-950 ${
                  isActive
                    ? 'text-zinc-950 border-zinc-950'
                    : 'text-zinc-600 border-transparent hover:text-zinc-950 hover:border-zinc-300'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action (Shopping Bag) */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-950 text-white text-xs sm:text-sm font-medium hover:bg-zinc-800 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Giỏ hàng</span>
            <span className="font-mono tabular-nums">({cartCount})</span>
          </button>
        </div>
      </div>

      {/* Compact single-row mobile nav bar (kept slim <= 40px to respect 15% mobile sticky cap) */}
      <nav
        aria-label="Điều hướng di động"
        className="md:hidden flex items-center justify-around border-t border-zinc-100 px-3 h-9 text-xs font-medium text-zinc-600 bg-white overflow-x-auto"
      >
        {navItems.map((item) => (
          <a
            key={item.route}
            href={buildHash({ route: item.route })}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(item.route);
            }}
            className={`whitespace-nowrap shrink-0 px-2 py-1 ${
              activeRoute === item.route ? 'text-zinc-950 font-semibold' : 'text-zinc-600'
            }`}
          >
            {item.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
