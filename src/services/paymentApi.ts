import type { CheckoutQuote, QRMatrixData } from '../types/store';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Yêu cầu thất bại (HTTP ${res.status}).`);
  }
  return data;
}

export interface PaymentConfirmationResult {
  sessionId: string;
  orderCode: string;
  gateway: 'vietqr' | 'visa' | 'paypal' | 'momo';
  status: 'PAID';
  amountVnd: number;
  amountUsd?: number;
  transactionId: string;
  paidAt: string;
  signature: string;
  paymentSummary: string;
}

export interface VietQRSessionResponse {
  sessionId: string;
  orderCode: string;
  gateway: 'vietqr';
  status: string;
  amountVnd: number;
  expiresAt: number;
  bankInfo: {
    bankBin: string;
    bankShortName: string;
    bankFullName: string;
    accountNumber: string;
    accountName: string;
    transferContent: string;
  };
  qrMatrix: QRMatrixData;
}

export interface VisaProcessResponse {
  sessionId: string;
  orderCode: string;
  gateway: 'visa';
  status: 'PENDING_3DS';
  cardBrand: 'Visa' | 'Mastercard';
  cardLast4: string;
  demoOtpHint: string;
  message: string;
}

export interface PayPalCreateResponse {
  sessionId: string;
  paypalOrderId: string;
  orderCode: string;
  gateway: 'paypal';
  status: string;
  amountVnd: number;
  amountUsd: number;
  exchangeRate: number;
  expiresAt: number;
}

export interface MoMoCreateResponse {
  sessionId: string;
  momoRequestId: string;
  orderCode: string;
  gateway: 'momo';
  status: string;
  amountVnd: number;
  expiresAt: number;
  merchantName: string;
  qrMatrix: QRMatrixData;
}

export const paymentApi = {
  getQuote(items: { unitPriceVnd: number; quantity: number }[]): Promise<CheckoutQuote> {
    return postJson<CheckoutQuote>('/api/checkout/quote', { items });
  },

  createVietQR(params: {
    orderCode: string;
    amountVnd: number;
    bankBin: string;
    accountNumber: string;
    accountName: string;
  }): Promise<VietQRSessionResponse> {
    return postJson<VietQRSessionResponse>('/api/payments/vietqr', params);
  },

  confirmVietQR(sessionId: string): Promise<PaymentConfirmationResult> {
    return postJson<PaymentConfirmationResult>('/api/payments/vietqr/confirm', { sessionId });
  },

  processVisa(params: {
    orderCode: string;
    amountVnd: number;
    holderName: string;
    cardNumber: string;
    expiry: string;
    cvv: string;
  }): Promise<VisaProcessResponse> {
    return postJson<VisaProcessResponse>('/api/payments/visa/process', params);
  },

  verifyVisa3DS(sessionId: string, otp: string): Promise<PaymentConfirmationResult> {
    return postJson<PaymentConfirmationResult>('/api/payments/visa/verify-3ds', {
      sessionId,
      otp,
    });
  },

  createPayPal(params: { orderCode: string; amountVnd: number }): Promise<PayPalCreateResponse> {
    return postJson<PayPalCreateResponse>('/api/payments/paypal/create', params);
  },

  capturePayPal(sessionId: string, payerEmail: string): Promise<PaymentConfirmationResult> {
    return postJson<PaymentConfirmationResult>('/api/payments/paypal/capture', {
      sessionId,
      payerEmail,
    });
  },

  createMoMo(params: { orderCode: string; amountVnd: number }): Promise<MoMoCreateResponse> {
    return postJson<MoMoCreateResponse>('/api/payments/momo/create', params);
  },

  confirmMoMo(sessionId: string, phone: string): Promise<PaymentConfirmationResult> {
    return postJson<PaymentConfirmationResult>('/api/payments/momo/confirm', {
      sessionId,
      phone,
    });
  },
};
