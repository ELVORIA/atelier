import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Database, Plus, RefreshCw, Save, Trash2 } from 'lucide-react';
import {
  deleteProductFromCloud,
  fetchAllOrdersAdmin,
  fetchConsentLogs,
  fetchSupportTickets,
  saveProductToCloud,
  saveStoreLegalConfig,
  seedCloudCatalogAndConfig,
  updateConsentLogStatusAdmin,
  updateOrderStatusAdmin,
  updateSupportTicketAdmin,
} from '../services/firestoreService';
import type {
  ConsentLogRecord,
  OrderRecord,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductCategory,
  StoreLegalConfig,
  SupportTicketRecord,
} from '../types/store';
import {
  formatDateTime,
  formatVnd,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
  TICKET_TYPE_LABELS,
} from '../utils/format';
import { buildHash, type AdminTab } from '../utils/router';

interface AdminDashboardProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  products: Product[];
  catalogFromCloud: boolean;
  legalConfig: StoreLegalConfig;
  initialTab?: AdminTab;
  onTabChange?: (tab: AdminTab) => void;
  onSignIn: () => Promise<void>;
  onRefreshStoreData: () => Promise<void>;
  onNotify: (msg: string) => void;
}

const PROHIBITED_AD_WORDS = ['hàng đầu', 'số 1', 'số một', 'tốt nhất', 'duy nhất'];

const BANK_OPTIONS = [
  { bin: '970436', shortName: 'Vietcombank' },
  { bin: '970407', shortName: 'Techcombank' },
  { bin: '970422', shortName: 'MB Bank' },
  { bin: '970415', shortName: 'VietinBank' },
  { bin: '970418', shortName: 'BIDV' },
  { bin: '970416', shortName: 'ACB' },
  { bin: '970432', shortName: 'VPBank' },
  { bin: '970423', shortName: 'TPBank' },
];

const CATEGORY_LABELS: Record<ProductCategory, string> = {
  'ao-khoac': 'Áo khoác',
  'so-mi-len': 'Sơ mi & Len',
  'quan-au': 'Quần âu',
  'dam-vay': 'Đầm & Váy',
};

