import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Copy,
  CreditCard,
  Landmark,
  Lock,
  Minus,
  Plus,
  Printer,
  QrCode,
  ShieldCheck,
  Trash2,
  Wallet,
} from 'lucide-react';
import { POLICY_VERSION } from '../data/seedData';
import { createOrderWithConsent } from '../services/firestoreService';
import {
  paymentApi,
  type MoMoCreateResponse,
  type PaymentConfirmationResult,
  type PayPalCreateResponse,
  type VietQRSessionResponse,
  type VisaProcessResponse,
} from '../services/paymentApi';
import type {
  CartItem,
  CheckoutQuote,
  PaymentMethod,
  PolicyKey,
  StoreLegalConfig,
} from '../types/store';
import {
  formatUsd,
  formatVnd,
  generateOrderCode,
  PAYMENT_METHOD_LABELS,
} from '../utils/format';
import { QRCodeSvg } from './QRCodeSvg';

interface CheckoutViewProps {
  user: User | null;
  items: CartItem[];
  legalConfig: StoreLegalConfig;
  onSignIn: () => Promise<void>;
  onUpdateQty: (productId: string, size: string, color: string, delta: number) => void;
  onRemoveItem: (productId: string, size: string, color: string) => void;
  onOrderCompleted: () => void;
  onOpenPolicy: (policy: PolicyKey) => void;
  onGoToOrders: () => void;
  onBackToStore: () => void;
}

type CheckoutStep = 1 | 2 | 3 | 4;

interface CompletedReceipt {
  orderCode: string;
  consentLogId: string;
  confirmation: PaymentConfirmationResult;
  quote: CheckoutQuote;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  items: CartItem[];
  crossBorderConsent: boolean;
}

