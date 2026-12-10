import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import { DEFAULT_LEGAL_CONFIG, SEED_PRODUCTS } from './data/seedData';
import {
  checkIsAdminUser,
  fetchCatalogProducts,
  fetchStoreLegalConfig,
} from './services/firestoreService';
import type { CartItem, PolicyKey, Product, StoreLegalConfig } from './types/store';
import {
  navigateToHash,
  parseHash,
  type ActiveRoute,
  type AdminTab,
} from './utils/router';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Storefront } from './components/Storefront';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutView } from './components/CheckoutView';
import { OrdersView } from './components/OrdersView';
import { PoliciesView } from './components/PoliciesView';
import { AdminDashboard } from './components/AdminDashboard';
import { Footer } from './components/Footer';

const CART_STORAGE_KEY = 'soi_atelier_cart_v1';

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const initialParsed = useMemo(() => parseHash(window.location.hash), []);
  const [activeRoute, setActiveRoute] = useState<ActiveRoute>(initialParsed.route);
  const [activePolicy, setActivePolicy] = useState<PolicyKey>(initialParsed.policy ?? 'privacy');
  const [adminTab, setAdminTab] = useState<AdminTab>(initialParsed.adminTab ?? 'orders');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    initialParsed.productId ?? null
  );
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [catalogFromCloud, setCatalogFromCloud] = useState(false);
  const [legalConfig, setLegalConfig] = useState<StoreLegalConfig>(DEFAULT_LEGAL_CONFIG);

  const [cart, setCart] = useState<CartItem[]>(loadInitialCart);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const selectedProduct = useMemo(
    () => (selectedProductId ? products.find((p) => p.id === selectedProductId) ?? null : null),
    [products, selectedProductId]
  );

  useEffect(() => {
    const syncFromHash = () => {
      const parsed = parseHash(window.location.hash);
      setActiveRoute(parsed.route);
      if (parsed.policy) setActivePolicy(parsed.policy);
      if (parsed.adminTab) setAdminTab(parsed.adminTab);
      setSelectedProductId(parsed.productId ?? null);
    };
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  useEffect(() => {
    const brand = legalConfig.brandName || 'SỢI ATELIER';
    if (selectedProduct) {
      document.title = `${selectedProduct.name} — ${brand}`;
    } else if (activeRoute === 'checkout') {
      document.title = `Thanh toán — ${brand}`;
    } else if (activeRoute === 'orders') {
      document.title = `Tra cứu đơn hàng — ${brand}`;
    } else if (activeRoute === 'policies') {
      document.title = `Chính sách & Điều khoản — ${brand}`;
    } else if (activeRoute === 'admin') {
      document.title = `Quản trị — ${brand}`;
    } else {
      document.title = `${brand} — Thời Trang Tối Giản & Thanh Toán Trực Tuyến`;
    }
  }, [activeRoute, legalConfig.brandName, selectedProduct]);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(''), 3500);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  const loadPublicStoreData = useCallback(async () => {
    try {
      const [catalogRes, configRes] = await Promise.all([
        fetchCatalogProducts(),
        fetchStoreLegalConfig(),
      ]);
      setProducts(catalogRes.products);
      setCatalogFromCloud(catalogRes.fromCloud);
      setLegalConfig(configRes);
    } catch {
      // Fall back smoothly to initial seed catalog while offline or unseeded
    }
  }, []);

  useEffect(() => {
    void loadPublicStoreData();
  }, [loadPublicStoreData]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const adminFlag = await checkIsAdminUser(currentUser.uid, currentUser.email);
        setIsAdmin(adminFlag);
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Đăng nhập tài khoản Google thành công.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        showToast('Không thể đăng nhập Google. Vui lòng thử lại.');
      }
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    showToast('Đã đăng xuất tài khoản.');
  };

  const handleAddToCart = (product: Product, size: string, color: string, quantity: number) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === product.id && i.size === size && i.color === color
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: Math.min(20, next[idx].quantity + quantity) };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          sku: product.sku,
          name: product.name,
          imageUrl: product.imageUrl,
          size,
          color,
          unitPriceVnd: product.priceVnd,
          quantity,
        },
      ];
    });
    showToast(`Đã thêm "${product.name}" (Size ${size}) vào giỏ hàng.`);
    setIsCartOpen(true);
  };

  const handleQuickAdd = (product: Product) => {
    handleAddToCart(product, product.sizes[0] || 'M', product.colors[0] || 'Mặc định', 1);
  };

  const handleUpdateQty = (productId: string, size: string, color: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId === productId && item.size === size && item.color === color) {
            return { ...item, quantity: Math.min(20, item.quantity + delta) };
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (productId: string, size: string, color: string) => {
    setCart((prev) =>
      prev.filter(
        (item) => !(item.productId === productId && item.size === size && item.color === color)
      )
    );
  };

  const handleOpenPolicy = (policy: PolicyKey) => {
    setActivePolicy(policy);
    setActiveRoute('policies');
    setSelectedProductId(null);
    navigateToHash({ route: 'policies', policy });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (route: ActiveRoute) => {
    setActiveRoute(route);
    setSelectedProductId(null);
    if (route === 'policies') {
      navigateToHash({ route: 'policies', policy: activePolicy });
    } else if (route === 'admin') {
      navigateToHash({ route: 'admin', adminTab });
    } else {
      navigateToHash({ route });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProductId(product.id);
    navigateToHash({ route: 'store', productId: product.id });
  };

  const handleCloseProduct = () => {
    setSelectedProductId(null);
    navigateToHash({ route: 'store' });
  };

  const handleAdminTabChange = (tab: AdminTab) => {
    setAdminTab(tab);
    navigateToHash({ route: 'admin', adminTab: tab });
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-white text-[#09090B]">
        <Navbar
          brandName={legalConfig.brandName}
          activeRoute={activeRoute}
          cartCount={cartCount}
          onNavigate={handleNavigate}
          onOpenCart={() => setIsCartOpen(true)}
        />

        <div className="flex-1">
          {activeRoute === 'store' && (
            <Storefront
              products={products}
              onSelectProduct={handleSelectProduct}
              onQuickAdd={handleQuickAdd}
              onOpenPolicy={handleOpenPolicy}
            />
          )}

          {activeRoute === 'checkout' && (
            <CheckoutView
              user={user}
              items={cart}
              legalConfig={legalConfig}
              onSignIn={handleSignIn}
              onUpdateQty={handleUpdateQty}
              onRemoveItem={handleRemoveItem}
              onOrderCompleted={() => {
                setCart([]);
                showToast('Đơn hàng đã được thanh toán và lưu thành công.');
              }}
              onOpenPolicy={handleOpenPolicy}
              onGoToOrders={() => handleNavigate('orders')}
              onBackToStore={() => handleNavigate('store')}
            />
          )}

          {activeRoute === 'orders' && (
            <OrdersView
              user={user}
              authReady={authReady}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onOpenPolicy={handleOpenPolicy}
              onNotify={showToast}
            />
          )}

          {activeRoute === 'policies' && (
            <PoliciesView
              legalConfig={legalConfig}
              initialPolicy={activePolicy}
              onSelectPolicy={handleOpenPolicy}
              user={user}
              onSignIn={handleSignIn}
              onNotify={showToast}
            />
          )}

          {activeRoute === 'admin' && (
            <AdminDashboard
              user={user}
              authReady={authReady}
              isAdmin={isAdmin}
              products={products}
              catalogFromCloud={catalogFromCloud}
              legalConfig={legalConfig}
              initialTab={adminTab}
              onTabChange={handleAdminTabChange}
              onSignIn={handleSignIn}
              onRefreshStoreData={loadPublicStoreData}
              onNotify={showToast}
            />
          )}
        </div>

        <Footer
          legalConfig={legalConfig}
          onOpenPolicy={handleOpenPolicy}
          onNavigateOrders={() => handleNavigate('orders')}
        />

        <ProductDetailModal
          product={selectedProduct}
          onClose={handleCloseProduct}
          onAddToCart={handleAddToCart}
          onOpenPolicy={handleOpenPolicy}
        />

        <CartDrawer
          isOpen={isCartOpen}
          items={cart}
          onClose={() => setIsCartOpen(false)}
          onUpdateQty={handleUpdateQty}
          onRemoveItem={handleRemoveItem}
          onProceedCheckout={() => {
            setIsCartOpen(false);
            handleNavigate('checkout');
          }}
        />

        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 max-w-sm bg-zinc-950 text-white px-5 py-3.5 text-xs font-medium border border-zinc-800 shadow-lg"
          >
            {toastMessage}
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
