import { useMemo, useState } from 'react';
import { ArrowDownRight, Search } from 'lucide-react';
import type { PolicyKey, Product, ProductCategory } from '../types/store';
import { formatVnd } from '../utils/format';

interface StorefrontProps {
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onOpenPolicy: (policy: PolicyKey) => void;
}

const CATEGORY_TABS: { key: 'all' | ProductCategory; label: string }[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'ao-khoac', label: 'Áo khoác' },
  { key: 'so-mi-len', label: 'Sơ mi & Len' },
  { key: 'quan-au', label: 'Quần âu' },
  { key: 'dam-vay', label: 'Đầm & Váy' },
];

export function Storefront({
  products,
  onSelectProduct,
  onQuickAdd,
  onOpenPolicy,
}: StorefrontProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | ProductCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const activeProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = products
      .filter((p) => p.active)
      .filter((p) => (selectedCategory === 'all' ? true : p.category === selectedCategory))
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.material.toLowerCase().includes(q)
      );

    if (sortBy === 'price-asc') {
      return [...filtered].sort((a, b) => a.priceVnd - b.priceVnd);
    }
    if (sortBy === 'price-desc') {
      return [...filtered].sort((a, b) => b.priceVnd - a.priceVnd);
    }
    return filtered;
  }, [products, selectedCategory, searchQuery, sortBy]);

  const heroProduct = products[0];

  const scrollToCatalog = () => {
    const el = document.getElementById('bo-suu-tap');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <main>
      {/* Section 1: Editorial 2-Column Split Hero */}
      <section className="border-b border-zinc-200 bg-[#FAFAFA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between py-2">
              <div>
                <p className="text-xs font-medium tracking-[0.14em] text-zinc-500 mb-5">
                  Bộ sưu tập Thu – Đông 2026 · Thiết kế ứng dụng tại Việt Nam
                </p>
                <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.08] font-medium text-zinc-950 mb-6">
                  Phom dáng tối giản từ chất liệu tự nhiên
                </h1>
                <p className="text-base text-zinc-600 leading-relaxed max-w-xl mb-8">
                  Tập trung vào đường cắt cân bằng, vải len cừu nguyên chất, lanh hữu cơ và lụa
                  cupro cho nhu cầu mặc thường nhật bền bỉ. Mọi mức giá niêm yết đều đã bao gồm
                  thuế GTGT (VAT 8%).
                </p>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={scrollToCatalog}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-zinc-950 text-white text-sm font-medium hover:bg-zinc-800 transition-colors duration-150 whitespace-nowrap shrink-0"
                  >
                    <span>Khám phá bộ sưu tập</span>
                    <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                  {heroProduct && (
                    <button
                      type="button"
                      onClick={() => onSelectProduct(heroProduct)}
                      className="px-6 py-3 border border-zinc-300 bg-white text-zinc-900 text-sm font-medium hover:border-zinc-950 transition-colors duration-150 whitespace-nowrap shrink-0"
                    >
                      Xem thiết kế nổi bật
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-zinc-200 grid grid-cols-3 gap-6 text-xs text-zinc-600">
                <div>
                  <p className="font-mono tabular-nums text-sm font-medium text-zinc-950 mb-1">
                    VAT 8%
                  </p>
                  <p>Đã bao gồm trong mọi giá niêm yết</p>
                </div>
                <div>
                  <p className="font-mono tabular-nums text-sm font-medium text-zinc-950 mb-1">
                    14 ngày
                  </p>
                  <p>Đổi kích cỡ & hoàn tiền khi lỗi</p>
                </div>
                <div>
                  <p className="font-mono tabular-nums text-sm font-medium text-zinc-950 mb-1">
                    4 cổng
                  </p>
                  <p>VietQR, Visa, PayPal & MoMo</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[340px] lg:min-h-[480px] bg-zinc-100 border border-zinc-200 overflow-hidden">
                {heroProduct && !failedImages[heroProduct.id] ? (
                  <img
                    src={heroProduct.imageUrl}
                    alt={heroProduct.name}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [heroProduct.id]: true }))
                    }
                    className="w-full h-full object-cover object-center"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-zinc-100">
                    <span className="font-serif text-2xl text-zinc-700">SỢI ATELIER</span>
                    <span className="text-xs text-zinc-500 mt-2">Bộ sưu tập Thu – Đông 2026</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Featured Collection & Catalog Grid */}
      <section id="bo-suu-tap" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-zinc-200">
          <div>
            <p className="text-xs text-zinc-500 mb-2">Danh mục sản phẩm · Giá đã gồm VAT 8%</p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-zinc-950">
              Bộ sưu tập hiện hành
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <label className="relative flex items-center">
              <Search
                className="w-4 h-4 text-zinc-400 absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm sản phẩm, chất liệu..."
                aria-label="Tìm kiếm sản phẩm"
                className="w-full sm:w-56 pl-9 pr-3 py-2 text-sm border border-zinc-200 bg-white text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-950"
              />
            </label>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sắp xếp sản phẩm"
              className="px-3 py-2 text-sm border border-zinc-200 bg-white text-zinc-900 focus:outline-none focus:border-zinc-950"
            >
              <option value="featured">Mặc định</option>
              <option value="price-asc">Giá: Thấp đến cao</option>
              <option value="price-desc">Giá: Cao đến thấp</option>
            </select>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Lọc theo danh mục"
          className="flex items-center gap-1.5 py-5 overflow-x-auto"
        >
          {CATEGORY_TABS.map((tab) => {
            const active = selectedCategory === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(tab.key)}
                className={`px-4 py-2 text-xs sm:text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 border ${
                  active
                    ? 'bg-zinc-950 text-white border-zinc-950'
                    : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400 hover:text-zinc-950'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Uniform 3-Column Product Grid */}
        {activeProducts.length === 0 ? (
          <div className="py-16 text-center border border-zinc-200 bg-[#FAFAFA]">
            <p className="text-sm text-zinc-600 mb-4">
              Không tìm thấy thiết kế phù hợp với từ khóa hiện tại.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 text-xs font-medium border border-zinc-950 text-zinc-950 hover:bg-zinc-950 hover:text-white transition-colors"
            >
              Hiển thị toàn bộ sản phẩm
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12 pt-4">
            {activeProducts.map((product) => {
              const hasPromo =
                product.originalPriceVnd > product.priceVnd &&
                product.promoStartDate.length > 0 &&
                product.promoEndDate.length > 0;

              return (
                <article
                  key={product.id}
                  className="group flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                >
                  {/* Image container (Strict uniform 3:4 aspect ratio) */}
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="relative w-full aspect-[3/4] bg-[#F4F4F5] border border-zinc-200 overflow-hidden mb-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950"
                  >
                    {!failedImages[product.id] ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [product.id]: true }))
                        }
                        className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-zinc-100">
                        <span className="font-serif text-lg text-zinc-700">{product.name}</span>
                        <span className="text-xs text-zinc-500 mt-1">{product.sku}</span>
                      </div>
                    )}
                  </button>

                  {/* Clean unboxed metadata (Zero-Pill Discipline) */}
                  <div className="flex items-center gap-2 text-xs text-zinc-500 mb-1.5">
                    <span>{product.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{product.stock > 0 ? `Còn ${product.stock} sản phẩm` : 'Tạm hết hàng'}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="text-left text-base font-semibold text-zinc-950 hover:underline underline-offset-4 mb-2 leading-snug"
                  >
                    {product.name}
                  </button>

                  {/* Pricing with transparent VAT & Compliant Promo Disclosure */}
                  <div className="mt-auto pt-1">
                    <div className="flex items-baseline gap-2.5 flex-wrap">
                      <span className="font-mono tabular-nums text-[15px] font-semibold text-zinc-950">
                        {formatVnd(product.priceVnd)}
                      </span>
                      {hasPromo && (
                        <span className="font-mono tabular-nums text-xs text-zinc-400 line-through">
                          {formatVnd(product.originalPriceVnd)}
                        </span>
                      )}
                      <span className="text-[11px] text-zinc-500">Đã gồm VAT 8%</span>
                    </div>

                    {hasPromo && (
                      <div className="mt-1.5 text-[11px] text-zinc-600 flex items-center gap-1.5 flex-wrap">
                        <span>
                          Khuyến mại: {product.promoStartDate} – {product.promoEndDate}
                        </span>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => onOpenPolicy('promotions')}
                          className="underline underline-offset-2 text-zinc-900 hover:text-zinc-600"
                        >
                          Xem thể lệ
                        </button>
                      </div>
                    )}

                    <div className="mt-4 pt-3 border-t border-zinc-100 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="text-xs font-medium text-zinc-700 hover:text-zinc-950 underline underline-offset-4 whitespace-nowrap"
                      >
                        Chi tiết & Chọn size
                      </button>
                      <button
                        type="button"
                        disabled={product.stock <= 0}
                        onClick={() => onQuickAdd(product)}
                        className="px-3.5 py-2 text-xs font-medium border border-zinc-950 text-zinc-950 hover:bg-zinc-950 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-150 whitespace-nowrap shrink-0"
                      >
                        Thêm vào giỏ
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 3: Craftsmanship & Consumer Protection Transparency */}
      <section className="border-t border-zinc-200 bg-[#FAFAFA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5">
              <p className="text-xs text-zinc-500 mb-2">Tiêu chuẩn vận hành minh bạch</p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-zinc-950 mb-4">
                Chất liệu bền vững và quyền lợi mua sắm rõ ràng
              </h2>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Mỗi đơn hàng tại SỢI ATELIER đều được công khai đầy đủ thông số chất liệu, thành
                phần thuế GTGT, quy trình rà soát trước khi đặt mua và cơ chế bảo vệ dữ liệu cá nhân
                theo pháp luật hiện hành.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-8">
              <div className="border-t border-zinc-300 pt-4">
                <h3 className="text-sm font-semibold text-zinc-950 mb-2">
                  01. Minh bạch giá bán & Thuế VAT
                </h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  Giá hiển thị trên từng thiết kế đã bao gồm thuế VAT 8%. Tại bước rà soát đơn hàng,
                  hệ thống tách rõ tạm tính trước thuế, tiền thuế VAT và phí vận chuyển trước khi bạn
                  xác nhận thanh toán.
                </p>
              </div>

              <div className="border-t border-zinc-300 pt-4">
                <h3 className="text-sm font-semibold text-zinc-950 mb-2">
                  02. Cam kết đổi trả & Hoàn tiền 100%
                </h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  Hỗ trợ đổi kích cỡ trong 14 ngày và cam kết hoàn tiền 100% (bao gồm phí vận chuyển)
                  khi sản phẩm có lỗi kỹ thuật, giao sai mẫu hoặc người bán không thể giao hàng.
                </p>
              </div>

              <div className="border-t border-zinc-300 pt-4">
                <h3 className="text-sm font-semibold text-zinc-950 mb-2">
                  03. Thanh toán đa kênh có xác thực
                </h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  Hỗ trợ chuyển khoản VietQR chuẩn NAPAS 247, thẻ Visa/Mastercard xác thực 3D-Secure,
                  PayPal quy đổi tỷ giá minh bạch và ví MoMo. Không lưu trữ số thẻ đầy đủ hay mã CVV.
                </p>
              </div>

              <div className="border-t border-zinc-300 pt-4">
                <h3 className="text-sm font-semibold text-zinc-950 mb-2">
                  04. Bảo vệ dữ liệu cá nhân minh thị
                </h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  Chỉ thu thập dữ liệu tối thiểu để giao hàng khi có sự đồng ý rõ ràng của khách hàng,
                  không cài đặt trình theo dõi quảng cáo ẩn và luôn cho phép rút lại đồng ý bất kỳ lúc
                  nào.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
