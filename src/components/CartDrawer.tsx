import { Minus, Plus, Trash2, X } from 'lucide-react';
import type { CartItem } from '../types/store';
import { formatVnd } from '../utils/format';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (productId: string, size: string, color: string, delta: number) => void;
  onRemoveItem: (productId: string, size: string, color: string) => void;
  onProceedCheckout: () => void;
}

const FREE_SHIPPING_THRESHOLD = 2_000_000;

export function CartDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onProceedCheckout,
}: CartDrawerProps) {
  if (!isOpen) return null;

  const totalInclVat = items.reduce((sum, item) => sum + item.unitPriceVnd * item.quantity, 0);
  const preTax = Math.round(totalInclVat / 1.08);
  const vatAmount = totalInclVat - preTax;
  const remainingForFreeShip = Math.max(0, FREE_SHIPPING_THRESHOLD - totalInclVat);
  const shippingFee = totalInclVat === 0 || totalInclVat >= FREE_SHIPPING_THRESHOLD ? 0 : 35_000;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Giỏ hàng"
      className="fixed inset-0 z-50 flex justify-end bg-black/45"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 w-full max-w-md bg-white h-full flex flex-col border-l border-zinc-200">
        <div className="px-6 py-5 border-b border-zinc-200 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl font-medium text-zinc-950">Giỏ hàng của bạn</h2>
            <p className="text-xs text-zinc-500 mt-0.5">Giá sản phẩm đã bao gồm thuế VAT 8%</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng giỏ hàng"
            className="p-2 text-zinc-600 hover:text-zinc-950"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping indicator */}
        {items.length > 0 && (
          <div className="px-6 py-3 bg-[#FAFAFA] border-b border-zinc-200 text-xs text-zinc-700">
            {remainingForFreeShip > 0 ? (
              <span>
                Mua thêm{' '}
                <strong className="font-mono tabular-nums text-zinc-950">
                  {formatVnd(remainingForFreeShip)}
                </strong>{' '}
                để được miễn phí vận chuyển toàn quốc.
              </span>
            ) : (
              <span className="text-emerald-800 font-medium">
                Đơn hàng đủ điều kiện miễn phí vận chuyển toàn quốc.
              </span>
            )}
          </div>
        )}

        {/* Itemized list */}
        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-zinc-200">
          {items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-sm text-zinc-600 mb-5">Giỏ hàng của bạn hiện đang trống.</p>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 bg-zinc-950 text-white text-xs font-medium hover:bg-zinc-800 transition-colors"
              >
                Tiếp tục xem bộ sưu tập
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={`${item.productId}-${item.size}-${item.color}`}
                className="py-4 flex gap-4"
              >
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-20 h-24 object-cover bg-zinc-100 border border-zinc-200 shrink-0"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-medium text-zinc-950 leading-snug line-clamp-2">
                        {item.name}
                      </h3>
                      <button
                        type="button"
                        aria-label={`Xóa ${item.name}`}
                        onClick={() => onRemoveItem(item.productId, item.size, item.color)}
                        className="p-1 text-zinc-400 hover:text-red-700 transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-zinc-500 mt-1">
                      Size {item.size} · {item.color}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-zinc-200">
                      <button
                        type="button"
                        aria-label="Giảm số lượng"
                        onClick={() => onUpdateQty(item.productId, item.size, item.color, -1)}
                        className="w-8 h-8 flex items-center justify-center text-zinc-700 hover:bg-zinc-100"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center font-mono tabular-nums text-xs font-medium">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Tăng số lượng"
                        onClick={() => onUpdateQty(item.productId, item.size, item.color, 1)}
                        className="w-8 h-8 flex items-center justify-center text-zinc-700 hover:bg-zinc-100"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="font-mono tabular-nums text-sm font-medium text-zinc-950">
                      {formatVnd(item.unitPriceVnd * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Summary & Checkout Action */}
        {items.length > 0 && (
          <div className="p-6 border-t border-zinc-200 bg-[#FAFAFA] space-y-2.5 text-sm">
            <div className="flex justify-between text-zinc-600 text-xs">
              <span>Tạm tính (trước thuế)</span>
              <span className="font-mono tabular-nums">{formatVnd(preTax)}</span>
            </div>
            <div className="flex justify-between text-zinc-600 text-xs">
              <span>Thuế GTGT (VAT 8% đã gồm trong giá)</span>
              <span className="font-mono tabular-nums">{formatVnd(vatAmount)}</span>
            </div>
            <div className="flex justify-between text-zinc-600 text-xs">
              <span>Phí vận chuyển ước tính</span>
              <span className="font-mono tabular-nums">
                {shippingFee === 0 ? 'Miễn phí' : formatVnd(shippingFee)}
              </span>
            </div>
            <div className="pt-2.5 border-t border-zinc-200 flex justify-between items-baseline">
              <span className="font-semibold text-zinc-950">Tổng dự kiến</span>
              <span className="font-mono tabular-nums text-lg font-semibold text-zinc-950">
                {formatVnd(totalInclVat + shippingFee)}
              </span>
            </div>
            <button
              type="button"
              onClick={onProceedCheckout}
              className="w-full mt-3 py-3 bg-zinc-950 text-white text-sm font-medium hover:bg-zinc-800 transition-colors"
            >
              Tiến hành đặt hàng & Rà soát đơn
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