export function AdminDashboard({
  user,
  authReady,
  isAdmin,
  products,
  catalogFromCloud,
  legalConfig,
  initialTab = 'orders',
  onTabChange,
  onSignIn,
  onRefreshStoreData,
  onNotify,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [consentLogs, setConsentLogs] = useState<ConsentLogRecord[]>([]);
  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);
  const [loading, setLoading] = useState(false);

  // Order inline edits
  const [orderDrafts, setOrderDrafts] = useState<
    Record<string, { orderStatus: OrderStatus; paymentStatus: PaymentStatus; adminNote: string }>
  >({});

  // Product editor state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [productFormError, setProductFormError] = useState('');

  // Legal config form state
  const [legalDraft, setLegalDraft] = useState<StoreLegalConfig>(legalConfig);
  const [savingLegal, setSavingLegal] = useState(false);

  // Ticket response draft
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});

  useEffect(() => {
    setLegalDraft(legalConfig);
  }, [legalConfig]);

  const loadAdminRecords = useCallback(async () => {
    if (!user || !isAdmin) return;
    setLoading(true);
    try {
      const [allOrders, allConsents, allTickets] = await Promise.all([
        fetchAllOrdersAdmin(),
        fetchConsentLogs(true, user.uid),
        fetchSupportTickets(true, user.uid),
      ]);
      setOrders(allOrders);
      setConsentLogs(allConsents);
      setTickets(allTickets);
      const drafts: typeof orderDrafts = {};
      for (const o of allOrders) {
        drafts[o.id] = {
          orderStatus: o.orderStatus,
          paymentStatus: o.paymentStatus,
          adminNote: o.adminNote,
        };
      }
      setOrderDrafts(drafts);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể tải dữ liệu quản trị.');
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin, onNotify]);

  useEffect(() => {
    if (authReady && user && isAdmin) {
      void loadAdminRecords();
    }
  }, [authReady, user, isAdmin, loadAdminRecords]);

  if (!authReady) {
    return (
      <section className="max-w-5xl mx-auto px-4 py-20 text-center text-sm text-zinc-500">
        Đang xác thực quyền quản trị...
      </section>
    );
  }

  if (!user) {
    return (
      <section className="max-w-xl mx-auto px-4 py-20">
        <div className="border border-zinc-200 p-8 bg-white">
          <h1 className="font-serif text-3xl font-medium text-zinc-950 mb-3">
            Cổng Quản trị SỢI ATELIER
          </h1>
          <p className="text-sm text-zinc-600 mb-6 leading-relaxed">
            Vui lòng đăng nhập bằng tài khoản Google quản trị viên để quản lý đơn hàng, danh mục
            sản phẩm, cấu hình pháp lý & online.gov.vn và nhật ký bảo vệ dữ liệu.
          </p>
          <button
            type="button"
            onClick={() => void onSignIn()}
            className="px-6 py-3 bg-zinc-950 text-white text-sm font-medium hover:bg-zinc-800"
          >
            Đăng nhập tài khoản Quản trị
          </button>
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="max-w-xl mx-auto px-4 py-20">
        <div className="border border-zinc-200 p-8 bg-white">
          <h1 className="font-serif text-3xl font-medium text-zinc-950 mb-3">
            Tài khoản không có quyền Quản trị
          </h1>
          <p className="text-sm text-zinc-600 leading-relaxed">
            Tài khoản <span className="font-mono text-zinc-900">{user.email}</span> chỉ có quyền
            khách mua hàng. Quyền quản trị được bảo vệ trực tiếp trong luật bảo mật Firestore.
          </p>
        </div>
      </section>
    );
  }

  const paidRevenue = orders
    .filter((o) => o.paymentStatus === 'paid')
    .reduce((sum, o) => sum + o.grandTotalVnd, 0);
  const openTicketsCount = tickets.filter((t) => t.status === 'open' || t.status === 'in_review').length;

  const handleSeedCatalog = async () => {
    try {
      await seedCloudCatalogAndConfig();
      await onRefreshStoreData();
      onNotify('Đã đồng bộ toàn bộ 6 sản phẩm mẫu và cấu hình pháp lý lên Firestore.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Đồng bộ dữ liệu mẫu thất bại.');
    }
  };

  const handleSaveOrder = async (orderId: string) => {
    const draft = orderDrafts[orderId];
    if (!draft) return;
    try {
      await updateOrderStatusAdmin({
        orderId,
        orderStatus: draft.orderStatus,
        paymentStatus: draft.paymentStatus,
        adminNote: draft.adminNote,
      });
      onNotify('Đã cập nhật trạng thái đơn hàng.');
      await loadAdminRecords();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Cập nhật đơn hàng thất bại.');
    }
  };

  const startCreateProduct = () => {
    setProductFormError('');
    setIsNewProduct(true);
    setEditingProduct({
      id: `soi-item-${Date.now().toString().slice(-5)}`,
      sku: `SOI-AW26-${Math.floor(100 + Math.random() * 899)}`,
      name: '',
      category: 'ao-khoac',
      categoryLabel: 'Áo khoác',
      shortDescription: '',
      material: '',
      careInstructions: 'Giặt tay nước lạnh hoặc giặt khô.',
      priceVnd: 1590000,
      originalPriceVnd: 0,
      vatIncluded: true,
      vatRate: 0.08,
      promoStartDate: '',
      promoEndDate: '',
      promoTerms: '',
      sizes: ['S', 'M', 'L'],
      colors: ['Đen Mực', 'Xám Đá'],
      stock: 15,
      imageUrl: './src/assets/images/product_structured_blazer_1796911233042.jpg',
      featured: true,
      active: true,
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setProductFormError('');

    // Compliance Check #8: Prohibited unsubstantiated superlatives
    const combinedText = `${editingProduct.name} ${editingProduct.shortDescription}`.toLowerCase();
    const foundBanned = PROHIBITED_AD_WORDS.find((w) => combinedText.includes(w));
    if (foundBanned) {
      setProductFormError(
        `Cảnh báo tuân thủ quảng cáo (NĐ 87/2026): Không sử dụng từ ngữ khẳng định tuyệt đối "${foundBanned}" khi chưa có tài liệu chứng minh.`
      );
      return;
    }

    // Compliance Check #7: Strikethrough discount requires explicit start/end dates & terms
    if (editingProduct.originalPriceVnd > editingProduct.priceVnd) {
      if (
        editingProduct.promoStartDate.trim().length < 8 ||
        editingProduct.promoEndDate.trim().length < 8 ||
        editingProduct.promoTerms.trim().length < 10
      ) {
        setProductFormError(
          'Tuân thủ Điều 33 NĐ 98/2020: Khi đặt giá gốc gạch ngang khuyến mại, bắt buộc nhập rõ ngày bắt đầu, ngày kết thúc và thể lệ khuyến mại.'
        );
        return;
      }
    }

    try {
      await saveProductToCloud(
        {
          ...editingProduct,
          categoryLabel: CATEGORY_LABELS[editingProduct.category],
        },
        isNewProduct
      );
      setEditingProduct(null);
      await onRefreshStoreData();
      onNotify(isNewProduct ? 'Đã thêm sản phẩm mới vào Firestore.' : 'Đã cập nhật sản phẩm.');
    } catch (err) {
      setProductFormError(err instanceof Error ? err.message : 'Lưu sản phẩm thất bại.');
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      await deleteProductFromCloud(productId);
      await onRefreshStoreData();
      onNotify('Đã xóa sản phẩm khỏi danh mục.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Xóa sản phẩm thất bại.');
    }
  };

  const handleSaveLegal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLegal(true);
    try {
      await saveStoreLegalConfig(legalDraft);
      await onRefreshStoreData();
      onNotify('Đã lưu cấu hình thông tin pháp lý, online.gov.vn & tài khoản VietQR.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lưu cấu hình pháp lý thất bại.');
    } finally {
      setSavingLegal(false);
    }
  };

  const handleUpdateTicket = async (
    ticketId: string,
    status: SupportTicketRecord['status'],
    response: string
  ) => {
    try {
      await updateSupportTicketAdmin({ ticketId, status, adminResponse: response });
      onNotify('Đã cập nhật phản hồi yêu cầu hỗ trợ.');
      await loadAdminRecords();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Cập nhật phiếu hỗ trợ thất bại.');
    }
  };

  const handleMarkConsentProcessed = async (log: ConsentLogRecord) => {
    try {
      await updateConsentLogStatusAdmin(
        log.id,
        'processed',
        `${log.note} · Đã hoàn tất xử lý yêu cầu quyền riêng tư`
      );
      onNotify('Đã đánh dấu xử lý yêu cầu dữ liệu cá nhân.');
      await loadAdminRecords();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Cập nhật nhật ký thất bại.');
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <p className="text-xs text-zinc-500 mb-1">
            Quản trị viên: <span className="font-mono text-zinc-900">{user.email}</span>
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-zinc-950">
            Bảng điều khiển Quản trị & Tuân thủ TMĐT
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {!catalogFromCloud && (
            <button
              type="button"
              onClick={() => void handleSeedCatalog()}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-zinc-950 text-white text-xs font-medium hover:bg-zinc-800"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Đồng bộ danh mục mẫu lên Cloud</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              void loadAdminRecords();
              void onRefreshStoreData();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-zinc-200 text-xs font-medium text-zinc-700 hover:border-zinc-950"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 my-8">
        <div className="border border-zinc-200 p-5 bg-white">
          <p className="text-xs text-zinc-500 mb-1">Tổng đơn hàng</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-zinc-950">
            {orders.length}
          </p>
        </div>
        <div className="border border-zinc-200 p-5 bg-white">
          <p className="text-xs text-zinc-500 mb-1">Doanh thu đã thanh toán (gồm VAT)</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-zinc-950">
            {formatVnd(paidRevenue)}
          </p>
        </div>
        <div className="border border-zinc-200 p-5 bg-white">
          <p className="text-xs text-zinc-500 mb-1">Yêu cầu hoàn tiền / Khiếu nại mở</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-zinc-950">
            {openTicketsCount}
          </p>
        </div>
        <div className="border border-zinc-200 p-5 bg-white">
          <p className="text-xs text-zinc-500 mb-1">Bản ghi đồng ý dữ liệu cá nhân</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-zinc-950">
            {consentLogs.length}
          </p>
        </div>
      </div>

      {/* Admin Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-200 pb-4 mb-8 overflow-x-auto">
        {(
          [
            { key: 'orders', label: `Đơn hàng (${orders.length})` },
            { key: 'products', label: `Sản phẩm & Khuyến mại (${products.length})` },
            { key: 'legal', label: 'Pháp lý, online.gov.vn & VietQR' },
            { key: 'compliance', label: `Nhật ký Đồng ý & Khiếu nại (${tickets.length})` },
          ] as { key: AdminTab; label: string }[]
        ).map((tab) => (
          <a
            key={tab.key}
            href={buildHash({ route: 'admin', adminTab: tab.key })}
            onClick={(e) => {
              e.preventDefault();
              setActiveTab(tab.key);
              onTabChange?.(tab.key);
            }}
            className={`px-4 py-2 text-xs sm:text-sm font-medium border whitespace-nowrap shrink-0 transition-colors ${
              activeTab === tab.key
                ? 'bg-zinc-950 text-white border-zinc-950'
                : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
            }`}
          >
            {tab.label}
          </a>
        ))}
      </div>

      {/* TAB 1: ORDERS MANAGEMENT */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="border border-zinc-200 bg-[#FAFAFA] p-12 text-center text-sm text-zinc-600">
              Chưa có đơn hàng nào trong hệ thống Firestore.
            </div>
          ) : (
            orders.map((order) => {
              const draft = orderDrafts[order.id] || {
                orderStatus: order.orderStatus,
                paymentStatus: order.paymentStatus,
                adminNote: order.adminNote,
              };
              return (
                <div key={order.id} className="border border-zinc-200 bg-white p-5 space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-zinc-100">
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap text-sm">
                        <span className="font-mono font-semibold text-zinc-950">
                          {order.orderCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-zinc-800">{order.customerName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-xs text-zinc-600">
                          {order.customerPhone}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 mt-1">
                        {formatDateTime(order.createdAtMs)} ·{' '}
                        {PAYMENT_METHOD_LABELS[order.paymentMethod]} · GD:{' '}
                        <span className="font-mono">{order.paymentTransactionId}</span>
                      </p>
                      <p className="text-xs text-zinc-600 mt-0.5">{order.shippingAddress}</p>
                    </div>
                    <div className="text-left lg:text-right">
                      <p className="font-mono tabular-nums text-base font-semibold text-zinc-950">
                        {formatVnd(order.grandTotalVnd)}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        Đồng ý dữ liệu: {order.personalDataConsent ? 'Có' : 'Không'} · Xuyên biên
                        giới: {order.crossBorderConsent ? 'Có' : 'Không áp dụng'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                    <div className="md:col-span-3">
                      <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                        Trạng thái đơn hàng
                      </label>
                      <select
                        value={draft.orderStatus}
                        onChange={(e) =>
                          setOrderDrafts((prev) => ({
                            ...prev,
                            [order.id]: {
                              ...draft,
                              orderStatus: e.target.value as OrderStatus,
                            },
                          }))
                        }
                        className="w-full px-3 py-2 text-xs border border-zinc-300 bg-white"
                      >
                        {Object.entries(ORDER_STATUS_META).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-3">
                      <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                        Trạng thái thanh toán
                      </label>
                      <select
                        value={draft.paymentStatus}
                        onChange={(e) =>
                          setOrderDrafts((prev) => ({
                            ...prev,
                            [order.id]: {
                              ...draft,
                              paymentStatus: e.target.value as PaymentStatus,
                            },
                          }))
                        }
                        className="w-full px-3 py-2 text-xs border border-zinc-300 bg-white"
                      >
                        {Object.entries(PAYMENT_STATUS_META).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-4">
                      <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                        Ghi chú phản hồi cho khách hàng
                      </label>
                      <input
                        type="text"
                        maxLength={300}
                        value={draft.adminNote}
                        onChange={(e) =>
                          setOrderDrafts((prev) => ({
                            ...prev,
                            [order.id]: { ...draft, adminNote: e.target.value },
                          }))
                        }
                        placeholder="Mã vận đơn / thông tin hoàn tiền..."
                        className="w-full px-3 py-2 text-xs border border-zinc-300"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <button
                        type="button"
                        onClick={() => void handleSaveOrder(order.id)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-zinc-950 text-white text-xs font-medium hover:bg-zinc-800"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Lưu</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: PRODUCTS & COMPLIANT PROMOTIONS */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <p className="text-xs text-zinc-600">
              Hệ thống tự động kiểm tra tuân thủ khuyến mại (bắt buộc có ngày áp dụng & thể lệ khi
              giảm giá gạch ngang) và chặn từ ngữ quảng cáo khẳng định tuyệt đối.
            </p>
            <button
              type="button"
              onClick={startCreateProduct}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-zinc-950 text-white text-xs font-medium hover:bg-zinc-800"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm sản phẩm mới</span>
            </button>
          </div>

          {editingProduct && (
            <form
              onSubmit={(e) => void handleSaveProduct(e)}
              className="border border-zinc-950 bg-[#FAFAFA] p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-medium text-zinc-950">
                  {isNewProduct ? 'Thêm thiết kế mới' : `Chỉnh sửa: ${editingProduct.name}`}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="text-xs underline text-zinc-600"
                >
                  Đóng biểu mẫu
                </button>
              </div>

              {productFormError && (
                <div className="p-3 bg-red-50 border border-red-300 text-xs text-red-800">
                  {productFormError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Tên sản phẩm *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={140}
                    value={editingProduct.name}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, name: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-zinc-300 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Mã SKU *</label>
                  <input
                    type="text"
                    required
                    maxLength={32}
                    value={editingProduct.sku}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        sku: e.target.value.toUpperCase(),
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-zinc-300 bg-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Danh mục</label>
                  <select
                    value={editingProduct.category}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        category: e.target.value as ProductCategory,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-zinc-300 bg-white"
                  >
                    <option value="ao-khoac">Áo khoác</option>
                    <option value="so-mi-len">Sơ mi & Len</option>
                    <option value="quan-au">Quần âu</option>
                    <option value="dam-vay">Đầm & Váy</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Giá bán gồm VAT 8% (VND) *
                  </label>
                  <input
                    type="number"
                    required
                    min={10000}
                    value={editingProduct.priceVnd}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, priceVnd: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm border border-zinc-300 bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Giá gốc gạch ngang (0 nếu không KM)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editingProduct.originalPriceVnd}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        originalPriceVnd: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-zinc-300 bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Tồn kho</label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={editingProduct.stock}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm border border-zinc-300 bg-white font-mono"
                  />
                </div>
              </div>

              {editingProduct.originalPriceVnd > editingProduct.priceVnd && (
                <div className="p-4 border border-zinc-300 bg-white space-y-3">
                  <p className="text-xs font-semibold text-zinc-950">
                    Bắt buộc công khai thời gian & thể lệ khuyến mại (Điều 33 NĐ 98/2020)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Ngày bắt đầu (VD: 01/12/2026)"
                      value={editingProduct.promoStartDate}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, promoStartDate: e.target.value })
                      }
                      className="px-3 py-2 text-xs border border-zinc-300"
                    />
                    <input
                      type="text"
                      placeholder="Ngày kết thúc (VD: 31/12/2026)"
                      value={editingProduct.promoEndDate}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, promoEndDate: e.target.value })
                      }
                      className="px-3 py-2 text-xs border border-zinc-300"
                    />
                  </div>
                  <textarea
                    rows={2}
                    maxLength={500}
                    placeholder="Thể lệ khuyến mại chi tiết (đối tượng, giới hạn số lượng, điều kiện áp dụng)..."
                    value={editingProduct.promoTerms}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, promoTerms: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs border border-zinc-300"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Mô tả ngắn *
                  </label>
                  <textarea
                    rows={2}
                    required
                    maxLength={300}
                    value={editingProduct.shortDescription}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, shortDescription: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-zinc-300 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Chất liệu *
                  </label>
                  <textarea
                    rows={2}
                    required
                    maxLength={200}
                    value={editingProduct.material}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, material: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-zinc-300 bg-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 border border-zinc-300 text-xs font-medium"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-zinc-950 text-white text-xs font-medium hover:bg-zinc-800"
                >
                  Lưu sản phẩm lên Firestore
                </button>
              </div>
            </form>
          )}

          <div className="border border-zinc-200 overflow-x-auto bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAFAFA] border-b border-zinc-200 text-zinc-600">
                <tr>
                  <th className="py-3 px-4 font-medium">Sản phẩm</th>
                  <th className="py-3 px-4 font-medium">SKU</th>
                  <th className="py-3 px-4 font-medium">Giá gồm VAT</th>
                  <th className="py-3 px-4 font-medium">Khuyến mại</th>
                  <th className="py-3 px-4 font-medium">Tồn kho</th>
                  <th className="py-3 px-4 font-medium text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4 font-medium text-zinc-950">{p.name}</td>
                    <td className="py-3 px-4 font-mono text-zinc-600">{p.sku}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-zinc-950">
                      {formatVnd(p.priceVnd)}
                    </td>
                    <td className="py-3 px-4 text-zinc-600">
                      {p.originalPriceVnd > p.priceVnd
                        ? `${formatVnd(p.originalPriceVnd)} (${p.promoStartDate} – ${p.promoEndDate})`
                        : 'Không'}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums">{p.stock}</td>
                    <td className="py-3 px-4 text-right space-x-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setIsNewProduct(false);
                          setProductFormError('');
                          setEditingProduct(p);
                        }}
                        className="underline text-zinc-900 hover:text-zinc-600"
                      >
                        Sửa
                      </button>
                      {catalogFromCloud && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteProduct(p.id)}
                          aria-label={`Xóa ${p.name}`}
                          className="inline-flex text-red-700 hover:text-red-900"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: LEGAL DISCLOSURE, online.gov.vn & VIETQR CONFIG */}
      {activeTab === 'legal' && (
        <form onSubmit={(e) => void handleSaveLegal(e)} className="border border-zinc-200 bg-white p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="font-serif text-2xl font-medium text-zinc-950 mb-1">
              Thông tin Chủ sở hữu, online.gov.vn & Tài khoản nhận VietQR
            </h2>
            <p className="text-xs text-zinc-500">
              Hiển thị công khai tại chân trang, trang Chính sách và dùng trực tiếp cho bộ sinh mã
              VietQR EMVCo/NAPAS.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Tên pháp nhân / Hộ kinh doanh *
              </label>
              <input
                type="text"
                required
                value={legalDraft.legalEntityName}
                onChange={(e) =>
                  setLegalDraft({ ...legalDraft, legalEntityName: e.target.value })
                }
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Mã số thuế / Số ĐKKD *
              </label>
              <input
                type="text"
                required
                value={legalDraft.taxCode}
                onChange={(e) =>
                  setLegalDraft({
                    ...legalDraft,
                    taxCode: e.target.value,
                    businessLicenseNumber: e.target.value,
                  })
                }
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Ngày cấp *</label>
              <input
                type="text"
                required
                value={legalDraft.licenseIssuedDate}
                onChange={(e) =>
                  setLegalDraft({ ...legalDraft, licenseIssuedDate: e.target.value })
                }
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Nơi cấp *</label>
              <input
                type="text"
                required
                value={legalDraft.licenseIssuedBy}
                onChange={(e) =>
                  setLegalDraft({ ...legalDraft, licenseIssuedBy: e.target.value })
                }
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Địa chỉ trụ sở đăng ký *
              </label>
              <input
                type="text"
                required
                value={legalDraft.address}
                onChange={(e) => setLegalDraft({ ...legalDraft, address: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Số điện thoại / Hotline *
              </label>
              <input
                type="text"
                required
                value={legalDraft.hotline}
                onChange={(e) => setLegalDraft({ ...legalDraft, hotline: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Email hỗ trợ *</label>
              <input
                type="email"
                required
                value={legalDraft.supportEmail}
                onChange={(e) => setLegalDraft({ ...legalDraft, supportEmail: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-200 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Trạng thái thông báo online.gov.vn
              </label>
              <select
                value={legalDraft.moitStatus}
                onChange={(e) =>
                  setLegalDraft({
                    ...legalDraft,
                    moitStatus: e.target.value as StoreLegalConfig['moitStatus'],
                  })
                }
                className="w-full px-3 py-2.5 text-sm border border-zinc-300 bg-white"
              >
                <option value="pending_verification">Đang chờ xác nhận online.gov.vn</option>
                <option value="notified">Đã được duyệt & cấp biểu tượng Bộ Công Thương</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Mã hồ sơ / Số xác nhận Bộ Công Thương
              </label>
              <input
                type="text"
                value={legalDraft.moitRegistrationCode}
                onChange={(e) =>
                  setLegalDraft({ ...legalDraft, moitRegistrationCode: e.target.value })
                }
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Liên kết trang xác thực online.gov.vn
              </label>
              <input
                type="url"
                value={legalDraft.moitVerificationUrl}
                onChange={(e) =>
                  setLegalDraft({ ...legalDraft, moitVerificationUrl: e.target.value })
                }
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-200 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Ngân hàng nhận VietQR
              </label>
              <select
                value={legalDraft.bankBin}
                onChange={(e) => {
                  const found = BANK_OPTIONS.find((b) => b.bin === e.target.value);
                  setLegalDraft({
                    ...legalDraft,
                    bankBin: e.target.value,
                    bankShortName: found?.shortName || 'Vietcombank',
                  });
                }}
                className="w-full px-3 py-2.5 text-sm border border-zinc-300 bg-white"
              >
                {BANK_OPTIONS.map((b) => (
                  <option key={b.bin} value={b.bin}>
                    {b.shortName} (BIN {b.bin})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Số tài khoản VietQR *
              </label>
              <input
                type="text"
                required
                value={legalDraft.bankAccountNumber}
                onChange={(e) =>
                  setLegalDraft({ ...legalDraft, bankAccountNumber: e.target.value })
                }
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Tên chủ tài khoản (không dấu) *
              </label>
              <input
                type="text"
                required
                value={legalDraft.bankAccountName}
                onChange={(e) =>
                  setLegalDraft({
                    ...legalDraft,
                    bankAccountName: e.target.value.toUpperCase(),
                  })
                }
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 font-mono"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={savingLegal}
              className="px-6 py-3 bg-zinc-950 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50"
            >
              {savingLegal ? 'Đang lưu cấu hình...' : 'Lưu cấu hình pháp lý & VietQR'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 4: CONSENT LOGS & REFUND/COMPLAINT TICKETS */}
      {activeTab === 'compliance' && (
        <div className="space-y-10">
          {/* Refund & Complaint Tickets */}
          <div>
            <h2 className="font-serif text-2xl font-medium text-zinc-950 mb-4">
              Yêu cầu Đổi trả, Hoàn tiền & Khiếu nại ({tickets.length})
            </h2>
            {tickets.length === 0 ? (
              <div className="border border-zinc-200 bg-[#FAFAFA] p-8 text-center text-xs text-zinc-500">
                Hiện chưa có yêu cầu khiếu nại hoặc hoàn tiền nào.
              </div>
            ) : (
              <div className="space-y-4">
                {tickets.map((t) => (
                  <div key={t.id} className="border border-zinc-200 bg-white p-5 space-y-3 text-xs">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <span className="font-mono font-semibold text-zinc-950">{t.orderCode}</span>
                        <span className="mx-2 text-zinc-300">·</span>
                        <span className="font-medium text-zinc-800">
                          {TICKET_TYPE_LABELS[t.ticketType]}
                        </span>
                        <span className="mx-2 text-zinc-300">·</span>
                        <span className="text-zinc-500">{t.customerEmail}</span>
                      </div>
                      <span className="font-mono text-zinc-700">
                        {formatDateTime(t.createdAtMs)}
                      </span>
                    </div>
                    <p className="text-sm text-zinc-700">{t.reason}</p>
                    <div className="flex flex-col sm:flex-row gap-2 pt-2">
                      <input
                        type="text"
                        value={ticketReplies[t.id] ?? t.adminResponse}
                        onChange={(e) =>
                          setTicketReplies((prev) => ({ ...prev, [t.id]: e.target.value }))
                        }
                        placeholder="Nhập phản hồi giải quyết / mã giao dịch hoàn tiền..."
                        className="flex-1 px-3 py-2 border border-zinc-300 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          void handleUpdateTicket(
                            t.id,
                            'refunded',
                            ticketReplies[t.id] ?? t.adminResponse
                          )
                        }
                        className="px-3.5 py-2 bg-zinc-950 text-white font-medium whitespace-nowrap"
                      >
                        Xác nhận đã hoàn tiền
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleUpdateTicket(
                            t.id,
                            'resolved',
                            ticketReplies[t.id] ?? t.adminResponse
                          )
                        }
                        className="px-3.5 py-2 border border-zinc-950 text-zinc-950 font-medium whitespace-nowrap"
                      >
                        Đánh dấu đã xử lý
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Consent Audit Trail */}
          <div>
            <h2 className="font-serif text-2xl font-medium text-zinc-950 mb-4">
              Nhật ký Bằng chứng Đồng ý Dữ liệu Cá nhân ({consentLogs.length})
            </h2>
            {consentLogs.length === 0 ? (
              <div className="border border-zinc-200 bg-[#FAFAFA] p-8 text-center text-xs text-zinc-500">
                Chưa có bản ghi đồng ý dữ liệu nào.
              </div>
            ) : (
              <div className="border border-zinc-200 bg-white overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAFAFA] border-b border-zinc-200 text-zinc-600">
                    <tr>
                      <th className="py-3 px-4 font-medium">Thời gian</th>
                      <th className="py-3 px-4 font-medium">Email chủ thể</th>
                      <th className="py-3 px-4 font-medium">Phạm vi / Yêu cầu</th>
                      <th className="py-3 px-4 font-medium">Xuyên biên giới</th>
                      <th className="py-3 px-4 font-medium">Trạng thái</th>
                      <th className="py-3 px-4 font-medium text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {consentLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-3 px-4 font-mono whitespace-nowrap">
                          {formatDateTime(log.createdAtMs)}
                        </td>
                        <td className="py-3 px-4 font-mono">{log.userEmail}</td>
                        <td className="py-3 px-4 text-zinc-800">
                          <p>{log.scope}</p>
                          {log.orderCode && (
                            <span className="font-mono text-[11px] text-zinc-500">
                              Đơn: {log.orderCode}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {log.crossBorderDisclosed ? 'Đã thông báo & đồng ý' : 'Nội địa'}
                        </td>
                        <td className="py-3 px-4 font-mono">{log.status}</td>
                        <td className="py-3 px-4 text-right">
                          {log.status === 'pending_review' ? (
                            <button
                              type="button"
                              onClick={() => void handleMarkConsentProcessed(log)}
                              className="underline font-medium text-zinc-950"
                            >
                              Đánh dấu đã xử lý
                            </button>
                          ) : (
                            <span className="text-zinc-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
