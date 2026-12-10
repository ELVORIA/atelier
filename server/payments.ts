import crypto from 'node:crypto';
import type { Request, Response, Router } from 'express';
import express from 'express';
import { buildVietQRPayload, generateQRMatrix, SUPPORTED_VN_BANKS } from './vietqr.ts';

const SIGNING_SECRET =
  process.env.PAYMENT_SIGNING_SECRET && process.env.PAYMENT_SIGNING_SECRET.trim().length >= 16
    ? process.env.PAYMENT_SIGNING_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const VAT_RATE = 0.08;
const FREE_SHIPPING_THRESHOLD_VND = 2_000_000;
const STANDARD_SHIPPING_FEE_VND = 35_000;
const USD_VND_EXCHANGE_RATE = 25_400;

interface PaymentSession {
  sessionId: string;
  orderCode: string;
  gateway: 'vietqr' | 'visa' | 'paypal' | 'momo';
  amountVnd: number;
  amountUsd?: number;
  status: 'PENDING' | 'PENDING_3DS' | 'PAID' | 'FAILED' | 'EXPIRED';
  createdAt: string;
  expiresAt: number;
  paidAt?: string;
  transactionId?: string;
  signature?: string;
  details: Record<string, string | number | boolean>;
  otpCode?: string;
  otpAttempts?: number;
}

const sessions = new Map<string, PaymentSession>();

function signReceipt(payload: {
  sessionId: string;
  orderCode: string;
  gateway: string;
  amountVnd: number;
  transactionId: string;
  paidAt: string;
}): string {
  const canonical = `${payload.sessionId}|${payload.orderCode}|${payload.gateway}|${payload.amountVnd}|${payload.transactionId}|${payload.paidAt}`;
  return crypto.createHmac('sha256', SIGNING_SECRET).update(canonical).digest('hex').slice(0, 32);
}

