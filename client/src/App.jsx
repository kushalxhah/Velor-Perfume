import { useCallback, useEffect, useRef, useState } from 'react';
import { FALLBACK_PRODUCTS, INITIAL_CART_ITEM, versionAssetUrl } from './data/products.js';
import {
  adminLogoutApi,
  createOrderApi,
  fetchAdminMeApi,
  fetchAuthConfigApi,
  fetchCurrentUserApi,
  fetchProducts,
  logoutApi,
  validateCouponApi,
} from './services/api.js';
import AmbientCanvas from './components/layout/AmbientCanvas.jsx';
import Navbar from './components/layout/Navbar.jsx';
import Footer from './components/layout/Footer.jsx';
import HeroSlideshow from './components/home/HeroSlideshow.jsx';
import WhyChooseSection from './components/home/WhyChooseSection.jsx';
import GenderSection from './components/home/GenderSection.jsx';
import SignatureCollectionSection from './components/home/SignatureCollectionSection.jsx';
import AboutVelorSection from './components/home/AboutVelorSection.jsx';
import SuperSaverSection from './components/home/SuperSaverSection.jsx';
import ReviewsSection from './components/home/ReviewsSection.jsx';
import CartDrawer from './components/modals/CartDrawer.jsx';
import AllProductsPage from './pages/AllProductsPage.jsx';
import CheckoutPage from './pages/CheckoutPage.jsx';
import BundleBuilderPage from './pages/BundleBuilderPage.jsx';
import ProductDetailPage from './pages/ProductDetailPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import LegalPage from './pages/LegalPage.jsx';

const IS_ADMIN_BUILD = typeof __PORTAL_MODE__ !== 'undefined' && __PORTAL_MODE__ === 'admin';

function isRunningAdminPortal() {
  if (IS_ADMIN_BUILD) return true;
  if (typeof window === 'undefined') return false;
  return (
    window.location.port === '5174' ||
    window.location.pathname.toLowerCase().startsWith('/admin')
  );
}

function readRouteFromLocation() {
  if (typeof window === 'undefined') {
    return { page: 'home', category: 'all' };
  }
  if (isRunningAdminPortal()) {
    return { page: 'admin', category: 'all', authMode: 'login' };
  }
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  const cat = params.get('category');
  const validCat = ['her', 'him', 'unisex', 'all'].includes(cat) ? cat : 'all';
  if (path.includes('signin') || path.includes('login')) {
    return { page: 'auth', category: validCat, authMode: 'login' };
  }
  if (path.includes('signup') || path.includes('register')) {
    return { page: 'auth', category: validCat, authMode: 'register' };
  }
  if (path.includes('all-products')) {
    return { page: 'all-products', category: validCat, authMode: 'login' };
  }
  if (path.includes('checkout')) {
    return { page: 'checkout', category: validCat, authMode: 'login' };
  }
  if (path.includes('bundle')) {
    return { page: 'bundle', category: validCat, authMode: 'login' };
  }
  if (path.includes('profile')) {
    return { page: 'profile', category: validCat, authMode: 'login' };
  }
  if (path === '/privacy' || path.includes('privacy-policy')) {
    return { page: 'legal', category: validCat, authMode: 'login', legalDoc: 'privacy' };
  }
  if (path === '/terms' || path.includes('terms-and-conditions')) {
    return { page: 'legal', category: validCat, authMode: 'login', legalDoc: 'terms' };
  }
  if (path.startsWith('/product/')) {
    return {
      page: 'product',
      category: validCat,
      authMode: 'login',
      productId: decodeURIComponent(path.replace('/product/', '')),
    };
  }
  return { page: 'home', category: validCat, authMode: 'login' };
}

