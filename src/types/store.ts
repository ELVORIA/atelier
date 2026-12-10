export type ProductCategory = 'ao-khoac' | 'so-mi-len' | 'quan-au' | 'dam-vay';

export type PaymentMethod = 'vietqr' | 'visa' | 'paypal' | 'momo';

export type PaymentStatus = 'pending' | 'paid' | 'refunded' | 'failed';

export type OrderStatus =
  | 'pending_confirmation'
  | 'preparing'
  | 'shipping'
  | 'completed'
  | 'refund_requested'
  | 'refunded'
  | 'cancelled';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  categoryLabel: string;
  shortDescription: string;
  material: string;
  careInstructions: string;
  priceVnd: number;
  originalPriceVnd: number;
  vatIncluded: boolean;
  vatRate: number;
  promoStartDate: string;
  promoEndDate: string;
  promoTerms: string;
  sizes: string[];
  colors: string[];
  stock: number;
  imageUrl: string;
  featured: boolean;
  active: boolean;
}

export interface CartItem {
  productId: string;
  sku: string;
  name: string;
  imageUrl: string;
  size: string;
  color: string;
  unitPriceVnd: number;
  quantity: number;
}

export interface StoreLegalConfig {
  brandName: string;
  legalEntityName: string;
  taxCode: string;
  businessLicenseNumber: string;
  licenseIssuedDate: string;
  licenseIssuedBy: string;
  address: string;
  hotline: string;
  supportEmail: string;
  moitStatus: 'notified' | 'pending_verification';
  moitRegistrationCode: string;
  moitVerificationUrl: string;
  bankBin: string;
  bankShortName: string;
  bankAccountNumber: string;
  bankAccountName: string;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  customerUid: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  note: string;
  items: {
    productId: string;
    sku: string;
    name: string;
    size: string;
    color: string;
    unitPriceVnd: number;
    quantity: number;
  }[];
  subtotalBeforeVatVnd: number;
  vatAmountVnd: number;
  shippingFeeVnd: number;
  grandTotalVnd: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentTransactionId: string;
  paymentSignature: string;
  paymentSummary: string;
  orderStatus: OrderStatus;
  personalDataConsent: boolean;
  crossBorderConsent: boolean;
  termsAccepted: boolean;
  policyVersion: string;
  adminNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ConsentLogRecord {
  id: string;
  userUid: string;
  userEmail: string;
  actionType: 'order_consent' | 'withdraw_consent' | 'delete_data_request';
  scope: string;
  crossBorderDisclosed: boolean;
  policyVersion: string;
  orderCode: string;
  note: string;
  status: 'recorded' | 'pending_review' | 'processed';
  createdAtMs: number;
}

export interface SupportTicketRecord {
  id: string;
  orderId: string;
  orderCode: string;
  customerUid: string;
  customerEmail: string;
  ticketType: 'defect_refund' | 'non_delivery_refund' | 'size_exchange' | 'complaint';
  reason: string;
  status: 'open' | 'in_review' | 'resolved' | 'refunded';
  adminResponse: string;
  createdAtMs: number;
}

export interface CheckoutQuote {
  totalQuantity: number;
  itemsTotalInclVatVnd: number;
  subtotalBeforeVatVnd: number;
  vatRate: number;
  vatAmountVnd: number;
  shippingFeeVnd: number;
  freeShippingThresholdVnd: number;
  grandTotalVnd: number;
  grandTotalUsd: number;
  usdExchangeRate: number;
}

export interface QRMatrixData {
  payload: string;
  size: number;
  modules: number[];
}

export type PolicyKey =
  | 'privacy'
  | 'terms'
  | 'payment_shipping'
  | 'return_refund'
  | 'complaints'
  | 'promotions';
