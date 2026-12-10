import { useState } from 'react';
import { Minus, Plus, Ruler, X } from 'lucide-react';
import type { PolicyKey, Product } from '../types/store';
import { formatVnd } from '../utils/format';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, size: string, color: string, quantity: number) => void;
  onOpenPolicy: (policy: PolicyKey) => void;
}

const SIZE_CHART = [
  { size: 'S', chest: '84 – 88', waist: '66 – 70', hip: '88 – 92', height: '155 – 163' },
  { size: 'M', chest: '88 – 92', waist: '70 – 74', hip: '92 – 96', height: '162 – 170' },
  { size: 'L', chest: '92 – 98', waist: '74 – 80', hip: '96 – 102', height: '168 – 176' },
  { size: 'XL', chest: '98 – 104', waist: '80 – 86', hip: '102 – 108', height: '174 – 182' },
];

export function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
  onOpenPolicy,
}: ProductDetailModalProps) {
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [showSizeGuide, setShowSizeGuide] = useState(false);

  if (!product) return null;

  const activeSize = selectedSize && product.sizes.includes(selectedSize)
    ? selectedSize
    : product.sizes[0] || 'M';
  const activeColor = selectedColor && product.colors.includes(selectedColor)
    ? selectedColor
    : product.colors[0] || 'Mặc định';

  const hasPromo =
    product.originalPriceVnd > product.priceVnd &&
    product.promoStartDate.length > 0 &&
    product.promoEndDate.length > 0;

  const preTax = Math.round(product.priceVnd / (1 + product.vatRate));
  const vatAmount = product.priceVnd - preTax;

  const handleConfirmAdd = () => {
    onAddToCart(product, activeSize, activeColor, quantity);
    setQuantity(1);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
    >
      <div className="relative bg-white w-full max-w-4xl border border-zinc-200 max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng chi tiết sản phẩm"
          className="absolute top-4 right-4 z-10 p-2 bg-white border border-zinc-200 text-zinc-700 hover:text-zinc-950 hover:border-zinc-950 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Left: Product Visual */}
          <div className="md:col-span-6 bg-[#F4F4F5] border-b md:border-b-0 md:border-r border-zinc-200">
            <img
              src={product.imageUrl}
              alt={product.name}
              referrerPolicy="no-referrer"
              className="w-full h-full max-h-[560px] object-cover object-center"
            />
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs text-zinc-500 mb-2">
                <span>{product.categoryLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{product.sku}</span>
                <span aria-hidden="true">·</span>
                <span>{product.stock > 0 ? `Còn ${product.stock}` : 'Hết hàng'}</span>
              </div>

              <h2 id="pdp-title" className="font-serif text-2xl sm:text-3xl font-medium text-zinc-950 mb-3">
                {product.name}
              </h2>

              <div className="mb-4 pb-4 border-b border-zinc-200">
                <div className="flex items-baseline gap-3 flex-wrap">
                  <span className="font-mono tabular-nums text-xl font-semibold text-zinc-950">
                    {formatVnd(product.priceVnd)}
                  </span>
                  {hasPromo && (
                    <span className="font-mono tabular-nums text-sm text-zinc-400 line-through">
                      {formatVnd(product.originalPriceVnd)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-500 mt-1 font-mono tabular-nums">
                  Đã bao gồm VAT 8% ({formatVnd(preTax)} trước thuế + {formatVnd(vatAmount)} VAT)
                </p>

                {hasPromo && (
                  <div className="mt-3 p-3 bg-[#FAFAFA] border border-zinc-200 text-xs text-zinc-700 leading-relaxed">
                    <p className="font-medium text-zinc-950 mb-1">
                      Thời gian áp dụng khuyến mại: {product.promoStartDate} – {product.promoEndDate}
                    </p>
                    <p>{product.promoTerms}</p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPolicy('promotions');
                      }}
                      className="mt-1.5 underline underline-offset-2 text-zinc-950 font-medium"
                    >
                      Xem toàn văn thể lệ khuyến mại
                    </button>
                  </div>
                )}
              </div>

              <p className="text-sm text-zinc-600 leading-relaxed mb-5">{product.shortDescription}</p>

              {/* Color Selector */}
              <div className="mb-4">
                <p className="text-xs font-medium text-zinc-700 mb-2">
                  Màu sắc: <span className="text-zinc-950">{activeColor}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      className={`px-3.5 py-2 text-xs font-medium border transition-colors whitespace-nowrap ${
                        activeColor === color
                          ? 'border-zinc-950 bg-zinc-950 text-white'
                          : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400'
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>

              {/* Size Selector */}
              <div className="mb-5">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-medium text-zinc-700">
                    Kích cỡ: <span className="text-zinc-950">{activeSize}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowSizeGuide((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs text-zinc-600 hover:text-zinc-950 underline underline-offset-2"
                  >
                    <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{showSizeGuide ? 'Ẩn bảng size' : 'Bảng thông số size'}</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`min-w-[44px] h-10 px-3 text-xs font-mono font-medium border transition-colors ${
                        activeSize === size
                          ? 'border-zinc-950 bg-zinc-950 text-white'
                          : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>

                {showSizeGuide && (
                  <div className="mt-3 border border-zinc-200 overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-[#FAFAFA] border-b border-zinc-200 text-zinc-600">
                        <tr>
                          <th className="py-2 px-2.5 font-medium">Size</th>
                          <th className="py-2 px-2.5 font-medium">Ngực (cm)</th>
                          <th className="py-2 px-2.5 font-medium">Eo (cm)</th>
                          <th className="py-2 px-2.5 font-medium">Mông (cm)</th>
                        </tr>
                      </thead>
                      <tbody className="font-mono tabular-nums divide-y divide-zinc-100">
                        {SIZE_CHART.map((row) => (
                          <tr key={row.size}>
                            <td className="py-1.5 px-2.5 font-semibold text-zinc-950">{row.size}</td>
                            <td className="py-1.5 px-2.5 text-zinc-700">{row.chest}</td>
                            <td className="py-1.5 px-2.5 text-zinc-700">{row.waist}</td>
                            <td className="py-1.5 px-2.5 text-zinc-700">{row.hip}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Quantity & CTA */}
              <div className="flex items-center gap-3 mb-6">
                <div className="inline-flex items-center border border-zinc-300">
                  <button
                    type="button"
                    aria-label="Giảm số lượng"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-10 h-11 flex items-center justify-center text-zinc-700 hover:bg-zinc-100"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center font-mono tabular-nums text-sm font-medium">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Tăng số lượng"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                    className="w-10 h-11 flex items-center justify-center text-zinc-700 hover:bg-zinc-100"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={handleConfirmAdd}
                  className="flex-1 h-11 px-6 bg-zinc-950 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  {product.stock > 0 ? 'Thêm vào giỏ hàng' : 'Tạm hết hàng'}
                </button>
              </div>
            </div>

            {/* Material & Care Specifications */}
            <div className="pt-4 border-t border-zinc-200 space-y-2 text-xs text-zinc-600">
              <p>
                <span className="font-medium text-zinc-950">Chất liệu:</span> {product.material}
              </p>
              <p>
                <span className="font-medium text-zinc-950">Bảo quản:</span>{' '}
                {product.careInstructions}
              </p>
              <p>
                <span className="font-medium text-zinc-950">Đổi trả & Hoàn tiền:</span> Đổi size
                trong 14 ngày; hoàn tiền 100% nếu sản phẩm lỗi hoặc không giao được hàng.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