export default function App() {
  const adminPortal = isRunningAdminPortal();
  const initialRoute = readRouteFromLocation();
  const [products, setProducts] = useState(FALLBACK_PRODUCTS);
  const [currentPage, setCurrentPage] = useState(initialRoute.page);
  const [activeCategory, setActiveCategory] = useState(initialRoute.category);
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [couponCode, setCouponCode] = useState('');
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  const [cartOpen, setCartOpen] = useState(false);
  const [quickViewId, setQuickViewId] = useState(initialRoute.productId || null);
  const [user, setUser] = useState(null);
  const [adminUser, setAdminUser] = useState(null);
  const [authConfig, setAuthConfig] = useState({
    googleEnabled: false,
    googleClientId: '',
    devGoogleFallback: true,
    dbConnected: false,
  });
  const [authMode, setAuthMode] = useState(initialRoute.authMode || 'login');
  const [legalDoc, setLegalDoc] = useState(initialRoute.legalDoc || 'privacy');

  const returnPageRef = useRef({ page: 'home', category: 'all' });
  const pendingBuyRef = useRef(null);

  useEffect(() => {
    fetchProducts().then(({ products: loaded }) => {
      if (loaded && loaded.length > 0) {
        setProducts(loaded);
      }
    });
    if (adminPortal) {
      fetchAdminMeApi().then((me) => {
        if (me?.authenticated && me.user) {
          setAdminUser(me.user);
        }
      });
    } else {
      fetchAuthConfigApi().then((cfg) => {
        if (cfg) setAuthConfig(cfg);
      });
      fetchCurrentUserApi().then((me) => {
        if (me?.authenticated && me.user) {
          setUser(me.user);
        }
      });
    }

    const onPopState = () => {
      const next = readRouteFromLocation();
      setCurrentPage(next.page);
      setActiveCategory(next.category);
      if (next.productId) setQuickViewId(next.productId);
      if (next.authMode) setAuthMode(next.authMode);
      if (next.legalDoc) setLegalDoc(next.legalDoc);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [adminPortal]);

  const showToast = useCallback(() => {}, []);

  const openAuthPage = useCallback(
    (mode = 'login') => {
      const targetMode = mode === 'register' ? 'register' : 'login';
      if (currentPage !== 'auth') {
        returnPageRef.current = {
          page: currentPage,
          category: activeCategory,
          productId: quickViewId,
        };
      }
      setAuthMode(targetMode);
      setCurrentPage('auth');
      setCartOpen(false);
      const url = targetMode === 'register' ? '/signup' : '/signin';
      if (window.location.pathname !== url) {
        window.history.pushState({ page: 'auth', authMode: targetMode }, '', url);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [currentPage, activeCategory, quickViewId]
  );

  const addToCart = useCallback(
    (productId) => {
      if (!user) {
        openAuthPage('login');
        showToast('Please sign in to buy VELOR fragrances ✨');
        return;
      }

      const product = products.find((p) => p.id === productId);
      if (!product) return;

      setCart((prev) => {
        const existing = prev.find((item) => item.id === productId);
        if (existing) {
          return prev.map((item) =>
            item.id === productId ? { ...item, qty: item.qty + 1 } : item
          );
        }
        return [
          ...prev,
          {
            id: product.id,
            name: product.name,
            price: product.price,
            qty: 1,
            image: product.image,
            badge: product.badge,
          },
        ];
      });

      setCartOpen(true);
      showToast(`Added '${product.name}' to Cart ✨`);
    },
    [products, showToast, user, openAuthPage]
  );

  const claimSuperSaverDeal = useCallback(() => {
    window.open('/bundle', '_blank', 'noopener,noreferrer');
  }, []);

  const buildBundleCartItem = useCallback((selectedPerfumes) => {
    const namesList = selectedPerfumes.map((p) => p.name.replace('Velor ', '')).join(', ');
    return {
      ...INITIAL_CART_ITEM,
      id: `velor-deal-5-${Date.now()}`,
      name: 'Quintet Signature Box (5 Fragrances)',
      badge: namesList,
      image: versionAssetUrl('/assets/images/bundle_hero_box.jpg'),
      price: 3999,
      qty: 1,
      selectedBottles: selectedPerfumes.map((p) => ({
        id: p.id,
        name: p.name,
        image: p.image,
      })),
    };
  }, []);

  const addBundleToCart = useCallback(
    (selectedPerfumes) => {
      if (!user) {
        openAuthPage('login');
        return;
      }
      const bundleItem = buildBundleCartItem(selectedPerfumes);
      setCart((prev) => [...prev, bundleItem]);
      setCartOpen(true);
      showToast('Added Quintet Signature Box to Cart ✨');
    },
    [user, openAuthPage, showToast, buildBundleCartItem]
  );

  const proceedBundleToCheckout = useCallback(
    (selectedPerfumes) => {
      const bundleItem = buildBundleCartItem(selectedPerfumes);
      returnPageRef.current = { page: 'bundle', category: 'all' };
      setCart((prev) => [...prev, bundleItem]);
      setCartOpen(false);
      setCurrentPage('checkout');
      if (window.location.pathname !== '/checkout') {
        window.history.pushState({ page: 'checkout' }, '', '/checkout');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [buildBundleCartItem]
  );

  const buyBundleNow = useCallback(
    (selectedPerfumes) => {
      if (!user) {
        pendingBuyRef.current = { type: 'bundle', selectedPerfumes };
        openAuthPage('login');
        return;
      }
      proceedBundleToCheckout(selectedPerfumes);
    },
    [user, openAuthPage, proceedBundleToCheckout]
  );

  const changeCartQty = useCallback((id, delta) => {
    setCart((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  }, []);

  const addItemInCheckout = useCallback(
    (productId) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return;
      setCart((prev) => {
        const existing = prev.find((item) => item.id === productId);
        if (existing) {
          return prev.map((item) =>
            item.id === productId ? { ...item, qty: item.qty + 1 } : item
          );
        }
        return [
          ...prev,
          {
            id: product.id,
            name: product.name,
            price: product.price,
            qty: 1,
            image: product.image,
            badge: product.badge || '',
          },
        ];
      });
    },
    [products]
  );

  const handleApplyCoupon = useCallback(
    async (code) => {
      const result = await validateCouponApi(code);
      showToast(result.message);
      if (result.valid) {
        setDiscount(result.discount);
        setCouponCode(result.code);
        return true;
      }
      return false;
    },
    [showToast]
  );

  const handleCheckout = useCallback(() => {
    if (!user) {
      setCartOpen(false);
      openAuthPage('login');
      showToast('Please sign in to complete your purchase ✨');
      return;
    }

    if (cart.length === 0) {
      showToast('Your cart is empty.');
      return;
    }

    setCartOpen(false);
    if (currentPage === 'home' || currentPage === 'all-products') {
      returnPageRef.current = { page: currentPage, category: activeCategory };
    }
    setCurrentPage('checkout');
    if (window.location.pathname !== '/checkout') {
      window.history.pushState({ page: 'checkout' }, '', '/checkout');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [cart.length, showToast, user, openAuthPage, currentPage, activeCategory]);

  const handleConfirmOrder = useCallback(
    async ({ shippingAddress, paymentMethod, paymentSummary }) => {
      setIsCheckingOut(true);
      try {
        const result = await createOrderApi({
          items: cart,
          couponCode,
          shippingAddress,
          paymentMethod,
          paymentSummary,
        });
        setCart([]);
        setDiscount(0);
        setCouponCode('');
        try {
          window.sessionStorage.removeItem('velor_bundle_selection');
        } catch {
          // Ignore storage error
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return result?.order || null;
      } finally {
        setIsCheckingOut(false);
      }
    },
    [cart, couponCode]
  );

  const openProductInNewTab = useCallback(
    (id) => {
      if (!user) {
        showToast('Please sign in to view product details.');
        openAuthPage('login');
        return;
      }
      const url = `/product/${encodeURIComponent(id)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    },
    [user, openAuthPage, showToast]
  );

  const openProductPage = useCallback(
    (id) => {
      if (currentPage === 'product') {
        returnPageRef.current = { page: 'product', productId: id };
      } else if (currentPage === 'home' || currentPage === 'all-products') {
        returnPageRef.current = { page: currentPage, category: activeCategory };
      }
      setQuickViewId(id);
      const url = `/product/${encodeURIComponent(id)}`;
      if (currentPage === 'product') {
        window.history.replaceState({ page: 'product', productId: id }, '', url);
      } else {
        setCurrentPage('product');
        if (window.location.pathname !== url) {
          window.history.pushState({ page: 'product', productId: id }, '', url);
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [currentPage, activeCategory]
  );

  const proceedProductToCheckout = useCallback(
    (id, qty = 1) => {
      const product = products.find((p) => p.id === id);
      if (!product) return;

      returnPageRef.current = { page: 'product', productId: id };

      setCart((prev) => {
        const existing = prev.find((item) => item.id === id);
        if (existing) {
          return prev.map((item) =>
            item.id === id ? { ...item, qty: item.qty + qty } : item
          );
        }
        return [
          ...prev,
          {
            id: product.id,
            name: product.name,
            price: product.price,
            qty,
            image: product.image,
            badge: product.badge || '',
          },
        ];
      });

      setCartOpen(false);
      setCurrentPage('checkout');
      if (window.location.pathname !== '/checkout') {
        window.history.pushState({ page: 'checkout' }, '', '/checkout');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [products]
  );

  const handleBuyNow = useCallback(
    (id, qty = 1) => {
      if (!user) {
        pendingBuyRef.current = { type: 'product', id, qty };
        openAuthPage('login');
        return;
      }
      proceedProductToCheckout(id, qty);
    },
    [user, openAuthPage, proceedProductToCheckout]
  );

  const openProfilePage = useCallback(() => {
    if (!user) {
      openAuthPage('login');
      return;
    }
    setCurrentPage('profile');
    if (window.location.pathname !== '/profile') {
      window.history.pushState({ page: 'profile' }, '', '/profile');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [user, openAuthPage]);

  const openAllProductsPage = useCallback((category = 'all') => {
    const valid = ['her', 'him', 'unisex', 'all'].includes(category) ? category : 'all';
    setActiveCategory(valid);
    setCurrentPage('all-products');
    const url = valid === 'all' ? '/all-products' : `/all-products?category=${valid}`;
    if (window.location.pathname + window.location.search !== url) {
      window.history.pushState({ page: 'all-products', category: valid }, '', url);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openLegalPage = useCallback((doc = 'privacy') => {
    const validDoc = doc === 'terms' ? 'terms' : 'privacy';
    setLegalDoc(validDoc);
    setCurrentPage('legal');
    const url = validDoc === 'terms' ? '/terms' : '/privacy';
    if (window.location.pathname !== url) {
      window.history.pushState({ page: 'legal', legalDoc: validDoc }, '', url);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateHome = useCallback((sectionId = 'hero') => {
    setCurrentPage('home');
    const targetUrl = sectionId && sectionId !== 'hero' ? `/#${sectionId}` : '/';
    if (window.location.pathname !== '/' || window.location.hash !== `#${sectionId}`) {
      window.history.pushState({ page: 'home' }, '', targetUrl);
    }
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (!sectionId || sectionId === 'hero') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }, []);

  const handleSelectGender = useCallback(
    (gender) => {
      openAllProductsPage(gender);
      showToast(`Showing ${gender.toUpperCase()} fragrances on All Products ✨`);
    },
    [openAllProductsPage, showToast]
  );

  const leaveAuthPage = useCallback(() => {
    const ret = returnPageRef.current || { page: 'home', category: 'all' };
    if (ret.page === 'all-products') {
      openAllProductsPage(ret.category || 'all');
    } else if (ret.page === 'bundle') {
      setCurrentPage('bundle');
      if (window.location.pathname !== '/bundle') {
        window.history.pushState({ page: 'bundle' }, '', '/bundle');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (ret.page === 'product' && ret.productId) {
      openProductPage(ret.productId);
    } else {
      navigateHome('hero');
    }
  }, [openAllProductsPage, openProductPage, navigateHome]);

  const handleAuthSuccess = useCallback(
    (signedInUser, message) => {
      setUser(signedInUser);
      showToast(message || `✨ Welcome, ${signedInUser?.name || 'Member'}!`);
      const pending = pendingBuyRef.current;
      pendingBuyRef.current = null;
      if (pending?.type === 'bundle' && Array.isArray(pending.selectedPerfumes)) {
        proceedBundleToCheckout(pending.selectedPerfumes);
        return;
      }
      if (pending?.type === 'product' && pending.id) {
        proceedProductToCheckout(pending.id, pending.qty || 1);
        return;
      }
      leaveAuthPage();
    },
    [showToast, leaveAuthPage, proceedBundleToCheckout, proceedProductToCheckout]
  );

  const handleAdminAuthSuccess = useCallback((signedInAdmin) => {
    setAdminUser(signedInAdmin);
  }, []);

  const handleAdminLogout = useCallback(async () => {
    await adminLogoutApi();
    setAdminUser(null);
  }, []);

  const refreshCatalogProducts = useCallback(async () => {
    try {
      const items = await fetchProducts('all');
      if (Array.isArray(items) && items.length > 0) {
        setProducts(items);
      }
    } catch {
      // Keep existing products
    }
  }, []);

  const handleLogout = useCallback(async () => {
    await logoutApi();
    setUser(null);
    if (currentPage === 'profile') {
      navigateHome('hero');
    }
    showToast('Signed out of your VELOR account.');
  }, [showToast, currentPage, navigateHome]);

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const quickViewProduct = products.find((p) => p.id === quickViewId) || null;

  return (
    <>
      <AmbientCanvas />

      {adminPortal || currentPage === 'admin' ? (
        <AdminPage
          adminUser={adminUser}
          onAdminAuthSuccess={handleAdminAuthSuccess}
          onLogout={handleAdminLogout}
          onProductsRefresh={refreshCatalogProducts}
        />
      ) : currentPage === 'auth' ? (
        <AuthPage
          initialMode={authMode}
          authConfig={authConfig}
          onBack={leaveAuthPage}
          onAuthSuccess={handleAuthSuccess}
        />
      ) : (
        <>
          {currentPage !== 'product' && currentPage !== 'checkout' && currentPage !== 'bundle' && (
            <Navbar
              currentPage={currentPage}
              products={products}
              onQuickView={openProductInNewTab}
              onNavigateHome={navigateHome}
              onOpenAllProducts={openAllProductsPage}
              cartCount={cartCount}
              user={user}
              onOpenAuth={() => openAuthPage('login')}
              onOpenAccount={openProfilePage}
              onLogout={handleLogout}
              onOpenCart={() => setCartOpen(true)}
            />
          )}

          <main className={currentPage === 'product' || currentPage === 'checkout' || currentPage === 'bundle' ? 'main-no-nav' : ''}>
            {currentPage === 'profile' ? (
              <ProfilePage
                user={user}
                onBack={() => navigateHome('hero')}
                onExploreProducts={() => openAllProductsPage('all')}
                onLogout={handleLogout}
                onUserUpdate={(updatedUser) => setUser(updatedUser)}
                onReorder={(orderItems) => {
                  if (!Array.isArray(orderItems) || orderItems.length === 0) return;
                  setCart((prev) => {
                    const next = [...prev];
                    orderItems.forEach((it) => {
                      const id = it.id || it.name;
                      const qty = Math.max(1, Number(it.qty) || 1);
                      const idx = next.findIndex((c) => c.id === id);
                      if (idx >= 0) {
                        next[idx] = { ...next[idx], qty: next[idx].qty + qty };
                      } else {
                        next.push({
                          id,
                          name: it.name,
                          price: Number(it.price) || 0,
                          qty,
                          image: it.image || '/assets/images/bottles/1.png',
                          badge: it.badge || '',
                          ...(Array.isArray(it.selectedBottles) && it.selectedBottles.length > 0
                            ? { selectedBottles: it.selectedBottles }
                            : {}),
                        });
                      }
                    });
                    return next;
                  });
                  showToast('Order items added to your bag');
                  setCartOpen(true);
                }}
              />
            ) : currentPage === 'bundle' ? (
              <BundleBuilderPage
                products={products}
                onBack={() => navigateHome('hero')}
                onAddBundleToCart={addBundleToCart}
                onBuyBundleNow={buyBundleNow}
              />
            ) : currentPage === 'product' && quickViewProduct ? (
              <ProductDetailPage
                product={quickViewProduct}
                products={products}
                cartCount={cartCount}
                user={user}
                onOpenCart={() => setCartOpen(true)}
                onOpenAccount={openProfilePage}
                onOpenAuth={() => openAuthPage('login')}
                onBack={() =>
                  returnPageRef.current?.page === 'all-products'
                    ? openAllProductsPage(returnPageRef.current.category)
                    : navigateHome('hero')
                }
                onOpenAllProducts={openAllProductsPage}
                onSelectProduct={openProductInNewTab}
                onAddToCart={addToCart}
                onBuyNow={handleBuyNow}
              />
            ) : currentPage === 'checkout' ? (
              <CheckoutPage
                user={user}
                cart={cart}
                products={products}
                isSubmitting={isCheckingOut}
                onChangeQty={changeCartQty}
                onAddMoreItem={addItemInCheckout}
                onBack={() => {
                  if (returnPageRef.current?.page === 'product' && returnPageRef.current?.productId) {
                    openProductPage(returnPageRef.current.productId);
                  } else if (returnPageRef.current?.page === 'bundle') {
                    setCurrentPage('bundle');
                    window.history.pushState({ page: 'bundle' }, '', '/bundle');
                  } else if (returnPageRef.current?.page === 'all-products') {
                    openAllProductsPage(returnPageRef.current.category);
                  } else {
                    navigateHome('hero');
                  }
                }}
                onUserUpdate={(updatedUser) => setUser(updatedUser)}
                onConfirmOrder={handleConfirmOrder}
                onContinueShopping={() => navigateHome('hero')}
                onViewOrders={openProfilePage}
              />
            ) : currentPage === 'legal' ? (
              <LegalPage
                doc={legalDoc}
                onSwitchDoc={openLegalPage}
                onBack={() => navigateHome('hero')}
              />
            ) : currentPage === 'all-products' ? (
              <AllProductsPage
                products={products}
                initialCategory={activeCategory}
                onSelectCategory={(cat) => {
                  setActiveCategory(cat);
                  const url = cat === 'all' ? '/all-products' : `/all-products?category=${cat}`;
                  window.history.replaceState({ page: 'all-products', category: cat }, '', url);
                }}
                onNavigateHome={() => navigateHome('hero')}
                onQuickView={openProductInNewTab}
                onAddToCart={addToCart}
              />
            ) : (
              <>
                <HeroSlideshow user={user} />

                {/* ── CURVED ARCH STAGE — wraps all sections below hero ── */}
                <div className="home-curve-stage">
                  <div className="home-curve-arch-top" aria-hidden="true">
                    <svg viewBox="0 0 1440 90" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M0,90 Q360,0 720,20 Q1080,40 1440,0 L1440,90 Z" fill="var(--ivory-100)" />
                      <path d="M0,90 Q360,0 720,20 Q1080,40 1440,0" fill="none" stroke="rgba(196,155,82,0.22)" strokeWidth="1.2" />
                    </svg>
                  </div>

                <WhyChooseSection />

                <GenderSection onSelectGender={handleSelectGender} />

                <SignatureCollectionSection
                  products={products}
                  onOpenAllProducts={openAllProductsPage}
                  onQuickView={openProductInNewTab}
                  onAddToCart={addToCart}
                />

                <AboutVelorSection />

                <div className="home-curved-band">
                  <svg
                    className="home-arch-svg home-arch-top"
                    viewBox="0 0 1440 72"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path d="M0,0 Q720,72 1440,0 L1440,72 L0,72 Z" fill="rgba(245, 239, 230, 0.72)" />
                    <path d="M0,0 Q720,72 1440,0" fill="none" stroke="rgba(196, 155, 82, 0.28)" strokeWidth="1.5" />
                  </svg>

                  <ReviewsSection />

                  <svg
                    className="home-arch-svg home-arch-bottom"
                    viewBox="0 0 1440 72"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path d="M0,72 Q720,0 1440,72 L1440,0 L0,0 Z" fill="rgba(245, 239, 230, 0.72)" />
                    <path d="M0,72 Q720,0 1440,72" fill="none" stroke="rgba(196, 155, 82, 0.28)" strokeWidth="1.5" />
                  </svg>
                </div>

                <SuperSaverSection onClaimDeal={claimSuperSaverDeal} />
                </div>{/* /home-curve-stage */}
              </>
            )}
          </main>

          <CartDrawer
            isOpen={cartOpen}
            cart={cart}
            isCheckingOut={isCheckingOut}
            onClose={() => setCartOpen(false)}
            onChangeQty={changeCartQty}
            onCheckout={handleCheckout}
            onExploreProducts={() => openAllProductsPage('all')}
          />

          {currentPage !== 'checkout' && (
            <Footer
              onNavigateHome={navigateHome}
              onOpenAllProducts={openAllProductsPage}
              onOpenLegal={openLegalPage}
            />
          )}
        </>
      )}
    </>
  );
}