export function CheckoutView({
  user,
  items,
  legalConfig,
  onSignIn,
  onUpdateQty,
  onRemoveItem,
  onOrderCompleted,
  onOpenPolicy,
  onGoToOrders,
  onBackToStore,
}: CheckoutViewProps) {
  const [step, setStep] = useState<CheckoutStep>(1);
  const [orderCode] = useState<string>(() => generateOrderCode());

  // Step 1: Shipping & Personal Data Processing Consent
  const [customerName, setCustomerName] = useState(user?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [shippingAddress, setShippingAddress] = useState('');
  const [note, setNote] = useState('');
  const [personalDataConsent, setPersonalDataConsent] = useState(false);

  // Step 2: Payment Method & Cross-Border Consent
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('vietqr');
  const [crossBorderConsent, setCrossBorderConsent] = useState(false);

  // Step 3: Authoritative Quote & General Terms Acceptance
  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Step 4: Payment Gateway Sessions
  const [gatewayLoading, setGatewayLoading] = useState(false);
  const [gatewayError, setGatewayError] = useState('');
  const [vietqrSession, setVietqrSession] = useState<VietQRSessionResponse | null>(null);
  const [momoSession, setMomoSession] = useState<MoMoCreateResponse | null>(null);
  const [paypalSession, setPaypalSession] = useState<PayPalCreateResponse | null>(null);
  const [visa3dsSession, setVisa3dsSession] = useState<VisaProcessResponse | null>(null);

  // Gateway form inputs
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [paypalEmail, setPaypalEmail] = useState(user?.email || '');
  const [momoPhone, setMomoPhone] = useState('');

  // UI feedback & Receipt
  const [stepError, setStepError] = useState('');
  const [copiedField, setCopiedField] = useState('');
  const [countdownSec, setCountdownSec] = useState(900);
  const [completedReceipt, setCompletedReceipt] = useState<CompletedReceipt | null>(null);

  useEffect(() => {
    if (user) {
      if (!customerName && user.displayName) setCustomerName(user.displayName);
      if (!customerEmail && user.email) setCustomerEmail(user.email);
      if (!paypalEmail && user.email) setPaypalEmail(user.email);
    }
  }, [user, customerName, customerEmail, paypalEmail]);

  // Fetch authoritative quote from Express backend whenever items change
  useEffect(() => {
    if (items.length === 0) {
      setQuote(null);
      return;
    }
    let cancelled = false;
    setQuoteLoading(true);
    paymentApi
      .getQuote(items.map((i) => ({ unitPriceVnd: i.unitPriceVnd, quantity: i.quantity })))
      .then((res) => {
        if (!cancelled) setQuote(res);
      })
      .catch((err) => {
        if (!cancelled) setStepError(err instanceof Error ? err.message : 'Lỗi tính giá đơn hàng.');
      })
      .finally(() => {
        if (!cancelled) setQuoteLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [items]);

  // Countdown timer for active QR sessions
  useEffect(() => {
    if (step !== 4 || completedReceipt) return;
    if (!vietqrSession && !momoSession) return;
    const expiresAt = vietqrSession?.expiresAt || momoSession?.expiresAt || Date.now() + 900_000;
    const tick = () => {
      const rem = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
      setCountdownSec(rem);
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [step, vietqrSession, momoSession, completedReceipt]);

  const isCrossBorderGateway = paymentMethod === 'visa' || paymentMethod === 'paypal';

  const copyText = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(label);
      setTimeout(() => setCopiedField(''), 1800);
    } catch {
      // Clipboard API fallback ignored cleanly
    }
  };

  const handleNextFromStep1 = () => {
    setStepError('');
    if (!user) {
      setStepError('Vui lòng đăng nhập bằng tài khoản Google để xác thực và lưu lịch sử đơn hàng.');
      return;
    }
    if (customerName.trim().length < 2) {
      setStepError('Vui lòng nhập đầy đủ họ và tên người nhận.');
      return;
    }
    if (!/^[0-9+\s]{9,16}$/.test(customerPhone.trim())) {
      setStepError('Số điện thoại liên hệ không hợp lệ (9 – 15 chữ số).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      setStepError('Địa chỉ email nhận biên nhận không hợp lệ.');
      return;
    }
    if (shippingAddress.trim().length < 8) {
      setStepError('Vui lòng nhập địa chỉ giao hàng chi tiết (số nhà, đường, phường/xã, quận/huyện, tỉnh/TP).');
      return;
    }
    if (!personalDataConsent) {
      setStepError(
        'Bạn cần xác nhận đồng ý xử lý dữ liệu cá nhân (theo NĐ 330/2026 & Luật 91/2025/QH15) trước khi tiếp tục.'
      );
      return;
    }
    setStep(2);
  };

  const handleNextFromStep2 = () => {
    setStepError('');
    if (isCrossBorderGateway && !crossBorderConsent) {
      setStepError(
        'Phương thức thanh toán quốc tế có chuyển dữ liệu giao dịch ra nước ngoài. Vui lòng đọc thông báo và tích xác nhận đồng ý trước khi tiếp tục.'
      );
      return;
    }
    setStep(3);
  };

  const initializeGatewaySession = async () => {
    if (!quote) return;
    setGatewayError('');
    setGatewayLoading(true);
    setVietqrSession(null);
    setMomoSession(null);
    setPaypalSession(null);
    setVisa3dsSession(null);

    try {
      if (paymentMethod === 'vietqr') {
        const res = await paymentApi.createVietQR({
          orderCode,
          amountVnd: quote.grandTotalVnd,
          bankBin: legalConfig.bankBin,
          accountNumber: legalConfig.bankAccountNumber,
          accountName: legalConfig.bankAccountName,
        });
        setVietqrSession(res);
      } else if (paymentMethod === 'momo') {
        const res = await paymentApi.createMoMo({
          orderCode,
          amountVnd: quote.grandTotalVnd,
        });
        setMomoSession(res);
        if (!momoPhone) setMomoPhone(customerPhone);
      } else if (paymentMethod === 'paypal') {
        const res = await paymentApi.createPayPal({
          orderCode,
          amountVnd: quote.grandTotalVnd,
        });
        setPaypalSession(res);
      }
    } catch (err) {
      setGatewayError(err instanceof Error ? err.message : 'Không thể khởi tạo phiên thanh toán.');
    } finally {
      setGatewayLoading(false);
    }
  };

  const handleConfirmReviewToPayment = async () => {
    setStepError('');
    if (items.length === 0 || !quote) {
      setStepError('Giỏ hàng không có sản phẩm để thanh toán.');
      return;
    }
    if (!termsAccepted) {
      setStepError(
        'Vui lòng đọc và tích đồng ý Điều kiện giao dịch chung trước khi tiến hành thanh toán.'
      );
      return;
    }
    setStep(4);
    await initializeGatewaySession();
  };

  const finalizeOrderPersistence = async (confirmation: PaymentConfirmationResult) => {
    if (!user || !quote) return;
    const orderId = orderCode.replace(/[^A-Z0-9-]/g, '');
    const snapshotItems = [...items];

    const consentLogId = await createOrderWithConsent({
      orderId,
      orderCode,
      customerUid: user.uid,
      customerName,
      customerPhone,
      customerEmail,
      shippingAddress,
      note,
      items: snapshotItems.map((i) => ({
        productId: i.productId,
        sku: i.sku,
        name: i.name,
        size: i.size,
        color: i.color,
        unitPriceVnd: i.unitPriceVnd,
        quantity: i.quantity,
      })),
      subtotalBeforeVatVnd: quote.subtotalBeforeVatVnd,
      vatAmountVnd: quote.vatAmountVnd,
      shippingFeeVnd: quote.shippingFeeVnd,
      grandTotalVnd: quote.grandTotalVnd,
      paymentMethod,
      paymentStatus: 'paid',
      paymentTransactionId: confirmation.transactionId,
      paymentSignature: confirmation.signature,
      paymentSummary: confirmation.paymentSummary,
      personalDataConsent,
      crossBorderConsent: isCrossBorderGateway ? crossBorderConsent : false,
      termsAccepted,
    });

    setCompletedReceipt({
      orderCode,
      consentLogId,
      confirmation,
      quote,
      customerName,
      customerPhone,
      customerEmail,
      shippingAddress,
      items: snapshotItems,
      crossBorderConsent: isCrossBorderGateway ? crossBorderConsent : false,
    });
    onOrderCompleted();
  };

  const handleConfirmVietQR = async () => {
    if (!vietqrSession) return;
    setGatewayError('');
    setGatewayLoading(true);
    try {
      const confirmation = await paymentApi.confirmVietQR(vietqrSession.sessionId);
      await finalizeOrderPersistence(confirmation);
    } catch (err) {
      setGatewayError(err instanceof Error ? err.message : 'Xác nhận VietQR thất bại.');
    } finally {
      setGatewayLoading(false);
    }
  };

  const handleConfirmMoMo = async () => {
    if (!momoSession) return;
    setGatewayError('');
    setGatewayLoading(true);
    try {
      const confirmation = await paymentApi.confirmMoMo(momoSession.sessionId, momoPhone || customerPhone);
      await finalizeOrderPersistence(confirmation);
    } catch (err) {
      setGatewayError(err instanceof Error ? err.message : 'Xác nhận ví MoMo thất bại.');
    } finally {
      setGatewayLoading(false);
    }
  };

  const handleSubmitVisa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quote) return;
    setGatewayError('');
    setGatewayLoading(true);
    try {
      const res = await paymentApi.processVisa({
        orderCode,
        amountVnd: quote.grandTotalVnd,
        holderName: cardHolder,
        cardNumber,
        expiry: cardExpiry,
        cvv: cardCvv,
      });
      setVisa3dsSession(res);
      setCardNumber('');
      setCardCvv('');
    } catch (err) {
      setGatewayError(err instanceof Error ? err.message : 'Kiểm tra thẻ thất bại.');
    } finally {
      setGatewayLoading(false);
    }
  };

  const handleVerifyVisa3DS = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visa3dsSession) return;
    setGatewayError('');
    setGatewayLoading(true);
    try {
      const confirmation = await paymentApi.verifyVisa3DS(visa3dsSession.sessionId, otpInput);
      await finalizeOrderPersistence(confirmation);
    } catch (err) {
      setGatewayError(err instanceof Error ? err.message : 'Xác thực 3D-Secure thất bại.');
    } finally {
      setGatewayLoading(false);
    }
  };

  const handleCapturePayPal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paypalSession) return;
    setGatewayError('');
    setGatewayLoading(true);
    try {
      const confirmation = await paymentApi.capturePayPal(paypalSession.sessionId, paypalEmail);
      await finalizeOrderPersistence(confirmation);
    } catch (err) {
      setGatewayError(err instanceof Error ? err.message : 'Xác nhận PayPal thất bại.');
    } finally {
      setGatewayLoading(false);
    }
  };

  const formatCountdown = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Receipt Screen after payment completed
  if (completedReceipt) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div className="border border-zinc-200 bg-white p-6 sm:p-10">
          <div className="flex items-start justify-between gap-4 pb-6 border-b border-zinc-200">
            <div>
              <p className="text-xs font-medium text-emerald-800 mb-1.5 flex items-center gap-1.5">
                <Check className="w-4 h-4" />
                <span>Thanh toán đã được xác thực thành công</span>
              </p>
              <h1 className="font-serif text-3xl font-medium text-zinc-950">
                Biên nhận Đơn hàng Điện tử
              </h1>
              <p className="text-xs text-zinc-500 mt-1">
                {legalConfig.legalEntityName} · MST: {legalConfig.taxCode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex items-center gap-1.5 px-3.5 py-2 border border-zinc-300 text-xs font-medium text-zinc-800 hover:border-zinc-950"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>In biên nhận</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b border-zinc-200 text-sm">
            <div className="space-y-1.5">
              <p className="text-xs text-zinc-500">Thông tin giao dịch</p>
              <p>
                Mã đơn hàng:{' '}
                <strong className="font-mono text-zinc-950">{completedReceipt.orderCode}</strong>
              </p>
              <p>
                Mã GD cổng thanh toán:{' '}
                <strong className="font-mono text-zinc-950">
                  {completedReceipt.confirmation.transactionId}
                </strong>
              </p>
              <p>Phương thức: {completedReceipt.confirmation.paymentSummary}</p>
              <p className="text-xs text-zinc-500 font-mono">
                Chữ ký xác thực server: {completedReceipt.confirmation.signature}
              </p>
            </div>
            <div className="space-y-1.5">
              <p className="text-xs text-zinc-500">Thông tin người nhận</p>
              <p className="font-medium text-zinc-950">{completedReceipt.customerName}</p>
              <p>{completedReceipt.customerPhone} · {completedReceipt.customerEmail}</p>
              <p className="text-zinc-600">{completedReceipt.shippingAddress}</p>
            </div>
          </div>

          <div className="py-6 border-b border-zinc-200">
            <h2 className="text-sm font-semibold text-zinc-950 mb-3">Chi tiết hàng hóa</h2>
            <div className="divide-y divide-zinc-100 text-sm">
              {completedReceipt.items.map((item) => (
                <div
                  key={`${item.productId}-${item.size}-${item.color}`}
                  className="py-2.5 flex justify-between gap-4"
                >
                  <div>
                    <p className="font-medium text-zinc-950">{item.name}</p>
                    <p className="text-xs text-zinc-500">
                      Size {item.size} · {item.color} · SL: {item.quantity}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-zinc-950">
                    {formatVnd(item.unitPriceVnd * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="py-6 border-b border-zinc-200 space-y-2 text-sm">
            <div className="flex justify-between text-zinc-600">
              <span>Tạm tính trước thuế</span>
              <span className="font-mono tabular-nums">
                {formatVnd(completedReceipt.quote.subtotalBeforeVatVnd)}
              </span>
            </div>
            <div className="flex justify-between text-zinc-600">
              <span>Thuế GTGT (VAT 8%)</span>
              <span className="font-mono tabular-nums">
                {formatVnd(completedReceipt.quote.vatAmountVnd)}
              </span>
            </div>
            <div className="flex justify-between text-zinc-600">
              <span>Phí vận chuyển</span>
              <span className="font-mono tabular-nums">
                {completedReceipt.quote.shippingFeeVnd === 0
                  ? 'Miễn phí'
                  : formatVnd(completedReceipt.quote.shippingFeeVnd)}
              </span>
            </div>
            <div className="pt-2 border-t border-zinc-200 flex justify-between text-base font-semibold text-zinc-950">
              <span>Tổng đã thanh toán</span>
              <span className="font-mono tabular-nums">
                {formatVnd(completedReceipt.quote.grandTotalVnd)}
              </span>
            </div>
          </div>

          <div className="py-4 text-xs text-zinc-600 bg-[#FAFAFA] px-4 border border-zinc-200 mt-6 space-y-1">
            <p className="font-medium text-zinc-950">Bằng chứng tuân thủ & Quyền lợi khách hàng</p>
            <p>
              Mã lưu vết đồng ý dữ liệu cá nhân:{' '}
              <span className="font-mono">{completedReceipt.consentLogId}</span> (Phiên bản chính
              sách {POLICY_VERSION})
            </p>
            <p>
              Quyền đổi trả & hoàn tiền 100% được bảo lưu đầy đủ khi sản phẩm lỗi, giao sai hoặc
              không giao được hàng.
            </p>
          </div>

          <div className="no-print mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onGoToOrders}
              className="px-6 py-3 bg-zinc-950 text-white text-sm font-medium hover:bg-zinc-800 transition-colors"
            >
              Theo dõi đơn hàng của tôi
            </button>
            <button
              type="button"
              onClick={onBackToStore}
              className="px-6 py-3 border border-zinc-300 text-sm font-medium text-zinc-900 hover:border-zinc-950 transition-colors"
            >
              Quay lại bộ sưu tập
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-serif text-3xl text-zinc-950 mb-3">Giỏ hàng đang trống</h1>
        <p className="text-sm text-zinc-600 mb-6">
          Vui lòng chọn sản phẩm trước khi tiến hành quy trình đặt hàng và thanh toán.
        </p>
        <button
          type="button"
          onClick={onBackToStore}
          className="px-6 py-3 bg-zinc-950 text-white text-sm font-medium hover:bg-zinc-800"
        >
          Xem bộ sưu tập
        </button>
      </section>
    );
  }

  const stepsMeta: { id: CheckoutStep; label: string }[] = [
    { id: 1, label: '1. Giao nhận & Dữ liệu' },
    { id: 2, label: '2. Phương thức thanh toán' },
    { id: 3, label: '3. Rà soát & Sửa đổi đơn' },
    { id: 4, label: '4. Thanh toán trực tuyến' },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <div className="mb-8">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-950 mb-4"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Tiếp tục mua sắm</span>
        </button>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-zinc-950">
          Quy trình Đặt hàng & Thanh toán Trực tuyến
        </h1>
        <p className="text-xs text-zinc-500 mt-1">
          Mã đơn dự kiến: <span className="font-mono text-zinc-900">{orderCode}</span> · Tuân thủ
          quy trình rà soát & bảo vệ dữ liệu cá nhân
        </p>
      </div>

      {/* 4-Step Progress Bar */}
      <ol className="grid grid-cols-2 lg:grid-cols-4 gap-2 mb-10 border-b border-zinc-200 pb-6">
        {stepsMeta.map((s) => {
          const active = step === s.id;
          const completed = step > s.id;
          return (
            <li
              key={s.id}
              className={`px-3.5 py-2.5 border text-xs font-medium transition-colors ${
                active
                  ? 'border-zinc-950 bg-zinc-950 text-white'
                  : completed
                    ? 'border-zinc-300 bg-[#FAFAFA] text-zinc-950'
                    : 'border-zinc-200 bg-white text-zinc-400'
              }`}
            >
              {s.label}
            </li>
          );
        })}
      </ol>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Main Checkout Column */}
        <div className="lg:col-span-8">
          {stepError && (
            <div
              role="alert"
              className="mb-6 p-4 border border-red-300 bg-red-50 text-sm text-red-800"
            >
              {stepError}
            </div>
          )}

          {/* STEP 1: Shipping Info + Explicit Personal Data Consent */}
          {step === 1 && (
            <div className="border border-zinc-200 p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="font-serif text-2xl font-medium text-zinc-950 mb-1">
                  Thông tin giao nhận & Quyền riêng tư
                </h2>
                <p className="text-xs text-zinc-500">
                  Dữ liệu của bạn chỉ dùng cho mục đích xác nhận đơn hàng, xuất chứng từ VAT và giao
                  hàng.
                </p>
              </div>

              {/* Google Account Auth Block with Pre-Sign-In Privacy Notice */}
              <div className="p-4 bg-[#FAFAFA] border border-zinc-200">
                {user ? (
                  <div className="flex items-center justify-between gap-4 flex-wrap text-xs">
                    <div>
                      <p className="font-medium text-zinc-950">
                        Đã đăng nhập: {user.displayName || user.email}
                      </p>
                      <p className="text-zinc-600 mt-0.5">
                        Email xác thực: <span className="font-mono">{user.email}</span> (Đơn hàng
                        và chứng từ đồng ý dữ liệu sẽ gắn với tài khoản này).
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-zinc-700 leading-relaxed">
                      <strong className="text-zinc-950">Xác thực tài khoản Google để đặt hàng:</strong>{' '}
                      Khi nhấn đăng nhập, hệ thống chỉ đọc tên hiển thị và email Google để bảo vệ
                      quyền riêng tư đơn hàng (chỉ chủ đơn mới xem được thông tin giao nhận). Xem{' '}
                      <button
                        type="button"
                        onClick={() => onOpenPolicy('privacy')}
                        className="underline text-zinc-950 font-medium"
                      >
                        Chính sách bảo mật dữ liệu cá nhân
                      </button>
                      .
                    </p>
                    <button
                      type="button"
                      onClick={() => void onSignIn()}
                      className="px-4 py-2.5 bg-zinc-950 text-white text-xs font-medium hover:bg-zinc-800 transition-colors"
                    >
                      Đăng nhập bằng Google để tiếp tục
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Họ và tên người nhận *
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Nguyễn Minh Anh"
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-zinc-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Số điện thoại liên hệ *
                  </label>
                  <input
                    type="tel"
                    maxLength={20}
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0908 123 456"
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-zinc-950 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Email nhận biên nhận điện tử & thông báo giao hàng *
                </label>
                <input
                  type="email"
                  maxLength={120}
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="email@domain.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-zinc-950"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Địa chỉ giao hàng chi tiết *
                </label>
                <input
                  type="text"
                  maxLength={260}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-zinc-950"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Ghi chú giao nhận (tùy chọn)
                </label>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ví dụ: Giao trong giờ hành chính, gọi trước 15 phút"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-zinc-950"
                />
              </div>

              {/* Compliance Item #4: Explicit Unchecked Personal Data Consent */}
              <div className="p-4 border border-zinc-300 bg-[#FAFAFA] space-y-2.5">
                <p className="text-xs font-semibold text-zinc-950">
                  Đồng ý xử lý dữ liệu cá nhân (Nghị định 330/2026 & Luật 91/2025/QH15)
                </p>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  {legalConfig.legalEntityName} thu thập Họ tên, Email, Số điện thoại và Địa chỉ của
                  bạn chỉ để xử lý đơn hàng, giao nhận và thực hiện nghĩa vụ kế toán – thuế. Chúng
                  tôi không tự động chạy quảng cáo bám đuổi (Google Ads/GA4) trái phép. Bạn có quyền
                  xem, sửa, rút lại đồng ý hoặc yêu cầu xóa dữ liệu bất kỳ lúc nào.
                </p>
                <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={personalDataConsent}
                    onChange={(e) => setPersonalDataConsent(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-zinc-950 shrink-0"
                  />
                  <span className="text-xs text-zinc-900 leading-relaxed">
                    Tôi đã đọc{' '}
                    <button
                      type="button"
                      onClick={() => onOpenPolicy('privacy')}
                      className="underline font-semibold"
                    >
                      Chính sách bảo mật & Bảo vệ dữ liệu cá nhân
                    </button>{' '}
                    và đồng ý cho SỢI ATELIER xử lý dữ liệu cá nhân nêu trên để thực hiện đơn hàng
                    này.
                  </span>
                </label>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleNextFromStep1}
                  className="px-6 py-3 bg-zinc-950 text-white text-sm font-medium hover:bg-zinc-800 transition-colors"
                >
                  Tiếp tục: Chọn phương thức thanh toán
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Payment Method Selection + Cross-Border Transfer Disclosure */}
          {step === 2 && (
            <div className="border border-zinc-200 p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="font-serif text-2xl font-medium text-zinc-950 mb-1">
                  Chọn phương thức thanh toán trực tuyến
                </h2>
                <p className="text-xs text-zinc-500">
                  Mọi giao dịch được khởi tạo và xác thực trực tiếp trên hệ thống backend bảo mật.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(
                  [
                    {
                      id: 'vietqr' as PaymentMethod,
                      title: 'VietQR (Chuyển khoản 24/7)',
                      desc: 'Sinh mã QR chuẩn EMVCo/NAPAS tự điền chính xác số tiền và nội dung đơn.',
                      icon: QrCode,
                      scope: 'Xử lý nội địa (Việt Nam)',
                    },
                    {
                      id: 'momo' as PaymentMethod,
                      title: 'Ví điện tử MoMo',
                      desc: 'Quét mã QR MoMo thanh toán nhanh và nhận xác nhận trạng thái tức thì.',
                      icon: Wallet,
                      scope: 'Xử lý nội địa (Việt Nam)',
                    },
                    {
                      id: 'visa' as PaymentMethod,
                      title: 'Thẻ Visa / Mastercard',
                      desc: 'Hỗ trợ kiểm tra chuẩn Luhn và xác thực bảo mật 3D-Secure OTP.',
                      icon: CreditCard,
                      scope: 'Cổng thanh toán quốc tế',
                    },
                    {
                      id: 'paypal' as PaymentMethod,
                      title: 'PayPal (Quốc tế)',
                      desc: 'Quy đổi minh bạch từ VND sang USD trước khi duyệt giao dịch.',
                      icon: Landmark,
                      scope: 'Cổng thanh toán quốc tế',
                    },
                  ] as const
                ).map((method) => {
                  const Icon = method.icon;
                  const selected = paymentMethod === method.id;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(method.id);
                        setStepError('');
                      }}
                      className={`p-4 border text-left transition-colors ${
                        selected
                          ? 'border-zinc-950 bg-[#FAFAFA]'
                          : 'border-zinc-200 bg-white hover:border-zinc-400'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <Icon className="w-5 h-5 text-zinc-900" aria-hidden="true" />
                        <span className="text-[11px] text-zinc-500">{method.scope}</span>
                      </div>
                      <p className="text-sm font-semibold text-zinc-950 mb-1">{method.title}</p>
                      <p className="text-xs text-zinc-600 leading-relaxed">{method.desc}</p>
                    </button>
                  );
                })}
              </div>

              {/* Compliance Items #5a & #5b: Mandatory Cross-Border Data Transfer Notice & Explicit Consent */}
              {isCrossBorderGateway && (
                <div className="p-4 border border-zinc-400 bg-[#FAFAFA] space-y-2.5">
                  <p className="text-xs font-semibold text-zinc-950">
                    Thông báo & Đồng ý chuyển dữ liệu cá nhân ra nước ngoài (Khoản 2 Điều 56 NĐ
                    330/2026)
                  </p>
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    Khi thanh toán qua <strong>{PAYMENT_METHOD_LABELS[paymentMethod]}</strong>, một
                    phần thông tin giao dịch tối thiểu (mã đơn hàng, email xác thực, số tiền và thông
                    tin định danh phiên thanh toán) được truyền tới máy chủ xử lý thanh toán quốc tế
                    đặt ngoài lãnh thổ Việt Nam. Hệ thống lưu vết sự đồng ý của bạn và thực hiện
                    nghĩa vụ đánh giá tác động chuyển dữ liệu xuyên biên giới theo quy định pháp luật.
                  </p>
                  <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={crossBorderConsent}
                      onChange={(e) => setCrossBorderConsent(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-zinc-950 shrink-0"
                    />
                    <span className="text-xs text-zinc-900 leading-relaxed">
                      Tôi đã được thông báo rõ và đồng ý cho phép chuyển dữ liệu giao dịch tối thiểu
                      ra nước ngoài để xử lý thanh toán qua{' '}
                      <strong>{PAYMENT_METHOD_LABELS[paymentMethod]}</strong>.
                    </span>
                  </label>
                </div>
              )}

              <div className="pt-2 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-5 py-2.5 border border-zinc-300 text-sm font-medium text-zinc-800 hover:border-zinc-950"
                >
                  Quay lại Bước 1
                </button>
                <button
                  type="button"
                  onClick={handleNextFromStep2}
                  className="px-6 py-3 bg-zinc-950 text-white text-sm font-medium hover:bg-zinc-800 transition-colors"
                >
                  Tiếp tục: Rà soát & Sửa đổi đơn hàng
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Mandatory Order Review, Inline Edit & General Terms Acceptance (Item #3 & #6) */}
          {step === 3 && (
            <div className="border border-zinc-200 p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="font-serif text-2xl font-medium text-zinc-950 mb-1">
                  Rà soát & Sửa đổi nội dung đơn hàng trước khi đặt mua
                </h2>
                <p className="text-xs text-zinc-500">
                  Theo Điều 12 Luật 122/2025/QH15, bạn có thể kiểm tra và chỉnh sửa trực tiếp số
                  lượng, thông tin giao nhận hoặc phương thức thanh toán trước khi xác nhận giao kết
                  đơn hàng.
                </p>
              </div>

              {/* Editable Shipping & Payment Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 border border-zinc-200 bg-[#FAFAFA]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-zinc-950">Thông tin giao nhận</span>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="underline text-zinc-700 hover:text-zinc-950"
                    >
                      Sửa thông tin
                    </button>
                  </div>
                  <p className="font-medium text-zinc-900">{customerName}</p>
                  <p className="text-zinc-600 mt-0.5">{customerPhone} · {customerEmail}</p>
                  <p className="text-zinc-600 mt-0.5">{shippingAddress}</p>
                  {note && <p className="text-zinc-500 mt-1">Ghi chú: {note}</p>}
                </div>

                <div className="p-4 border border-zinc-200 bg-[#FAFAFA]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-zinc-950">Phương thức thanh toán</span>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="underline text-zinc-700 hover:text-zinc-950"
                    >
                      Đổi phương thức
                    </button>
                  </div>
                  <p className="font-medium text-zinc-900">
                    {PAYMENT_METHOD_LABELS[paymentMethod]}
                  </p>
                  <p className="text-zinc-600 mt-1">
                    Đồng ý xử lý dữ liệu cá nhân: <strong className="text-zinc-950">Đã xác nhận</strong>
                  </p>
                  {isCrossBorderGateway && (
                    <p className="text-zinc-600 mt-0.5">
                      Đồng ý chuyển dữ liệu quốc tế: <strong className="text-zinc-950">Đã xác nhận</strong>
                    </p>
                  )}
                </div>
              </div>

              {/* Inline Editable Items Table */}
              <div>
                <h3 className="text-xs font-semibold text-zinc-950 mb-3">
                  Sản phẩm trong đơn (có thể tăng/giảm số lượng hoặc xóa trực tiếp)
                </h3>
                <div className="border border-zinc-200 divide-y divide-zinc-200">
                  {items.map((item) => (
                    <div
                      key={`${item.productId}-${item.size}-${item.color}`}
                      className="p-3.5 flex items-center justify-between gap-4 flex-wrap"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-12 h-16 object-cover bg-zinc-100 border border-zinc-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-zinc-950 truncate">{item.name}</p>
                          <p className="text-xs text-zinc-500">
                            Size {item.size} · {item.color} · {formatVnd(item.unitPriceVnd)}/sp
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="inline-flex items-center border border-zinc-200">
                          <button
                            type="button"
                            aria-label="Giảm số lượng"
                            onClick={() => onUpdateQty(item.productId, item.size, item.color, -1)}
                            className="w-8 h-8 flex items-center justify-center hover:bg-zinc-100"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-8 text-center font-mono tabular-nums text-xs">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Tăng số lượng"
                            onClick={() => onUpdateQty(item.productId, item.size, item.color, 1)}
                            className="w-8 h-8 flex items-center justify-center hover:bg-zinc-100"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="font-mono tabular-nums text-sm font-medium text-zinc-950 min-w-[92px] text-right">
                          {formatVnd(item.unitPriceVnd * item.quantity)}
                        </span>
                        <button
                          type="button"
                          aria-label={`Xóa ${item.name}`}
                          onClick={() => onRemoveItem(item.productId, item.size, item.color)}
                          className="p-1 text-zinc-400 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mandatory General Transaction Terms Summary (Compliant with Article 25 BVQLNTD) */}
              <div className="border border-zinc-300 bg-[#FAFAFA] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-zinc-950">
                    Tóm tắt Điều kiện Giao dịch chung (Bắt buộc xác nhận trước khi đặt mua)
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenPolicy('terms')}
                    className="text-xs underline text-zinc-800 hover:text-zinc-950"
                  >
                    Đọc toàn văn
                  </button>
                </div>

                <div className="max-h-36 overflow-y-auto bg-white border border-zinc-200 p-3 text-xs text-zinc-600 space-y-2 leading-relaxed">
                  <p>
                    <strong>1. Giá & Thuế GTGT:</strong> Tổng thanh toán hiển thị đã bao gồm thuế
                    GTGT (VAT 8%) và phí vận chuyển (miễn phí cho đơn từ 2.000.000đ). Không phát
                    sinh phụ phí ẩn.
                  </p>
                  <p>
                    <strong>2. Quyền đổi trả & Hoàn tiền 100% (Điều 25 Luật BVQLNTD):</strong> Khách
                    hàng được quyền đổi mới hoặc hoàn tiền 100% (kèm chi phí vận chuyển) nếu sản
                    phẩm có lỗi sản xuất, giao sai mẫu/kích cỡ, hư hại khi vận chuyển hoặc người bán
                    không giao được hàng. Hỗ trợ đổi size theo nhu cầu trong 14 ngày.
                  </p>
                  <p>
                    <strong>3. Kiểm hàng & Khiếu nại:</strong> Khách hàng được kiểm tra ngoại quan
                    và đúng mẫu/size khi nhận hàng; mọi khiếu nại được phản hồi trong 24 giờ và xử
                    lý tối đa 07 ngày làm việc qua hotline {legalConfig.hotline} hoặc mục Tra cứu
                    đơn hàng.
                  </p>
                </div>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-zinc-950 shrink-0"
                  />
                  <span className="text-xs text-zinc-900 leading-relaxed">
                    Tôi đã rà soát chính xác toàn bộ nội dung đơn hàng, giá bán đã gồm VAT 8% và đồng
                    ý với{' '}
                    <button
                      type="button"
                      onClick={() => onOpenPolicy('terms')}
                      className="underline font-semibold"
                    >
                      Điều kiện giao dịch chung
                    </button>{' '}
                    cùng{' '}
                    <button
                      type="button"
                      onClick={() => onOpenPolicy('return_refund')}
                      className="underline font-semibold"
                    >
                      Chính sách đổi trả & hoàn tiền
                    </button>
                    .
                  </span>
                </label>
              </div>

              <div className="pt-2 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-5 py-2.5 border border-zinc-300 text-sm font-medium text-zinc-800 hover:border-zinc-950"
                >
                  Quay lại Bước 2
                </button>
                <button
                  type="button"
                  disabled={quoteLoading || !quote}
                  onClick={() => void handleConfirmReviewToPayment()}
                  className="px-6 py-3 bg-zinc-950 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50 transition-colors"
                >
                  Xác nhận đặt hàng & Mở cổng thanh toán
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: Backend-Powered Payment Gateway Interface */}
          {step === 4 && (
            <div className="border border-zinc-200 p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-zinc-200">
                <div>
                  <p className="text-xs text-zinc-500">Cổng thanh toán backend xác thực</p>
                  <h2 className="font-serif text-2xl font-medium text-zinc-950">
                    {PAYMENT_METHOD_LABELS[paymentMethod]}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="text-xs underline text-zinc-600 hover:text-zinc-950"
                >
                  Quay lại rà soát đơn
                </button>
              </div>

              {gatewayError && (
                <div
                  role="alert"
                  className="p-4 border border-red-300 bg-red-50 text-sm text-red-800"
                >
                  {gatewayError}
                </div>
              )}

              {/* GATEWAY 1: VIETQR (Authentic EMVCo / NAPAS QR SVG) */}
              {paymentMethod === 'vietqr' && (
                <div className="space-y-6">
                  {gatewayLoading && !vietqrSession ? (
                    <p className="text-sm text-zinc-600 py-8 text-center">
                      Đang khởi tạo mã VietQR chuẩn EMVCo/NAPAS từ máy chủ...
                    </p>
                  ) : vietqrSession ? (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                      <div className="md:col-span-5 text-center p-5 bg-[#FAFAFA] border border-zinc-200">
                        <QRCodeSvg
                          matrix={vietqrSession.qrMatrix}
                          label={`Mã VietQR thanh toán đơn hàng ${vietqrSession.orderCode}`}
                          sizePx={220}
                        />
                        <p className="text-xs font-medium text-zinc-950 mt-3">
                          Quét bằng ứng dụng ngân hàng Việt Nam
                        </p>
                        <p className="text-xs text-zinc-500 mt-1 font-mono tabular-nums">
                          Hiệu lực còn lại: {formatCountdown(countdownSec)}
                        </p>
                      </div>

                      <div className="md:col-span-7 space-y-3 text-sm">
                        <div className="p-3.5 border border-zinc-200 flex items-center justify-between gap-2">
                          <div>
                            <p className="text-xs text-zinc-500">Ngân hàng thụ hưởng</p>
                            <p className="font-medium text-zinc-950">
                              {vietqrSession.bankInfo.bankShortName} (BIN:{' '}
                              <span className="font-mono">{vietqrSession.bankInfo.bankBin}</span>)
                            </p>
                          </div>
                        </div>

                        <div className="p-3.5 border border-zinc-200 flex items-center justify-between gap-2">
                          <div>
                            <p className="text-xs text-zinc-500">Số tài khoản</p>
                            <p className="font-mono font-semibold text-zinc-950">
                              {vietqrSession.bankInfo.accountNumber}
                            </p>
                            <p className="text-xs text-zinc-600 mt-0.5">
                              {vietqrSession.bankInfo.accountName}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              void copyText('acc', vietqrSession.bankInfo.accountNumber)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-zinc-300 text-xs hover:border-zinc-950"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>{copiedField === 'acc' ? 'Đã chép' : 'Sao chép'}</span>
                          </button>
                        </div>

                        <div className="p-3.5 border border-zinc-200 flex items-center justify-between gap-2">
                          <div>
                            <p className="text-xs text-zinc-500">Số tiền chính xác (gồm VAT 8%)</p>
                            <p className="font-mono tabular-nums text-base font-semibold text-zinc-950">
                              {formatVnd(vietqrSession.amountVnd)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              void copyText('amt', String(vietqrSession.amountVnd))
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-zinc-300 text-xs hover:border-zinc-950"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>{copiedField === 'amt' ? 'Đã chép' : 'Sao chép'}</span>
                          </button>
                        </div>

                        <div className="p-3.5 border border-zinc-200 flex items-center justify-between gap-2">
                          <div>
                            <p className="text-xs text-zinc-500">Nội dung chuyển khoản</p>
                            <p className="font-mono font-semibold text-zinc-950">
                              {vietqrSession.bankInfo.transferContent}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              void copyText('memo', vietqrSession.bankInfo.transferContent)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-zinc-300 text-xs hover:border-zinc-950"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>{copiedField === 'memo' ? 'Đã chép' : 'Sao chép'}</span>
                          </button>
                        </div>

                        <div className="pt-2">
                          <button
                            type="button"
                            disabled={gatewayLoading}
                            onClick={() => void handleConfirmVietQR()}
                            className="w-full py-3 bg-zinc-950 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50 transition-colors"
                          >
                            {gatewayLoading
                              ? 'Đang xác thực giao dịch ngân hàng...'
                              : 'Xác nhận đã chuyển khoản VietQR (Mô phỏng webhook NAPAS)'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              )}

              {/* GATEWAY 2: VISA / MASTERCARD (Luhn + 3D-Secure OTP) */}
              {paymentMethod === 'visa' && (
                <div>
                  {!visa3dsSession ? (
                    <form onSubmit={(e) => void handleSubmitVisa(e)} className="space-y-4">
                      <div className="p-3.5 bg-[#FAFAFA] border border-zinc-200 text-xs text-zinc-600 flex items-center justify-between gap-3 flex-wrap">
                        <span className="flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5 text-zinc-900" />
                          <span>
                            Số thẻ kiểm tra chuẩn Luhn trên backend và không lưu trữ PAN/CVV.
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setCardHolder('NGUYEN MINH ANH');
                            setCardNumber('4242 4242 4242 4242');
                            setCardExpiry('12/28');
                            setCardCvv('424');
                          }}
                          className="underline font-medium text-zinc-950"
                        >
                          Điền nhanh thẻ thử nghiệm Visa
                        </button>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                          Tên chủ thẻ (in hoa không dấu) *
                        </label>
                        <input
                          type="text"
                          required
                          value={cardHolder}
                          onChange={(e) => setCardHolder(e.target.value.toUpperCase())}
                          placeholder="NGUYEN MINH ANH"
                          className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 font-mono focus:outline-none focus:border-zinc-950"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                          Số thẻ Visa / Mastercard *
                        </label>
                        <input
                          type="text"
                          required
                          inputMode="numeric"
                          maxLength={23}
                          value={cardNumber}
                          onChange={(e) => setCardNumber(e.target.value)}
                          placeholder="4242 4242 4242 4242"
                          className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 font-mono focus:outline-none focus:border-zinc-950"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                            Ngày hết hạn (MM/YY) *
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={5}
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(e.target.value)}
                            placeholder="12/28"
                            className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 font-mono focus:outline-none focus:border-zinc-950"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                            Mã bảo mật CVV/CVC *
                          </label>
                          <input
                            type="password"
                            required
                            inputMode="numeric"
                            maxLength={4}
                            value={cardCvv}
                            onChange={(e) => setCardCvv(e.target.value)}
                            placeholder="***"
                            className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 font-mono focus:outline-none focus:border-zinc-950"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={gatewayLoading}
                        className="w-full py-3 bg-zinc-950 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50"
                      >
                        {gatewayLoading
                          ? 'Đang kiểm tra thẻ...'
                          : `Tiếp tục xác thực 3D-Secure (${quote ? formatVnd(quote.grandTotalVnd) : ''})`}
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={(e) => void handleVerifyVisa3DS(e)} className="space-y-4">
                      <div className="p-4 bg-[#FAFAFA] border border-zinc-300 space-y-2 text-xs">
                        <div className="flex items-center gap-2 font-semibold text-zinc-950">
                          <ShieldCheck className="w-4 h-4" />
                          <span>
                            Xác thực 3D-Secure · {visa3dsSession.cardBrand} ****{' '}
                            {visa3dsSession.cardLast4}
                          </span>
                        </div>
                        <p className="text-zinc-600">{visa3dsSession.message}</p>
                        <p className="text-zinc-900">
                          Mã OTP môi trường Sandbox:{' '}
                          <strong className="font-mono text-sm">
                            {visa3dsSession.demoOtpHint}
                          </strong>
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                          Nhập mã OTP 6 chữ số *
                        </label>
                        <input
                          type="text"
                          required
                          inputMode="numeric"
                          maxLength={6}
                          value={otpInput}
                          onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                          placeholder="Nhập 6 số OTP"
                          className="w-full px-3.5 py-2.5 text-base border border-zinc-300 font-mono tracking-widest focus:outline-none focus:border-zinc-950"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={gatewayLoading || otpInput.length !== 6}
                        className="w-full py-3 bg-zinc-950 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50"
                      >
                        {gatewayLoading ? 'Đang xác thực OTP...' : 'Xác nhận thanh toán 3D-Secure'}
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* GATEWAY 3: PAYPAL (Transparent VND -> USD Conversion + Capture) */}
              {paymentMethod === 'paypal' && (
                <div className="space-y-5">
                  {gatewayLoading && !paypalSession ? (
                    <p className="text-sm text-zinc-600 py-8 text-center">
                      Đang khởi tạo phiên PayPal Express Checkout...
                    </p>
                  ) : paypalSession ? (
                    <form onSubmit={(e) => void handleCapturePayPal(e)} className="space-y-4">
                      <div className="p-4 bg-[#FAFAFA] border border-zinc-200 space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-zinc-600">Mã phiên PayPal</span>
                          <span className="font-mono font-medium text-zinc-950">
                            {paypalSession.paypalOrderId}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-600">Số tiền quy đổi (VND)</span>
                          <span className="font-mono tabular-nums text-zinc-950">
                            {formatVnd(paypalSession.amountVnd)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-600">Tỷ giá tham chiếu</span>
                          <span className="font-mono tabular-nums text-zinc-700">
                            1 USD = {formatVnd(paypalSession.exchangeRate)}
                          </span>
                        </div>
                        <div className="pt-2 border-t border-zinc-200 flex justify-between font-semibold text-zinc-950">
                          <span>Tổng thanh toán PayPal</span>
                          <span className="font-mono tabular-nums text-base">
                            {formatUsd(paypalSession.amountUsd)}
                          </span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                          Email tài khoản PayPal (Sandbox) *
                        </label>
                        <input
                          type="email"
                          required
                          value={paypalEmail}
                          onChange={(e) => setPaypalEmail(e.target.value)}
                          placeholder="buyer@example.com"
                          className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-zinc-950"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={gatewayLoading}
                        className="w-full py-3 bg-[#003087] text-white text-sm font-medium hover:bg-[#002569] disabled:opacity-50 transition-colors"
                      >
                        {gatewayLoading
                          ? 'Đang thu tiền (Capture) trên PayPal...'
                          : `Phê duyệt & Thanh toán ${formatUsd(paypalSession.amountUsd)} qua PayPal`}
                      </button>
                    </form>
                  ) : null}
                </div>
              )}

              {/* GATEWAY 4: MOMO E-WALLET (QR + Webhook Confirmation) */}
              {paymentMethod === 'momo' && (
                <div className="space-y-6">
                  {gatewayLoading && !momoSession ? (
                    <p className="text-sm text-zinc-600 py-8 text-center">
                      Đang tạo mã QR thanh toán Ví MoMo...
                    </p>
                  ) : momoSession ? (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                      <div className="md:col-span-5 text-center p-5 bg-[#FAFAFA] border border-zinc-200">
                        <QRCodeSvg
                          matrix={momoSession.qrMatrix}
                          label={`Mã QR ví MoMo đơn hàng ${momoSession.orderCode}`}
                          sizePx={220}
                        />
                        <p className="text-xs font-semibold text-[#A50064] mt-3">
                          Quét bằng ứng dụng Ví MoMo
                        </p>
                        <p className="text-xs text-zinc-500 mt-1 font-mono tabular-nums">
                          Hiệu lực còn lại: {formatCountdown(countdownSec)}
                        </p>
                      </div>

                      <div className="md:col-span-7 space-y-4 text-sm">
                        <div className="p-4 border border-zinc-200 space-y-2">
                          <div className="flex justify-between">
                            <span className="text-zinc-600">Đơn vị thụ hưởng</span>
                            <span className="font-medium text-zinc-950">
                              {momoSession.merchantName}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-zinc-600">Mã yêu cầu MoMo</span>
                            <span className="font-mono text-zinc-950">
                              {momoSession.momoRequestId}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-zinc-600">Số tiền thanh toán</span>
                            <span className="font-mono tabular-nums font-semibold text-zinc-950">
                              {formatVnd(momoSession.amountVnd)}
                            </span>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                            Số điện thoại Ví MoMo xác nhận (Sandbox)
                          </label>
                          <input
                            type="tel"
                            value={momoPhone}
                            onChange={(e) => setMomoPhone(e.target.value)}
                            placeholder="0908 123 456"
                            className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 font-mono focus:outline-none focus:border-zinc-950"
                          />
                        </div>

                        <button
                          type="button"
                          disabled={gatewayLoading}
                          onClick={() => void handleConfirmMoMo()}
                          className="w-full py-3 bg-[#A50064] text-white text-sm font-medium hover:bg-[#8A0054] disabled:opacity-50 transition-colors"
                        >
                          {gatewayLoading
                            ? 'Đang nhận xác thực IPN từ MoMo...'
                            : 'Xác nhận thanh toán Ví MoMo (Sandbox)'}
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Order Summary Sidebar */}
        <aside className="lg:col-span-4 border border-zinc-200 bg-[#FAFAFA] p-6 lg:sticky lg:top-24">
          <h2 className="font-serif text-xl font-medium text-zinc-950 pb-3 border-b border-zinc-200">
            Tóm tắt đơn hàng
          </h2>

          <div className="py-4 space-y-3 max-h-64 overflow-y-auto border-b border-zinc-200">
            {items.map((item) => (
              <div
                key={`${item.productId}-${item.size}-${item.color}`}
                className="flex justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-medium text-zinc-950 truncate">{item.name}</p>
                  <p className="text-zinc-500">
                    Size {item.size} · {item.color} · x{item.quantity}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-zinc-950 shrink-0">
                  {formatVnd(item.unitPriceVnd * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="py-4 space-y-2 text-xs">
            <div className="flex justify-between text-zinc-600">
              <span>Tạm tính (chưa gồm VAT)</span>
              <span className="font-mono tabular-nums">
                {quote ? formatVnd(quote.subtotalBeforeVatVnd) : '...'}
              </span>
            </div>
            <div className="flex justify-between text-zinc-600">
              <span>Thuế GTGT (VAT 8%)</span>
              <span className="font-mono tabular-nums">
                {quote ? formatVnd(quote.vatAmountVnd) : '...'}
              </span>
            </div>
            <div className="flex justify-between text-zinc-600">
              <span>Phí vận chuyển</span>
              <span className="font-mono tabular-nums">
                {quote
                  ? quote.shippingFeeVnd === 0
                    ? 'Miễn phí'
                    : formatVnd(quote.shippingFeeVnd)
                  : '...'}
              </span>
            </div>
            <div className="pt-3 border-t border-zinc-200 flex justify-between items-baseline text-sm">
              <span className="font-semibold text-zinc-950">Tổng thanh toán</span>
              <span className="font-mono tabular-nums text-lg font-semibold text-zinc-950">
                {quote ? formatVnd(quote.grandTotalVnd) : '...'}
              </span>
            </div>
            {paymentMethod === 'paypal' && quote && (
              <p className="text-[11px] text-zinc-500 text-right font-mono tabular-nums">
                Quy đổi PayPal: {formatUsd(quote.grandTotalUsd)}
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-zinc-200 text-[11px] text-zinc-500 leading-relaxed space-y-1">
            <p>Giá sản phẩm đã bao gồm thuế GTGT (VAT 8%).</p>
            <p>Miễn phí giao hàng cho đơn hàng từ 2.000.000đ.</p>
            <p>Cam kết hoàn tiền 100% khi sản phẩm lỗi hoặc không giao được hàng.</p>
          </div>
        </aside>
      </div>
    </section>
  );
}