function luhnCheck(cardDigits: string): boolean {
  if (!/^\d{13,19}$/.test(cardDigits)) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = cardDigits.length - 1; i >= 0; i--) {
    let digit = Number(cardDigits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function detectCardBrand(digits: string): 'Visa' | 'Mastercard' | null {
  if (/^4\d{12}(\d{3})?(\d{3})?$/.test(digits)) return 'Visa';
  if (/^(5[1-5]\d{14}|2(2[2-9]\d|2[3-9]\d|[3-6]\d{2}|7[01]\d|720)\d{12})$/.test(digits)) {
    return 'Mastercard';
  }
  return null;
}

function parseOrderCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toUpperCase();
  if (!/^[A-Z0-9\-]{6,32}$/.test(cleaned)) return null;
  return cleaned;
}

function parseAmountVnd(raw: unknown): number | null {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return null;
  const rounded = Math.round(raw);
  if (rounded < 10_000 || rounded > 500_000_000) return null;
  return rounded;
}

function cleanupExpiredSessions(): void {
  const now = Date.now();
  for (const [id, session] of sessions.entries()) {
    if (now > session.expiresAt + 30 * 60 * 1000) {
      sessions.delete(id);
    }
  }
}

export function createPaymentRouter(): Router {
  const router = express.Router();

  // 1. Authoritative Checkout Quote (VAT 8% inclusive breakdown + Shipping + USD rate)
  router.post('/checkout/quote', (req: Request, res: Response) => {
    const items = req.body?.items;
    if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
      res.status(400).json({ error: 'Danh sách sản phẩm không hợp lệ.' });
      return;
    }

    let itemsTotalInclVat = 0;
    let totalQuantity = 0;

    for (const item of items) {
      const unitPrice = typeof item?.unitPriceVnd === 'number' ? Math.round(item.unitPriceVnd) : 0;
      const quantity = typeof item?.quantity === 'number' ? Math.round(item.quantity) : 0;
      if (unitPrice < 10_000 || unitPrice > 200_000_000 || quantity < 1 || quantity > 20) {
        res.status(400).json({ error: 'Đơn giá hoặc số lượng sản phẩm không hợp lệ.' });
        return;
      }
      itemsTotalInclVat += unitPrice * quantity;
      totalQuantity += quantity;
    }

    const subtotalBeforeVatVnd = Math.round(itemsTotalInclVat / (1 + VAT_RATE));
    const vatAmountVnd = itemsTotalInclVat - subtotalBeforeVatVnd;
    const shippingFeeVnd =
      itemsTotalInclVat >= FREE_SHIPPING_THRESHOLD_VND ? 0 : STANDARD_SHIPPING_FEE_VND;
    const grandTotalVnd = itemsTotalInclVat + shippingFeeVnd;
    const grandTotalUsd = Number((grandTotalVnd / USD_VND_EXCHANGE_RATE).toFixed(2));

    res.json({
      totalQuantity,
      itemsTotalInclVatVnd: itemsTotalInclVat,
      subtotalBeforeVatVnd,
      vatRate: VAT_RATE,
      vatAmountVnd,
      shippingFeeVnd,
      freeShippingThresholdVnd: FREE_SHIPPING_THRESHOLD_VND,
      grandTotalVnd,
      grandTotalUsd,
      usdExchangeRate: USD_VND_EXCHANGE_RATE,
    });
  });

  // 2. VietQR (Authentic EMVCo / NAPAS 247 QR Generation)
  router.post('/payments/vietqr', (req: Request, res: Response) => {
    cleanupExpiredSessions();
    const orderCode = parseOrderCode(req.body?.orderCode);
    const amountVnd = parseAmountVnd(req.body?.amountVnd);
    const bankBinRaw = typeof req.body?.bankBin === 'string' ? req.body.bankBin.trim() : '970436';
    const accountNumberRaw =
      typeof req.body?.accountNumber === 'string' ? req.body.accountNumber.trim() : '102899001122';
    const accountNameRaw =
      typeof req.body?.accountName === 'string' && req.body.accountName.trim().length > 0
        ? req.body.accountName.trim().slice(0, 80)
        : 'HO KINH DOANH SOI ATELIER';

    if (!orderCode || !amountVnd) {
      res.status(400).json({ error: 'Mã đơn hàng hoặc số tiền thanh toán không hợp lệ.' });
      return;
    }

    const bankBin = SUPPORTED_VN_BANKS[bankBinRaw] ? bankBinRaw : '970436';
    const accountNumber = accountNumberRaw.replace(/[^a-zA-Z0-9]/g, '').slice(0, 24) || '102899001122';
    const transferContent = `THANH TOAN ${orderCode}`;

    const payload = buildVietQRPayload({
      bankBin,
      accountNumber,
      amountVnd,
      description: transferContent,
    });
    const qrMatrix = generateQRMatrix(payload);

    const sessionId = `vqr_${crypto.randomBytes(8).toString('hex')}`;
    const expiresAt = Date.now() + 15 * 60 * 1000;

    const session: PaymentSession = {
      sessionId,
      orderCode,
      gateway: 'vietqr',
      amountVnd,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      expiresAt,
      details: {
        bankBin,
        bankShortName: SUPPORTED_VN_BANKS[bankBin].shortName,
        bankFullName: SUPPORTED_VN_BANKS[bankBin].name,
        accountNumber,
        accountName: accountNameRaw,
        transferContent,
      },
    };
    sessions.set(sessionId, session);

    res.json({
      sessionId,
      orderCode,
      gateway: 'vietqr',
      status: session.status,
      amountVnd,
      expiresAt,
      bankInfo: session.details,
      qrMatrix,
    });
  });

  router.post('/payments/vietqr/confirm', (req: Request, res: Response) => {
    const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId.trim() : '';
    const session = sessions.get(sessionId);
    if (!session || session.gateway !== 'vietqr') {
      res.status(404).json({ error: 'Không tìm thấy phiên thanh toán VietQR.' });
      return;
    }
    if (Date.now() > session.expiresAt) {
      session.status = 'EXPIRED';
      res.status(410).json({ error: 'Mã VietQR đã hết hạn. Vui lòng tạo lại mã mới.' });
      return;
    }

    const paidAt = new Date().toISOString();
    const transactionId = `NAPAS-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
    const signature = signReceipt({
      sessionId: session.sessionId,
      orderCode: session.orderCode,
      gateway: 'vietqr',
      amountVnd: session.amountVnd,
      transactionId,
      paidAt,
    });

    session.status = 'PAID';
    session.paidAt = paidAt;
    session.transactionId = transactionId;
    session.signature = signature;

    res.json({
      sessionId: session.sessionId,
      orderCode: session.orderCode,
      gateway: 'vietqr',
      status: 'PAID',
      amountVnd: session.amountVnd,
      transactionId,
      paidAt,
      signature,
      paymentSummary: `VietQR (${session.details.bankShortName}) · ${session.details.transferContent}`,
    });
  });

  // 3. Visa / Mastercard Processing (Server Luhn + Expiry + 3D-Secure OTP)
  router.post('/payments/visa/process', (req: Request, res: Response) => {
    cleanupExpiredSessions();
    const orderCode = parseOrderCode(req.body?.orderCode);
    const amountVnd = parseAmountVnd(req.body?.amountVnd);
    const holderName =
      typeof req.body?.holderName === 'string' ? req.body.holderName.trim().toUpperCase() : '';
    const cardNumber =
      typeof req.body?.cardNumber === 'string' ? req.body.cardNumber.replace(/[\s-]/g, '') : '';
    const expiry = typeof req.body?.expiry === 'string' ? req.body.expiry.trim() : '';
    const cvv = typeof req.body?.cvv === 'string' ? req.body.cvv.trim() : '';

    if (!orderCode || !amountVnd) {
      res.status(400).json({ error: 'Mã đơn hàng hoặc số tiền không hợp lệ.' });
      return;
    }
    if (holderName.length < 3 || holderName.length > 64 || !/^[A-Z\s'.-]+$/.test(holderName)) {
      res.status(400).json({ error: 'Tên chủ thẻ không hợp lệ (chỉ nhập chữ không dấu).' });
      return;
    }
    const brand = detectCardBrand(cardNumber);
    if (!brand || !luhnCheck(cardNumber)) {
      res.status(400).json({
        error: 'Số thẻ Visa/Mastercard không hợp lệ (không đạt kiểm tra chuẩn Luhn).',
      });
      return;
    }
    const expMatch = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry);
    if (!expMatch) {
      res.status(400).json({ error: 'Ngày hết hạn thẻ phải theo định dạng MM/YY.' });
      return;
    }
    const expMonth = Number(expMatch[1]);
    const expYear = 2000 + Number(expMatch[2]);
    const now = new Date();
    if (
      expYear < now.getFullYear() ||
      (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)
    ) {
      res.status(400).json({ error: 'Thẻ thanh toán đã hết hạn sử dụng.' });
      return;
    }
    if (!/^\d{3,4}$/.test(cvv)) {
      res.status(400).json({ error: 'Mã bảo mật CVV/CVC không hợp lệ.' });
      return;
    }

    const sessionId = `card_${crypto.randomBytes(8).toString('hex')}`;
    const otpCode = String(crypto.randomInt(100000, 999999));
    const cardLast4 = cardNumber.slice(-4);

    const session: PaymentSession = {
      sessionId,
      orderCode,
      gateway: 'visa',
      amountVnd,
      status: 'PENDING_3DS',
      createdAt: new Date().toISOString(),
      expiresAt: Date.now() + 10 * 60 * 1000,
      otpCode,
      otpAttempts: 0,
      details: {
        cardBrand: brand,
        cardLast4,
        holderName,
      },
    };
    sessions.set(sessionId, session);

    // Note: Raw PAN and CVV are discarded immediately and never stored.
    res.json({
      sessionId,
      orderCode,
      gateway: 'visa',
      status: 'PENDING_3DS',
      cardBrand: brand,
      cardLast4,
      demoOtpHint: otpCode,
      message: 'Vui lòng nhập mã xác thực 3D-Secure (OTP) để hoàn tất thanh toán thẻ.',
    });
  });

  router.post('/payments/visa/verify-3ds', (req: Request, res: Response) => {
    const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId.trim() : '';
    const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
    const session = sessions.get(sessionId);

    if (!session || session.gateway !== 'visa') {
      res.status(404).json({ error: 'Không tìm thấy phiên xác thực thẻ 3D-Secure.' });
      return;
    }
    if (Date.now() > session.expiresAt) {
      session.status = 'EXPIRED';
      res.status(410).json({ error: 'Phiên xác thực OTP đã hết hạn.' });
      return;
    }
    if ((session.otpAttempts || 0) >= 3) {
      session.status = 'FAILED';
      res.status(429).json({ error: 'Bạn đã nhập sai OTP quá 3 lần. Vui lòng thử lại.' });
      return;
    }
    if (otp !== session.otpCode) {
      session.otpAttempts = (session.otpAttempts || 0) + 1;
      res.status(400).json({
        error: `Mã OTP không chính xác (còn ${3 - session.otpAttempts} lần thử).`,
      });
      return;
    }

    const paidAt = new Date().toISOString();
    const transactionId = `CARD-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
    const signature = signReceipt({
      sessionId: session.sessionId,
      orderCode: session.orderCode,
      gateway: 'visa',
      amountVnd: session.amountVnd,
      transactionId,
      paidAt,
    });

    session.status = 'PAID';
    session.paidAt = paidAt;
    session.transactionId = transactionId;
    session.signature = signature;
    session.otpCode = undefined;

    res.json({
      sessionId: session.sessionId,
      orderCode: session.orderCode,
      gateway: 'visa',
      status: 'PAID',
      amountVnd: session.amountVnd,
      transactionId,
      paidAt,
      signature,
      paymentSummary: `${session.details.cardBrand} **** ${session.details.cardLast4} (3D-Secure)`,
    });
  });

  // 4. PayPal Checkout Session & Capture (Transparent VND -> USD)
  router.post('/payments/paypal/create', (req: Request, res: Response) => {
    cleanupExpiredSessions();
    const orderCode = parseOrderCode(req.body?.orderCode);
    const amountVnd = parseAmountVnd(req.body?.amountVnd);

    if (!orderCode || !amountVnd) {
      res.status(400).json({ error: 'Thông tin đơn hàng PayPal không hợp lệ.' });
      return;
    }

    const amountUsd = Number((amountVnd / USD_VND_EXCHANGE_RATE).toFixed(2));
    const sessionId = `pp_${crypto.randomBytes(8).toString('hex')}`;
    const paypalOrderId = `PP-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;

    const session: PaymentSession = {
      sessionId,
      orderCode,
      gateway: 'paypal',
      amountVnd,
      amountUsd,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      expiresAt: Date.now() + 15 * 60 * 1000,
      details: {
        paypalOrderId,
        exchangeRate: USD_VND_EXCHANGE_RATE,
        amountUsd,
      },
    };
    sessions.set(sessionId, session);

    res.json({
      sessionId,
      paypalOrderId,
      orderCode,
      gateway: 'paypal',
      status: 'PENDING',
      amountVnd,
      amountUsd,
      exchangeRate: USD_VND_EXCHANGE_RATE,
      expiresAt: session.expiresAt,
    });
  });

  router.post('/payments/paypal/capture', (req: Request, res: Response) => {
    const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId.trim() : '';
    const payerEmail =
      typeof req.body?.payerEmail === 'string' ? req.body.payerEmail.trim().toLowerCase() : '';
    const session = sessions.get(sessionId);

    if (!session || session.gateway !== 'paypal') {
      res.status(404).json({ error: 'Không tìm thấy phiên thanh toán PayPal.' });
      return;
    }
    if (Date.now() > session.expiresAt) {
      session.status = 'EXPIRED';
      res.status(410).json({ error: 'Phiên PayPal đã hết hạn.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payerEmail) || payerEmail.length > 100) {
      res.status(400).json({ error: 'Vui lòng nhập email tài khoản PayPal hợp lệ.' });
      return;
    }

    const paidAt = new Date().toISOString();
    const transactionId = `PAYPAL-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
    const signature = signReceipt({
      sessionId: session.sessionId,
      orderCode: session.orderCode,
      gateway: 'paypal',
      amountVnd: session.amountVnd,
      transactionId,
      paidAt,
    });

    session.status = 'PAID';
    session.paidAt = paidAt;
    session.transactionId = transactionId;
    session.signature = signature;
    session.details.payerEmail = payerEmail;

    res.json({
      sessionId: session.sessionId,
      orderCode: session.orderCode,
      gateway: 'paypal',
      status: 'PAID',
      amountVnd: session.amountVnd,
      amountUsd: session.amountUsd,
      transactionId,
      paidAt,
      signature,
      paymentSummary: `PayPal (${payerEmail}) · $${session.amountUsd?.toFixed(2)} USD`,
    });
  });

  // 5. MoMo E-Wallet Session & Webhook Confirmation Simulation
  router.post('/payments/momo/create', (req: Request, res: Response) => {
    cleanupExpiredSessions();
    const orderCode = parseOrderCode(req.body?.orderCode);
    const amountVnd = parseAmountVnd(req.body?.amountVnd);

    if (!orderCode || !amountVnd) {
      res.status(400).json({ error: 'Thông tin thanh toán MoMo không hợp lệ.' });
      return;
    }

    const sessionId = `momo_${crypto.randomBytes(8).toString('hex')}`;
    const momoRequestId = `MOMO-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
    const qrPayload = `2|99|0908001234|SOI ATELIER|hotro@soiatelier.vn|0|0|${amountVnd}|Thanh toan ${orderCode}|transfer_myqr`;
    const qrMatrix = generateQRMatrix(qrPayload);

    const session: PaymentSession = {
      sessionId,
      orderCode,
      gateway: 'momo',
      amountVnd,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      expiresAt: Date.now() + 10 * 60 * 1000,
      details: {
        momoRequestId,
        merchantName: 'SỢI ATELIER',
        walletAccount: '0908 001 234',
      },
    };
    sessions.set(sessionId, session);

    res.json({
      sessionId,
      momoRequestId,
      orderCode,
      gateway: 'momo',
      status: 'PENDING',
      amountVnd,
      expiresAt: session.expiresAt,
      merchantName: 'SỢI ATELIER',
      qrMatrix,
    });
  });

  router.post('/payments/momo/confirm', (req: Request, res: Response) => {
    const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId.trim() : '';
    const phoneRaw = typeof req.body?.phone === 'string' ? req.body.phone.replace(/\D/g, '') : '';
    const session = sessions.get(sessionId);

    if (!session || session.gateway !== 'momo') {
      res.status(404).json({ error: 'Không tìm thấy phiên thanh toán ví MoMo.' });
      return;
    }
    if (Date.now() > session.expiresAt) {
      session.status = 'EXPIRED';
      res.status(410).json({ error: 'Mã QR MoMo đã hết hạn.' });
      return;
    }

    const maskedPhone =
      phoneRaw.length >= 9 ? `${phoneRaw.slice(0, 3)}****${phoneRaw.slice(-3)}` : '090****234';
    const paidAt = new Date().toISOString();
    const transactionId = `MM-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
    const signature = signReceipt({
      sessionId: session.sessionId,
      orderCode: session.orderCode,
      gateway: 'momo',
      amountVnd: session.amountVnd,
      transactionId,
      paidAt,
    });

    session.status = 'PAID';
    session.paidAt = paidAt;
    session.transactionId = transactionId;
    session.signature = signature;

    res.json({
      sessionId: session.sessionId,
      orderCode: session.orderCode,
      gateway: 'momo',
      status: 'PAID',
      amountVnd: session.amountVnd,
      transactionId,
      paidAt,
      signature,
      paymentSummary: `Ví MoMo (${maskedPhone}) · Mã GD ${transactionId}`,
    });
  });

  // 6. Bank Directory & Session Status Check
  router.get('/payments/banks', (_req: Request, res: Response) => {
    res.json({
      banks: Object.entries(SUPPORTED_VN_BANKS).map(([bin, info]) => ({
        bin,
        shortName: info.shortName,
        name: info.name,
      })),
    });
  });

  router.get('/payments/session/:sessionId', (req: Request, res: Response) => {
    const session = sessions.get(req.params.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Không tìm thấy phiên thanh toán.' });
      return;
    }
    res.json({
      sessionId: session.sessionId,
      orderCode: session.orderCode,
      gateway: session.gateway,
      status: session.status,
      amountVnd: session.amountVnd,
      transactionId: session.transactionId,
      paidAt: session.paidAt,
    });
  });

  return router;
}
