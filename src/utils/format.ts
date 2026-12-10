import type { OrderStatus, PaymentMethod, PaymentStatus } from '../types/store';

export function formatVnd(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${new Intl.NumberFormat('vi-VN').format(safe)}đ`;
}

export function formatUsd(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `$${safe.toFixed(2)} USD`;
}

export function formatDateTime(ms: number): string {
  if (!ms) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms));
}

export function generateOrderCode(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `SOI-${y}${m}${d}-${rand}`;
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  vietqr: 'Chuyển khoản VietQR (NAPAS 24/7)',
  visa: 'Thẻ Visa / Mastercard (3D-Secure)',
  paypal: 'PayPal (Quốc tế)',
  momo: 'Ví điện tử MoMo',
};

export const PAYMENT_STATUS_META: Record<PaymentStatus, { label: string; textClass: string }> = {
  pending: { label: 'Chờ thanh toán', textClass: 'text-amber-800' },
  paid: { label: 'Đã thanh toán', textClass: 'text-emerald-800' },
  refunded: { label: 'Đã hoàn tiền', textClass: 'text-zinc-700' },
  failed: { label: 'Thất bại', textClass: 'text-red-700' },
};

export const ORDER_STATUS_META: Record<OrderStatus, { label: string; textClass: string }> = {
  pending_confirmation: { label: 'Chờ xác nhận', textClass: 'text-amber-800' },
  preparing: { label: 'Đang chuẩn bị hàng', textClass: 'text-zinc-900' },
  shipping: { label: 'Đang giao hàng', textClass: 'text-blue-800' },
  completed: { label: 'Hoàn tất giao hàng', textClass: 'text-emerald-800' },
  refund_requested: { label: 'Đang xử lý đổi trả / hoàn tiền', textClass: 'text-amber-800' },
  refunded: { label: 'Đã hoàn tiền', textClass: 'text-zinc-700' },
  cancelled: { label: 'Đã hủy', textClass: 'text-red-700' },
};

export const TICKET_TYPE_LABELS: Record<string, string> = {
  defect_refund: 'Hoàn tiền / Đổi mới do sản phẩm lỗi',
  non_delivery_refund: 'Hoàn tiền do không giao được hàng / giao sai',
  size_exchange: 'Đổi kích cỡ trong 14 ngày',
  complaint: 'Khiếu nại dịch vụ / đơn hàng',
};
