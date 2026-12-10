import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { DEFAULT_LEGAL_CONFIG, POLICY_VERSION, SEED_PRODUCTS } from '../data/seedData';
import type {
  ConsentLogRecord,
  OrderRecord,
  OrderStatus,
  PaymentStatus,
  Product,
  StoreLegalConfig,
  SupportTicketRecord,
} from '../types/store';

function toMs(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === 'number') return ts;
  return Date.now();
}

export async function fetchCatalogProducts(): Promise<{ products: Product[]; fromCloud: boolean }> {
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      return { products: SEED_PRODUCTS, fromCloud: false };
    }
    const list: Product[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        sku: String(data.sku || ''),
        name: String(data.name || ''),
        category: data.category || 'ao-khoac',
        categoryLabel: String(data.categoryLabel || ''),
        shortDescription: String(data.shortDescription || ''),
        material: String(data.material || ''),
        careInstructions: String(data.careInstructions || ''),
        priceVnd: Number(data.priceVnd || 0),
        originalPriceVnd: Number(data.originalPriceVnd || 0),
        vatIncluded: Boolean(data.vatIncluded ?? true),
        vatRate: Number(data.vatRate ?? 0.08),
        promoStartDate: String(data.promoStartDate || ''),
        promoEndDate: String(data.promoEndDate || ''),
        promoTerms: String(data.promoTerms || ''),
        sizes: Array.isArray(data.sizes) ? data.sizes.map(String) : ['S', 'M', 'L'],
        colors: Array.isArray(data.colors) ? data.colors.map(String) : ['Đen'],
        stock: Number(data.stock || 0),
        imageUrl: String(data.imageUrl || ''),
        featured: Boolean(data.featured),
        active: Boolean(data.active ?? true),
      };
    });
    return { products: list, fromCloud: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchStoreLegalConfig(): Promise<StoreLegalConfig> {
  const path = 'store_config/legal';
  try {
    const snap = await getDoc(doc(db, 'store_config', 'legal'));
    if (!snap.exists()) {
      return DEFAULT_LEGAL_CONFIG;
    }
    const d = snap.data();
    return {
      brandName: String(d.brandName || DEFAULT_LEGAL_CONFIG.brandName),
      legalEntityName: String(d.legalEntityName || DEFAULT_LEGAL_CONFIG.legalEntityName),
      taxCode: String(d.taxCode || DEFAULT_LEGAL_CONFIG.taxCode),
      businessLicenseNumber: String(d.businessLicenseNumber || DEFAULT_LEGAL_CONFIG.businessLicenseNumber),
      licenseIssuedDate: String(d.licenseIssuedDate || DEFAULT_LEGAL_CONFIG.licenseIssuedDate),
      licenseIssuedBy: String(d.licenseIssuedBy || DEFAULT_LEGAL_CONFIG.licenseIssuedBy),
      address: String(d.address || DEFAULT_LEGAL_CONFIG.address),
      hotline: String(d.hotline || DEFAULT_LEGAL_CONFIG.hotline),
      supportEmail: String(d.supportEmail || DEFAULT_LEGAL_CONFIG.supportEmail),
      moitStatus: d.moitStatus === 'notified' ? 'notified' : 'pending_verification',
      moitRegistrationCode: String(d.moitRegistrationCode || ''),
      moitVerificationUrl: String(d.moitVerificationUrl || 'http://online.gov.vn'),
      bankBin: String(d.bankBin || DEFAULT_LEGAL_CONFIG.bankBin),
      bankShortName: String(d.bankShortName || DEFAULT_LEGAL_CONFIG.bankShortName),
      bankAccountNumber: String(d.bankAccountNumber || DEFAULT_LEGAL_CONFIG.bankAccountNumber),
      bankAccountName: String(d.bankAccountName || DEFAULT_LEGAL_CONFIG.bankAccountName),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveStoreLegalConfig(config: StoreLegalConfig): Promise<void> {
  const path = 'store_config/legal';
  try {
    const payload = {
      brandName: config.brandName.trim().slice(0, 80),
      legalEntityName: config.legalEntityName.trim().slice(0, 160),
      taxCode: config.taxCode.trim().slice(0, 32),
      businessLicenseNumber: config.businessLicenseNumber.trim().slice(0, 64),
      licenseIssuedDate: config.licenseIssuedDate.trim().slice(0, 40),
      licenseIssuedBy: config.licenseIssuedBy.trim().slice(0, 160),
      address: config.address.trim().slice(0, 240),
      hotline: config.hotline.trim().slice(0, 32),
      supportEmail: config.supportEmail.trim().slice(0, 100),
      moitStatus: config.moitStatus,
      moitRegistrationCode: config.moitRegistrationCode.trim().slice(0, 64),
      moitVerificationUrl: config.moitVerificationUrl.trim().slice(0, 200),
      bankBin: config.bankBin.trim().slice(0, 8),
      bankShortName: config.bankShortName.trim().slice(0, 40),
      bankAccountNumber: config.bankAccountNumber.trim().slice(0, 30),
      bankAccountName: config.bankAccountName.trim().slice(0, 100),
      updatedAt: serverTimestamp(),
    };
    const ref = doc(db, 'store_config', 'legal');
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedCloudCatalogAndConfig(): Promise<void> {
  const path = 'products';
  try {
    const batch = writeBatch(db);
    for (const p of SEED_PRODUCTS) {
      const ref = doc(db, 'products', p.id);
      batch.set(ref, {
        sku: p.sku,
        name: p.name,
        category: p.category,
        categoryLabel: p.categoryLabel,
        shortDescription: p.shortDescription,
        material: p.material,
        careInstructions: p.careInstructions,
        priceVnd: p.priceVnd,
        originalPriceVnd: p.originalPriceVnd,
        vatIncluded: true,
        vatRate: 0.08,
        promoStartDate: p.promoStartDate,
        promoEndDate: p.promoEndDate,
        promoTerms: p.promoTerms,
        sizes: p.sizes,
        colors: p.colors,
        stock: p.stock,
        imageUrl: p.imageUrl,
        featured: p.featured,
        active: p.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    batch.set(doc(db, 'store_config', 'legal'), {
      ...DEFAULT_LEGAL_CONFIG,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveProductToCloud(product: Product, isNew: boolean): Promise<void> {
  const cleanId = product.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `soi-${Date.now()}`;
  const path = `products/${cleanId}`;
  try {
    const ref = doc(db, 'products', cleanId);
    const baseData = {
      sku: product.sku.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 32),
      name: product.name.trim().slice(0, 140),
      category: product.category,
      categoryLabel: product.categoryLabel.trim().slice(0, 60),
      shortDescription: product.shortDescription.trim().slice(0, 300),
      material: product.material.trim().slice(0, 200),
      careInstructions: product.careInstructions.trim().slice(0, 300),
      priceVnd: Math.max(10000, Math.round(product.priceVnd)),
      originalPriceVnd: Math.max(0, Math.round(product.originalPriceVnd)),
      promoStartDate: product.promoStartDate.trim().slice(0, 30),
      promoEndDate: product.promoEndDate.trim().slice(0, 30),
      promoTerms: product.promoTerms.trim().slice(0, 500),
      sizes: product.sizes.slice(0, 8),
      colors: product.colors.slice(0, 6),
      stock: Math.max(0, Math.min(10000, Math.round(product.stock))),
      imageUrl: product.imageUrl.trim().slice(0, 300),
      featured: Boolean(product.featured),
      active: Boolean(product.active),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(ref, {
        ...baseData,
        vatIncluded: true,
        vatRate: 0.08,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, baseData);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteProductFromCloud(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createOrderWithConsent(params: {
  orderId: string;
  orderCode: string;
  customerUid: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  note: string;
  items: OrderRecord['items'];
  subtotalBeforeVatVnd: number;
  vatAmountVnd: number;
  shippingFeeVnd: number;
  grandTotalVnd: number;
  paymentMethod: OrderRecord['paymentMethod'];
  paymentStatus: PaymentStatus;
  paymentTransactionId: string;
  paymentSignature: string;
  paymentSummary: string;
  personalDataConsent: boolean;
  crossBorderConsent: boolean;
  termsAccepted: boolean;
}): Promise<string> {
  const orderPath = `orders/${params.orderId}`;
  const consentLogId = `consent_${params.orderCode.replace(/[^A-Z0-9]/g, '')}_${Date.now()}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', params.orderId), {
      orderCode: params.orderCode,
      customerUid: params.customerUid,
      customerName: params.customerName.trim().slice(0, 100),
      customerPhone: params.customerPhone.trim().slice(0, 20),
      customerEmail: params.customerEmail.trim().slice(0, 120),
      shippingAddress: params.shippingAddress.trim().slice(0, 260),
      note: params.note.trim().slice(0, 300),
      items: params.items.slice(0, 20),
      subtotalBeforeVatVnd: Math.round(params.subtotalBeforeVatVnd),
      vatAmountVnd: Math.round(params.vatAmountVnd),
      shippingFeeVnd: Math.round(params.shippingFeeVnd),
      grandTotalVnd: Math.round(params.grandTotalVnd),
      paymentMethod: params.paymentMethod,
      paymentStatus: params.paymentStatus,
      paymentTransactionId: params.paymentTransactionId.slice(0, 64),
      paymentSignature: params.paymentSignature.slice(0, 80),
      paymentSummary: params.paymentSummary.slice(0, 180),
      orderStatus: params.paymentStatus === 'paid' ? 'preparing' : 'pending_confirmation',
      personalDataConsent: params.personalDataConsent,
      crossBorderConsent: params.crossBorderConsent,
      termsAccepted: params.termsAccepted,
      policyVersion: POLICY_VERSION,
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const isCrossBorder = params.paymentMethod === 'visa' || params.paymentMethod === 'paypal';
    batch.set(doc(db, 'consent_logs', consentLogId), {
      userUid: params.customerUid,
      userEmail: params.customerEmail.trim().slice(0, 120),
      actionType: 'order_consent',
      scope: isCrossBorder
        ? 'Xử lý dữ liệu đặt hàng, giao nhận & chuyển dữ liệu giao dịch thanh toán quốc tế'
        : 'Xử lý dữ liệu đặt hàng, xuất biên nhận VAT & giao nhận nội địa',
      crossBorderDisclosed: isCrossBorder && params.crossBorderConsent,
      policyVersion: POLICY_VERSION,
      orderCode: params.orderCode,
      note: `Xác nhận qua bước đặt hàng ${params.paymentMethod.toUpperCase()}`,
      status: 'recorded',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return consentLogId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, orderPath);
  }
}

function mapOrderDoc(id: string, d: Record<string, unknown>): OrderRecord {
  return {
    id,
    orderCode: String(d.orderCode || id),
    customerUid: String(d.customerUid || ''),
    customerName: String(d.customerName || ''),
    customerPhone: String(d.customerPhone || ''),
    customerEmail: String(d.customerEmail || ''),
    shippingAddress: String(d.shippingAddress || ''),
    note: String(d.note || ''),
    items: Array.isArray(d.items) ? (d.items as OrderRecord['items']) : [],
    subtotalBeforeVatVnd: Number(d.subtotalBeforeVatVnd || 0),
    vatAmountVnd: Number(d.vatAmountVnd || 0),
    shippingFeeVnd: Number(d.shippingFeeVnd || 0),
    grandTotalVnd: Number(d.grandTotalVnd || 0),
    paymentMethod: (d.paymentMethod as OrderRecord['paymentMethod']) || 'vietqr',
    paymentStatus: (d.paymentStatus as PaymentStatus) || 'pending',
    paymentTransactionId: String(d.paymentTransactionId || ''),
    paymentSignature: String(d.paymentSignature || ''),
    paymentSummary: String(d.paymentSummary || ''),
    orderStatus: (d.orderStatus as OrderStatus) || 'pending_confirmation',
    personalDataConsent: Boolean(d.personalDataConsent),
    crossBorderConsent: Boolean(d.crossBorderConsent),
    termsAccepted: Boolean(d.termsAccepted),
    policyVersion: String(d.policyVersion || POLICY_VERSION),
    adminNote: String(d.adminNote || ''),
    createdAtMs: toMs(d.createdAt),
    updatedAtMs: toMs(d.updatedAt),
  };
}

export async function fetchUserOrders(uid: string): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      where('customerUid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapOrderDoc(d.id, d.data()));
  } catch (error) {
    // Fallback without composite index if index is still building
    try {
      const qFallback = query(collection(db, path), where('customerUid', '==', uid), limit(40));
      const snap = await getDocs(qFallback);
      return snap.docs
        .map((d) => mapOrderDoc(d.id, d.data()))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
    } catch (innerErr) {
      handleFirestoreError(innerErr, OperationType.LIST, path);
    }
  }
}

export async function fetchAllOrdersAdmin(): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(80));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapOrderDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderStatusAdmin(params: {
  orderId: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  adminNote: string;
}): Promise<void> {
  const path = `orders/${params.orderId}`;
  try {
    await updateDoc(doc(db, 'orders', params.orderId), {
      orderStatus: params.orderStatus,
      paymentStatus: params.paymentStatus,
      adminNote: params.adminNote.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelOwnOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      orderStatus: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitPrivacyRequest(params: {
  userUid: string;
  userEmail: string;
  actionType: 'withdraw_consent' | 'delete_data_request';
  note: string;
}): Promise<void> {
  const logId = `priv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `consent_logs/${logId}`;
  try {
    await setDoc(doc(db, 'consent_logs', logId), {
      userUid: params.userUid,
      userEmail: params.userEmail.trim().slice(0, 120),
      actionType: params.actionType,
      scope:
        params.actionType === 'delete_data_request'
          ? 'Yêu cầu xóa dữ liệu cá nhân theo Luật 91/2025/QH15'
          : 'Yêu cầu rút lại sự đồng ý xử lý dữ liệu cá nhân',
      crossBorderDisclosed: false,
      policyVersion: POLICY_VERSION,
      orderCode: '',
      note: params.note.trim().slice(0, 300) || 'Yêu cầu từ trang Quản lý dữ liệu cá nhân',
      status: 'pending_review',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchConsentLogs(isAdminUser: boolean, uid: string): Promise<ConsentLogRecord[]> {
  const path = 'consent_logs';
  try {
    const q = isAdminUser
      ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(80))
      : query(collection(db, path), where('userUid', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userUid: String(data.userUid || ''),
          userEmail: String(data.userEmail || ''),
          actionType: data.actionType || 'order_consent',
          scope: String(data.scope || ''),
          crossBorderDisclosed: Boolean(data.crossBorderDisclosed),
          policyVersion: String(data.policyVersion || POLICY_VERSION),
          orderCode: String(data.orderCode || ''),
          note: String(data.note || ''),
          status: data.status || 'recorded',
          createdAtMs: toMs(data.createdAt),
        } as ConsentLogRecord;
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateConsentLogStatusAdmin(
  logId: string,
  status: 'recorded' | 'pending_review' | 'processed',
  note: string
): Promise<void> {
  const path = `consent_logs/${logId}`;
  try {
    await updateDoc(doc(db, 'consent_logs', logId), {
      status,
      note: note.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitSupportTicket(params: {
  orderId: string;
  orderCode: string;
  customerUid: string;
  customerEmail: string;
  ticketType: SupportTicketRecord['ticketType'];
  reason: string;
  orderStatus: OrderStatus;
}): Promise<void> {
  const ticketId = `tkt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `support_tickets/${ticketId}`;
  try {
    await setDoc(doc(db, 'support_tickets', ticketId), {
      orderId: params.orderId,
      orderCode: params.orderCode,
      customerUid: params.customerUid,
      customerEmail: params.customerEmail.trim().slice(0, 120),
      ticketType: params.ticketType,
      reason: params.reason.trim().slice(0, 500),
      status: 'open',
      adminResponse: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    // Also flag non-terminal order as refund_requested if refund ticket
    if (
      (params.ticketType === 'defect_refund' || params.ticketType === 'non_delivery_refund') &&
      !['completed', 'refunded', 'cancelled'].includes(params.orderStatus)
    ) {
      await updateDoc(doc(db, 'orders', params.orderId), {
        orderStatus: 'refund_requested',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchSupportTickets(
  isAdminUser: boolean,
  uid: string
): Promise<SupportTicketRecord[]> {
  const path = 'support_tickets';
  try {
    const q = isAdminUser
      ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(60))
      : query(collection(db, path), where('customerUid', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          orderId: String(data.orderId || ''),
          orderCode: String(data.orderCode || ''),
          customerUid: String(data.customerUid || ''),
          customerEmail: String(data.customerEmail || ''),
          ticketType: data.ticketType || 'complaint',
          reason: String(data.reason || ''),
          status: data.status || 'open',
          adminResponse: String(data.adminResponse || ''),
          createdAtMs: toMs(data.createdAt),
        } as SupportTicketRecord;
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateSupportTicketAdmin(params: {
  ticketId: string;
  status: SupportTicketRecord['status'];
  adminResponse: string;
}): Promise<void> {
  const path = `support_tickets/${params.ticketId}`;
  try {
    await updateDoc(doc(db, 'support_tickets', params.ticketId), {
      status: params.status,
      adminResponse: params.adminResponse.trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function checkIsAdminUser(uid: string, email: string | null): Promise<boolean> {
  if (email && email.toLowerCase() === 'chibaliskt23001@gmail.com') {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}
