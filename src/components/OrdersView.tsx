import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { LogOut, RefreshCw, Search } from 'lucide-react';
import {
  cancelOwnOrder,
  fetchSupportTickets,
  fetchUserOrders,
  submitSupportTicket,
} from '../services/firestoreService';
import type { OrderRecord, PolicyKey, SupportTicketRecord } from '../types/store';
import {
  formatDateTime,
  formatVnd,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
  TICKET_TYPE_LABELS,
} from '../utils/format';

interface OrdersViewProps {
  user: User | null;
  authReady: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenPolicy: (policy: PolicyKey) => void;
  onNotify: (msg: string) => void;
}

export function OrdersView({
  user,
  authReady,
  onSignIn,
  onSignOut,
  onOpenPolicy,
  onNotify,
}: OrdersViewProps) {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchCode, setSearchCode] = useState('');
  const [activeTicketOrder, setActiveTicketOrder] = useState<OrderRecord | null>(null);
  const [ticketType, setTicketType] = useState<SupportTicketRecord['ticketType']>('defect_refund');
  const [ticketReason, setTicketReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [userOrders, userTickets] = await Promise.all([
        fetchUserOrders(user.uid),
        fetchSupportTickets(false, user.uid),
      ]);
      setOrders(userOrders);
      setTickets(userTickets);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể tải danh sách đơn hàng.');
    } finally {
      setLoading(false);
    }
  }, [user, onNotify]);

  useEffect(() => {
    if (authReady && user) {
      void loadData();
    } else {
      setOrders([]);
      setTickets([]);
    }
  }, [authReady, user, loadData]);

  const handleCancelOrder = async (order: OrderRecord) => {
    try {
      await cancelOwnOrder(order.id);
      onNotify(`Đã hủy đơn hàng ${order.orderCode}.`);
      await loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể hủy đơn hàng này.');
    }
  };

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeTicketOrder) return;
    if (ticketReason.trim().length < 5) {
      onNotify('Vui lòng mô tả chi tiết lý do yêu cầu (tối thiểu 5 ký tự).');
      return;
    }
    setSubmitting(true);
    try {
      await submitSupportTicket({
        orderId: activeTicketOrder.id,
        orderCode: activeTicketOrder.orderCode,
        customerUid: user.uid,
        customerEmail: user.email || activeTicketOrder.customerEmail,
        ticketType,
        reason: ticketReason.trim(),
        orderStatus: activeTicketOrder.orderStatus,
      });
      onNotify(`Đã tiếp nhận yêu cầu cho đơn ${activeTicketOrder.orderCode}.`);
      setActiveTicketOrder(null);
      setTicketReason('');
      await loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gửi yêu cầu thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredOrders = orders.filter((o) => {
    const q = searchCode.trim().toLowerCase();
    if (!q) return true;
    return (
      o.orderCode.toLowerCase().includes(q) ||
      o.paymentTransactionId.toLowerCase().includes(q) ||
      o.items.some((i) => i.name.toLowerCase().includes(q))
    );
  });

  if (!authReady) {
    return (
      <section className="max-w-5xl mx-auto px-4 py-20 text-center text-sm text-zinc-500">
        Đang kiểm tra trạng thái đăng nhập...
      </section>
    );
  }

  if (!user) {
    return (
      <section className="max-w-2xl mx-auto px-4 py-20">
        <div className="border border-zinc-200 p-8 sm:p-10 bg-white">
          <p className="text-xs text-zinc-500 mb-2">Bảo vệ quyền riêng tư đơn hàng</p>
          <h1 className="font-serif text-3xl font-medium text-zinc-950 mb-3">
            Tra cứu đơn hàng & Yêu cầu đổi trả
          </h1>
          <p className="text-sm text-zinc-600 leading-relaxed mb-6">
            Để bảo vệ thông tin cá nhân (Họ tên, Số điện thoại, Địa chỉ giao hàng), dữ liệu đơn hàng
            chỉ hiển thị cho chính chủ tài khoản đã xác thực. Vui lòng đăng nhập Google để xem lịch
            sử mua hàng, tải biên nhận VAT hoặc gửi yêu cầu đổi trả / hoàn tiền.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => void onSignIn()}
              className="px-6 py-3 bg-zinc-950 text-white text-sm font-medium hover:bg-zinc-800 transition-colors"
            >
              Đăng nhập bằng Google
            </button>
            <button
              type="button"
              onClick={() => onOpenPolicy('privacy')}
              className="text-xs underline text-zinc-700 hover:text-zinc-950"
            >
              Xem Chính sách bảo mật dữ liệu cá nhân
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-zinc-200">
        <div>
          <p className="text-xs text-zinc-500 mb-1">
            Tài khoản: <span className="font-mono text-zinc-800">{user.email}</span>
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-zinc-950">
            Đơn hàng & Khiếu nại của tôi
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="relative flex items-center">
            <Search
              className="w-4 h-4 text-zinc-400 absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value)}
              placeholder="Tìm mã đơn SOI-..."
              className="pl-9 pr-3 py-2 text-sm border border-zinc-200 bg-white focus:outline-none focus:border-zinc-950"
            />
          </label>

          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-zinc-200 text-xs font-medium text-zinc-700 hover:border-zinc-950"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-zinc-200 text-xs font-medium text-zinc-700 hover:border-zinc-950"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

      {/* Orders List */}
      <div className="mt-8 space-y-6">
        {loading && orders.length === 0 ? (
          <p className="text-sm text-zinc-500 py-10 text-center">Đang tải danh sách đơn hàng...</p>
        ) : filteredOrders.length === 0 ? (
          <div className="border border-zinc-200 bg-[#FAFAFA] p-12 text-center">
            <p className="text-sm text-zinc-600">
              {orders.length === 0
                ? 'Bạn chưa có đơn hàng nào được ghi nhận trên tài khoản này.'
                : 'Không tìm thấy đơn hàng khớp với từ khóa tra cứu.'}
            </p>
          </div>
        ) : (
          filteredOrders.map((order) => {
            const orderMeta = ORDER_STATUS_META[order.orderStatus];
            const payMeta = PAYMENT_STATUS_META[order.paymentStatus];
            return (
              <article key={order.id} className="border border-zinc-200 bg-white p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-200">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap text-sm">
                      <span className="font-mono font-semibold text-zinc-950">
                        {order.orderCode}
                      </span>
                      <span aria-hidden="true" className="text-zinc-300">
                        ·
                      </span>
                      <span className={`font-medium ${orderMeta.textClass}`}>
                        {orderMeta.label}
                      </span>
                      <span aria-hidden="true" className="text-zinc-300">
                        ·
                      </span>
                      <span className={`text-xs font-medium ${payMeta.textClass}`}>
                        {payMeta.label}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 mt-1">
                      Đặt lúc {formatDateTime(order.createdAtMs)} ·{' '}
                      {PAYMENT_METHOD_LABELS[order.paymentMethod]} · Mã GD:{' '}
                      <span className="font-mono">{order.paymentTransactionId || '—'}</span>
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="font-mono tabular-nums text-base font-semibold text-zinc-950">
                      {formatVnd(order.grandTotalVnd)}
                    </p>
                    <p className="text-[11px] text-zinc-500 font-mono tabular-nums">
                      Đã gồm VAT {formatVnd(order.vatAmountVnd)}
                    </p>
                  </div>
                </div>

                <div className="py-4 divide-y divide-zinc-100 text-sm">
                  {order.items.map((item, idx) => (
                    <div key={`${item.productId}-${idx}`} className="py-2 flex justify-between gap-4">
                      <div>
                        <p className="font-medium text-zinc-950">{item.name}</p>
                        <p className="text-xs text-zinc-500">
                          Size {item.size} · {item.color} · SL: {item.quantity}
                        </p>
                      </div>
                      <span className="font-mono tabular-nums text-zinc-800">
                        {formatVnd(item.unitPriceVnd * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-zinc-600">
                  <div>
                    <p>
                      Giao tới: <strong className="text-zinc-900">{order.customerName}</strong> (
                      {order.customerPhone}) — {order.shippingAddress}
                    </p>
                    {order.adminNote && (
                      <p className="text-zinc-800 mt-1">
                        Phản hồi từ cửa hàng: <strong>{order.adminNote}</strong>
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {order.orderStatus === 'pending_confirmation' && (
                      <button
                        type="button"
                        onClick={() => void handleCancelOrder(order)}
                        className="px-3.5 py-2 border border-red-300 text-red-700 hover:bg-red-50 transition-colors"
                      >
                        Hủy đơn
                      </button>
                    )}
                    {order.orderStatus !== 'cancelled' && order.orderStatus !== 'refunded' && (
                      <button
                        type="button"
                        onClick={() => setActiveTicketOrder(order)}
                        className="px-3.5 py-2 border border-zinc-950 text-zinc-950 hover:bg-zinc-950 hover:text-white transition-colors"
                      >
                        Yêu cầu đổi trả / Hoàn tiền / Khiếu nại
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Customer's Support Tickets */}
      {tickets.length > 0 && (
        <div className="mt-12 pt-8 border-t border-zinc-200">
          <h2 className="font-serif text-2xl font-medium text-zinc-950 mb-4">
            Yêu cầu đổi trả, hoàn tiền & khiếu nại đã gửi
          </h2>
          <div className="space-y-4">
            {tickets.map((t) => (
              <div key={t.id} className="border border-zinc-200 bg-[#FAFAFA] p-5 text-sm">
                <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-zinc-950">{t.orderCode}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-zinc-800">
                      {TICKET_TYPE_LABELS[t.ticketType] || t.ticketType}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-zinc-700">
                    Trạng thái:{' '}
                    {t.status === 'open'
                      ? 'Đã tiếp nhận'
                      : t.status === 'in_review'
                        ? 'Đang xác minh'
                        : t.status === 'refunded'
                          ? 'Đã hoàn tiền'
                          : 'Đã giải quyết'}
                  </span>
                </div>
                <p className="text-zinc-700 text-xs leading-relaxed">{t.reason}</p>
                {t.adminResponse && (
                  <p className="mt-2 pt-2 border-t border-zinc-200 text-xs text-zinc-950">
                    <strong>Phản hồi xử lý:</strong> {t.adminResponse}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Refund / Return / Complaint Modal */}
      {activeTicketOrder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-zinc-200 max-w-lg w-full p-6 sm:p-8">
            <h2 className="font-serif text-2xl font-medium text-zinc-950 mb-1">
              Gửi yêu cầu cho đơn {activeTicketOrder.orderCode}
            </h2>
            <p className="text-xs text-zinc-600 mb-5 leading-relaxed">
              Theo Điều 25 Luật Bảo vệ quyền lợi người tiêu dùng, SỢI ATELIER hoàn tiền 100% (gồm
              phí vận chuyển) đối với sản phẩm lỗi sản xuất, giao sai hoặc không giao được hàng.
            </p>

            <form onSubmit={(e) => void handleSubmitTicket(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Loại yêu cầu
                </label>
                <select
                  value={ticketType}
                  onChange={(e) =>
                    setTicketType(e.target.value as SupportTicketRecord['ticketType'])
                  }
                  className="w-full px-3 py-2.5 text-sm border border-zinc-300 bg-white focus:outline-none focus:border-zinc-950"
                >
                  <option value="defect_refund">Hoàn tiền / Đổi mới do sản phẩm lỗi kỹ thuật</option>
                  <option value="non_delivery_refund">
                    Hoàn tiền 100% do không giao được hàng / giao sai mẫu
                  </option>
                  <option value="size_exchange">Đổi kích cỡ trong vòng 14 ngày</option>
                  <option value="complaint">Khiếu nại chất lượng dịch vụ / vận chuyển</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Mô tả chi tiết *
                </label>
                <textarea
                  rows={4}
                  required
                  maxLength={500}
                  value={ticketReason}
                  onChange={(e) => setTicketReason(e.target.value)}
                  placeholder="Vui lòng mô tả tình trạng sản phẩm, kích cỡ mong muốn đổi hoặc yêu cầu hoàn tiền..."
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-zinc-950"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTicketOrder(null)}
                  className="px-4 py-2.5 border border-zinc-300 text-xs font-medium text-zinc-700 hover:border-zinc-950"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-zinc-950 text-white text-xs font-medium hover:bg-zinc-800 disabled:opacity-50"
                >
                  {submitting ? 'Đang gửi...' : 'Gửi yêu cầu chính thức'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
