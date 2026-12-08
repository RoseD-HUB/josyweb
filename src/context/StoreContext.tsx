import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googlePopupResolver,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  ActivePageView,
  BespokeStage,
  CartItem,
  CategoryCode,
  CurrencyCode,
  FittingAppointment,
  FittingSessionMode,
  HomeFilterTab,
  MeasurementProfile,
  Order,
  PaymentGateway,
  PaymentPlan,
  Product,
  RtwStage,
  ShippingZone,
  SizeCode,
  StoreSettings,
} from '../types/josy';
import {
  BESPOKE_PIPELINE,
  CURRENCY_META,
  INITIAL_MEASUREMENT_PROFILES,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  RTW_PIPELINE,
} from '../data/catalog';
import {
  dispatchMilestoneNotification,
  forwardStudioInquiryToEmail,
  generateAdminTrackingCode,
  initializePaymentOnServer,
  isTrustedCheckoutUrl,
  prepareOrderOnServer,
} from '../lib/api';
import {
  ADMIN_PROTECTED_PAGES,
  CUSTOMER_PROTECTED_PAGES,
  pageToPath,
  resolvePathToRoute,
} from '../lib/routes';

const CART_STORAGE_KEY = 'josy_textile_cart_v1';
const WISHLIST_STORAGE_KEY = 'josy_textile_wishlist_v1';
const FITTINGS_STORAGE_KEY = 'josy_textile_fittings_v1';
const CURRENCY_STORAGE_KEY = 'josy_textile_currency_v1';
const REDIRECT_STORAGE_KEY = 'josy_textile_post_login_redirect_v1';
const CATEGORY_CODES: CategoryCode[] = ['01', '02', '04', '05', '06', '07', '08', '09'];

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function clampStr(val: string, max: number): string {
  return val.trim().slice(0, max);
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 80);
  return cleaned.length >= 2 ? cleaned : `id-${Date.now()}`;
}

function readStoredRedirect(): string | null {
  try {
    const val = sessionStorage.getItem(REDIRECT_STORAGE_KEY);
    if (val && val.startsWith('/')) return val;
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeStoredRedirect(path: string | null) {
  try {
    if (path && path.startsWith('/')) {
      sessionStorage.setItem(REDIRECT_STORAGE_KEY, path);
    } else {
      sessionStorage.removeItem(REDIRECT_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export interface PlaceOrderInput {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  whatsappOptIn: boolean;
  deliveryAddress: string;
  shippingZone: ShippingZone;
  paymentGateway: PaymentGateway;
  paymentPlan: PaymentPlan;
}

export interface BookFittingInput {
  mode: FittingSessionMode;
  date: string;
  timeSlot: string;
  occasion: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  cityOrLocation: string;
  notes: string;
  linkedOutfits: Array<{ id: string; name: string; sku: string; image: string }>;
}

export type WorkshopTabId = 'dashboard' | 'queue' | 'catalog';

export interface NavigateOptions {
  replace?: boolean;
  returnTo?: string;
}

interface StoreContextValue {
  // Navigation & Routing
  activePage: ActivePageView;
  currentPath: string;
  postLoginRedirect: string | null;
  setActivePage: (page: ActivePageView) => void;
  navigateToPath: (path: string, opts?: NavigateOptions) => void;
  requireCustomerAuth: (intendedPath: string) => boolean;
  workshopTab: WorkshopTabId;
  setWorkshopTab: (tab: WorkshopTabId) => void;
  activeCategoryFilter: CategoryCode | 'ALL';
  setActiveCategoryFilter: (cat: CategoryCode | 'ALL') => void;
  activeCategoryDrawer: CategoryCode | null;
  setActiveCategoryDrawer: (cat: CategoryCode | null) => void;
  activeHomeTab: HomeFilterTab;
  setActiveHomeTab: (tab: HomeFilterTab) => void;
  selectedProduct: Product | null;
  setSelectedProduct: (product: Product | null) => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isWishlistOpen: boolean;
  setIsWishlistOpen: (open: boolean) => void;
  isFittingModalOpen: boolean;
  fittingPrefillProducts: Product[];
  openFittingModal: (prefillProducts?: Product[]) => void;
  closeFittingModal: () => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  isSizingPolicyOpen: boolean;
  setIsSizingPolicyOpen: (open: boolean) => void;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  authModalMode: 'signup' | 'signin';
  openAuthModal: (mode?: 'signup' | 'signin') => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Auth
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signUpWithEmail: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<{ user: User | null; error?: string }>;
  signInWithEmail: (
    email: string,
    password: string
  ) => Promise<{ user: User | null; error?: string }>;
  requestPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  signInWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;

  // Currency
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;

  // Data
  products: Product[];
  settings: StoreSettings;
  cart: CartItem[];
  wishlistIds: string[];
  fittingAppointments: FittingAppointment[];
  measurementProfiles: MeasurementProfile[];
  orders: Order[];
  isSyncingCloud: boolean;

  // Cart Actions
  addToCart: (item: Omit<CartItem, 'id'>) => void;
  updateCartQuantity: (itemId: string, delta: number) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;

  // Wishlist, Fittings & Profiles
  toggleWishlist: (productId: string) => Promise<void>;
  clearWishlist: () => void;
  bookFittingAppointment: (input: BookFittingInput) => Promise<FittingAppointment>;
  saveMeasurementProfile: (
    profile: Omit<MeasurementProfile, 'id' | 'updatedAt'>,
    existingId?: string
  ) => Promise<MeasurementProfile | null>;
  deleteMeasurementProfile: (profileId: string) => Promise<void>;

  // Orders & Checkout
  placeOrder: (input: PlaceOrderInput) => Promise<Order | null>;
  settleBespokeBalance: (orderId: string) => Promise<void>;
  toggleOrderWhatsapp: (orderId: string, optIn: boolean) => Promise<void>;

  // Admin & Tailor Workshop Actions
  advanceOrderStage: (orderId: string, track: 'RTW' | 'BESPOKE') => Promise<void>;
  updateProductStock: (productId: string, size: SizeCode, count: number) => Promise<void>;
  createProduct: (product: Omit<Product, 'id'>) => Promise<void>;
  updateStoreSettings: (patch: Partial<StoreSettings>) => Promise<void>;
  seedInitialCatalogToCloud: () => Promise<void>;

  // Newsletter & Contact
  subscribeNewsletter: (email: string) => Promise<boolean>;
  submitContactInquiry: (data: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }) => Promise<boolean>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const initialRoute = useMemo(
    () =>
      resolvePathToRoute(typeof window !== 'undefined' ? window.location.pathname : '/'),
    []
  );

  const [activePage, setActivePageState] = useState<ActivePageView>(initialRoute.page);
  const [currentPath, setCurrentPath] = useState<string>(initialRoute.canonicalPath);
  const [postLoginRedirect, setPostLoginRedirectState] = useState<string | null>(() =>
    readStoredRedirect()
  );
  const [workshopTab, setWorkshopTab] = useState<WorkshopTabId>('dashboard');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<CategoryCode | 'ALL'>(
    initialRoute.categoryFilter ?? 'ALL'
  );
  const [activeCategoryDrawer, setActiveCategoryDrawer] = useState<CategoryCode | null>(null);
  const [activeHomeTab, setActiveHomeTab] = useState<HomeFilterTab>(
    initialRoute.homeTab ?? 'All'
  );
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isFittingModalOpen, setIsFittingModalOpen] = useState(false);
  const [fittingPrefillProducts, setFittingPrefillProducts] = useState<Product[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSizingPolicyOpen, setIsSizingPolicyOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signup' | 'signin'>('signup');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Auth State
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdminDoc, setIsAdminDoc] = useState(false);

  // Store Data State
  const [currency, setCurrencyState] = useState<CurrencyCode>(() => {
    try {
      const saved = localStorage.getItem(CURRENCY_STORAGE_KEY) as CurrencyCode | null;
      if (saved && ['NGN', 'USD', 'GBP', 'EUR'].includes(saved)) return saved;
    } catch {
      // ignore
    }
    return 'NGN';
  });

  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [settings, setSettings] = useState<StoreSettings>({
    bespokeCapacityOpen: true,
    splitDepositEnabled: true,
    bespokeLeadWindow: '10–14 business days',
  });
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (raw) return JSON.parse(raw) as CartItem[];
    } catch {
      // ignore
    }
    return [];
  });
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.map(String).slice(0, 50);
      }
    } catch {
      // ignore
    }
    return [];
  });
  const [fittingAppointments, setFittingAppointments] = useState<FittingAppointment[]>(() => {
    try {
      const raw = localStorage.getItem(FITTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed as FittingAppointment[];
      }
    } catch {
      // ignore
    }
    return [];
  });
  const [measurementProfiles, setMeasurementProfiles] = useState<MeasurementProfile[]>(
    INITIAL_MEASUREMENT_PROFILES
  );
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);

  const isAdmin = useMemo(() => {
    if (!user) return false;
    if (user.emailVerified && user.email === BOOTSTRAPPED_ADMIN_EMAIL) return true;
    return isAdminDoc;
  }, [user, isAdminDoc]);

  const setPostLoginRedirect = useCallback((path: string | null) => {
    setPostLoginRedirectState(path);
    writeStoredRedirect(path);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3600);
  }, []);

  const openAuthModal = useCallback((mode: 'signup' | 'signin' = 'signup') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  }, []);

  const openFittingModal = useCallback((prefillProducts?: Product[]) => {
    setFittingPrefillProducts(prefillProducts ? prefillProducts.slice(0, 12) : []);
    setIsFittingModalOpen(true);
  }, []);

  const closeFittingModal = useCallback(() => {
    setIsFittingModalOpen(false);
  }, []);

  const applyBrowserHistory = useCallback((targetPath: string, replace = false) => {
    if (typeof window === 'undefined') return;
    if (window.location.pathname !== targetPath) {
      if (replace) {
        window.history.replaceState({}, '', targetPath);
      } else {
        window.history.pushState({}, '', targetPath);
      }
    }
    setCurrentPath(targetPath);
  }, []);

  const navigateToPath = useCallback(
    (path: string, opts?: NavigateOptions) => {
      const resolved = resolvePathToRoute(path);

      if (opts?.returnTo) {
        setPostLoginRedirect(opts.returnTo);
      }

      if (authReady && !user && CUSTOMER_PROTECTED_PAGES.has(resolved.page)) {
        setPostLoginRedirect(resolved.canonicalPath);
        applyBrowserHistory('/login', opts?.replace);
        setActivePageState('login');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (authReady && !user && ADMIN_PROTECTED_PAGES.has(resolved.page)) {
        applyBrowserHistory('/admin/login', opts?.replace);
        setActivePageState('admin-login');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (resolved.categoryFilter !== undefined) {
        setActiveCategoryFilter(resolved.categoryFilter);
      }
      if (resolved.homeTab !== undefined) {
        setActiveHomeTab(resolved.homeTab);
      }

      applyBrowserHistory(resolved.canonicalPath, opts?.replace);
      setActivePageState(resolved.page);

      if (resolved.scrollToCatalog) {
        window.setTimeout(() => {
          const el = document.getElementById('new-arrivals-catalog');
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 60);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [authReady, user, applyBrowserHistory, setPostLoginRedirect]
  );

  const setActivePage = useCallback(
    (page: ActivePageView) => {
      navigateToPath(pageToPath(page));
    },
    [navigateToPath]
  );

  const requireCustomerAuth = useCallback(
    (intendedPath: string): boolean => {
      if (user) return true;
      setPostLoginRedirect(intendedPath);
      applyBrowserHistory('/login', false);
      setActivePageState('login');
      showToast('Please sign in or create an account to continue.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return false;
    },
    [user, setPostLoginRedirect, applyBrowserHistory, showToast]
  );

  // Sync browser back / forward navigation
  useEffect(() => {
    const onPopState = () => {
      const resolved = resolvePathToRoute(window.location.pathname);
      setCurrentPath(resolved.canonicalPath);
      setActivePageState(resolved.page);
      if (resolved.categoryFilter !== undefined) {
        setActiveCategoryFilter(resolved.categoryFilter);
      }
      if (resolved.homeTab !== undefined) {
        setActiveHomeTab(resolved.homeTab);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Route Guard & Automatic Post-Login Redirect
  useEffect(() => {
    if (!authReady) return;

    if (!user && CUSTOMER_PROTECTED_PAGES.has(activePage)) {
      const intended =
        currentPath && currentPath !== '/login' && currentPath !== '/signup'
          ? currentPath
          : pageToPath(activePage);
      setPostLoginRedirect(intended);
      applyBrowserHistory('/login', true);
      setActivePageState('login');
      return;
    }

    if (!user && ADMIN_PROTECTED_PAGES.has(activePage)) {
      applyBrowserHistory('/admin/login', true);
      setActivePageState('admin-login');
      return;
    }

    if (user && (activePage === 'login' || activePage === 'signup')) {
      const target = postLoginRedirect || '/profile';
      setPostLoginRedirect(null);
      const resolved = resolvePathToRoute(target);
      applyBrowserHistory(resolved.canonicalPath, true);
      setActivePageState(resolved.page);
      return;
    }

    if (isAdmin && activePage === 'admin-login') {
      applyBrowserHistory('/admin', true);
      setActivePageState('workshop');
    }
  }, [
    authReady,
    user,
    isAdmin,
    activePage,
    currentPath,
    postLoginRedirect,
    applyBrowserHistory,
    setPostLoginRedirect,
  ]);

  const setCurrency = (c: CurrencyCode) => {
    setCurrencyState(c);
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, c);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  // 1. Auth Listener & User Document Bootstrap (Open Customer Registration + Admin Detection)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setIsAdminDoc(false);

      if (!firebaseUser) {
        setAuthReady(true);
        return;
      }

      try {
        const userRef = doc(db, 'users', firebaseUser.uid);
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          await setDoc(userRef, {
            uid: firebaseUser.uid,
            displayName: clampStr(firebaseUser.displayName || 'Josy Customer', 120),
            email: clampStr(firebaseUser.email || 'customer@josytextile.com', 180),
            wishlistIds: [],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
        if (adminSnap.exists()) {
          setIsAdminDoc(true);
        }
      } catch (err) {
        console.warn('User profile bootstrap note:', err);
      }

      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // 2. Public Real-Time Storefront Products & Settings Sync (No auth required)
  useEffect(() => {
    const qProducts = query(
      collection(db, 'products'),
      where('categoryCode', 'in', CATEGORY_CODES)
    );
    const unsubProducts = onSnapshot(
      qProducts,
      (snapshot) => {
        if (!snapshot.empty) {
          const cloudProducts: Product[] = snapshot.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              sku: String(data.sku || ''),
              name: String(data.name || ''),
              categoryCode: data.categoryCode as CategoryCode,
              categoryName: String(data.categoryName || ''),
              fulfillmentMode: data.fulfillmentMode,
              priceNGN: Number(data.priceNGN || 0),
              bespokeSurchargeNGN: Number(data.bespokeSurchargeNGN || 0),
              image: String(data.image || ''),
              secondaryImage: String(data.secondaryImage || ''),
              description: String(data.description || ''),
              craftDetails: Array.isArray(data.craftDetails) ? data.craftDetails : [],
              swatches: Array.isArray(data.swatches) ? data.swatches : [],
              cutOptions: Array.isArray(data.cutOptions) ? data.cutOptions : [],
              stockBySize: data.stockBySize,
              modelNote: String(data.modelNote || ''),
              isSpotlight: Boolean(data.isSpotlight),
              isNewArrival: Boolean(data.isNewArrival),
              soldOutOverride: Boolean(data.soldOutOverride),
              filterGroups: Array.isArray(data.filterGroups) ? data.filterGroups : ['All'],
            };
          });
          const initialById = new Map(INITIAL_PRODUCTS.map((p) => [p.id, p]));
          const activeCloudProducts = cloudProducts
            .filter(
              (p) =>
                p.categoryCode !== '03' &&
                (p.categoryCode !== '05' || initialById.has(p.id)) &&
                (p.categoryCode !== '06' || initialById.has(p.id)) &&
                (p.categoryCode !== '07' || initialById.has(p.id)) &&
                (p.categoryCode !== '08' || initialById.has(p.id))
            )
            .map((p) => {
              const seed = initialById.get(p.id);
              if (
                seed &&
                (seed.categoryCode === '05' ||
                  seed.categoryCode === '06' ||
                  seed.categoryCode === '07' ||
                  seed.categoryCode === '08')
              ) {
                return { ...seed, stockBySize: p.stockBySize };
              }
              return p;
            });
          const cloudIds = new Set(activeCloudProducts.map((p) => p.id));
          const mergedProducts: Product[] = [
            ...INITIAL_PRODUCTS.filter((p) => !cloudIds.has(p.id)),
            ...activeCloudProducts,
          ];
          setProducts(mergedProducts);
        }
      },
      (error) => {
        console.warn('Products snapshot fallback to seed catalog:', error.message);
      }
    );

    const unsubSettings = onSnapshot(
      doc(db, 'settings', 'store'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setSettings({
            bespokeCapacityOpen: Boolean(d.bespokeCapacityOpen),
            splitDepositEnabled: Boolean(d.splitDepositEnabled),
            bespokeLeadWindow: String(d.bespokeLeadWindow || '10–14 business days'),
          });
        }
      },
      (error) => {
        console.warn('Settings snapshot fallback:', error.message);
      }
    );

    return () => {
      unsubProducts();
      unsubSettings();
    };
  }, []);

  // Persist Saved Looks & Fitting Appointments locally
  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore storage errors
    }
  }, [wishlistIds]);

  useEffect(() => {
    try {
      localStorage.setItem(FITTINGS_STORAGE_KEY, JSON.stringify(fittingAppointments));
    } catch {
      // ignore storage errors
    }
  }, [fittingAppointments]);

  // 3. Authenticated Real-Time Listeners (User Wishlist, Measurement Profiles, Orders)
  useEffect(() => {
    if (!authReady || !user) {
      setMeasurementProfiles([]);
      setOrders([]);
      return;
    }

    setIsSyncingCloud(true);

    const unsubUser = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          if (Array.isArray(d.wishlistIds) && d.wishlistIds.length > 0) {
            const cloudList = d.wishlistIds.map(String);
            setWishlistIds((prev) => Array.from(new Set([...prev, ...cloudList])).slice(0, 50));
          }
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
      }
    );

    const profilesPath = `users/${user.uid}/measurementProfiles`;
    const qProfiles = query(
      collection(db, profilesPath),
      where('ownerId', '==', user.uid)
    );
    const unsubProfiles = onSnapshot(
      qProfiles,
      (snap) => {
        if (snap.empty) {
          setMeasurementProfiles([]);
        } else {
          const list: MeasurementProfile[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              name: String(data.name || ''),
              unit: data.unit === 'cm' ? 'cm' : 'in',
              measurements: data.measurements,
              notes: String(data.notes || ''),
              updatedAt: timestampToIso(data.updatedAt).slice(0, 10),
            };
          });
          setMeasurementProfiles(list);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, profilesPath);
      }
    );

    const isBootstrapped =
      Boolean(user.emailVerified) && user.email === BOOTSTRAPPED_ADMIN_EMAIL;
    const ordersQuery = isBootstrapped
      ? query(collection(db, 'orders'))
      : query(collection(db, 'orders'), where('customerUid', '==', user.uid));

    const unsubOrders = onSnapshot(
      ordersQuery,
      (snap) => {
        const cloudOrders: Order[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              createdAt: timestampToIso(data.createdAt),
              targetCompletionDate: String(data.targetCompletionDate || ''),
              customerName: String(data.customerName || ''),
              customerEmail: String(data.customerEmail || ''),
              customerPhone: String(data.customerPhone || ''),
              whatsappOptIn: Boolean(data.whatsappOptIn),
              deliveryAddress: String(data.deliveryAddress || ''),
              shippingZone: data.shippingZone,
              currency: data.currency as CurrencyCode,
              paymentGateway: data.paymentGateway as PaymentGateway,
              paymentPlan: data.paymentPlan as PaymentPlan,
              rtwItems: Array.isArray(data.rtwItems) ? data.rtwItems : [],
              bespokeItems: Array.isArray(data.bespokeItems) ? data.bespokeItems : [],
              subtotalNGN: Number(data.subtotalNGN || 0),
              shippingNGN: Number(data.shippingNGN || 0),
              totalNGN: Number(data.totalNGN || 0),
              amountPaidNGN: Number(data.amountPaidNGN || 0),
              balanceDueNGN: Number(data.balanceDueNGN || 0),
              balanceSettled: Boolean(data.balanceSettled),
              rtwStage:
                data.rtwStage && data.rtwStage !== 'NONE'
                  ? (data.rtwStage as RtwStage)
                  : undefined,
              rtwTrackingCode: data.rtwTrackingCode ? String(data.rtwTrackingCode) : undefined,
              bespokeStage:
                data.bespokeStage && data.bespokeStage !== 'NONE'
                  ? (data.bespokeStage as BespokeStage)
                  : undefined,
              bespokeTrackingCode: data.bespokeTrackingCode
                ? String(data.bespokeTrackingCode)
                : undefined,
              notifications: Array.isArray(data.notifications) ? data.notifications : [],
            };
          })
          .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

        setOrders(cloudOrders);
        setIsSyncingCloud(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      }
    );

    return () => {
      unsubUser();
      unsubProfiles();
      unsubOrders();
    };
  }, [authReady, user]);

  // Auth Actions
  const formatFirebaseAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/email-already-in-use') {
      return 'An account with this email already exists. Switch to Sign In instead.';
    }
    if (code === 'auth/invalid-email') {
      return 'Please enter a valid email address.';
    }
    if (code === 'auth/weak-password') {
      return 'Password is too weak. Please use at least 6 characters.';
    }
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      return 'Invalid email or password. Please check your credentials and try again.';
    }
    if (code === 'auth/operation-not-allowed') {
      return 'Email & Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password).';
    }
    if (code === 'auth/too-many-requests') {
      return 'Too many attempts. Please wait a moment and try again.';
    }
    return 'Authentication could not be completed. Please try again.';
  };

  const signUpWithEmail = async (
    fullName: string,
    email: string,
    password: string
  ): Promise<{ user: User | null; error?: string }> => {
    try {
      const cleanName = clampStr(fullName, 120) || 'Josy Customer';
      const cleanEmail = clampStr(email, 180).toLowerCase();
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      await updateProfile(cred.user, { displayName: cleanName });

      try {
        await setDoc(doc(db, 'users', cred.user.uid), {
          uid: cred.user.uid,
          displayName: cleanName,
          email: cleanEmail,
          wishlistIds: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (docErr) {
        console.warn('Initial customer profile bootstrap note:', docErr);
      }

      showToast(`Welcome to Josy Textile, ${cleanName}`);
      return { user: cred.user };
    } catch (err) {
      return { user: null, error: formatFirebaseAuthError(err) };
    }
  };

  const signInWithEmail = async (
    email: string,
    password: string
  ): Promise<{ user: User | null; error?: string }> => {
    try {
      const cred = await signInWithEmailAndPassword(
        auth,
        clampStr(email, 180).toLowerCase(),
        password
      );
      showToast(`Signed in as ${cred.user.displayName || cred.user.email}`);
      return { user: cred.user };
    } catch (err) {
      return { user: null, error: formatFirebaseAuthError(err) };
    }
  };

  const requestPasswordReset = async (
    email: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const cleanEmail = clampStr(email, 180).toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      showToast('Password reset link sent to your email.');
      return { ok: true };
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/user-not-found') {
        // Avoid revealing whether an email is registered
        return { ok: true };
      }
      return { ok: false, error: formatFirebaseAuthError(err) };
    }
  };

  const signInWithGoogle = async (): Promise<User | null> => {
    try {
      const result = await signInWithPopup(auth, googleProvider, googlePopupResolver);
      showToast(`Signed in as ${result.user.displayName || result.user.email}`);
      return result.user;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled';
      if (!msg.includes('popup-closed-by-user')) {
        showToast('Unable to complete Google sign-in. Please allow popups and retry.');
      }
      return null;
    }
  };

  const signOutUser = async () => {
    setPostLoginRedirect(null);
    const shouldReturnHome =
      CUSTOMER_PROTECTED_PAGES.has(activePage) || ADMIN_PROTECTED_PAGES.has(activePage);
    await signOut(auth);
    if (shouldReturnHome) {
      applyBrowserHistory('/', true);
      setActivePageState('home');
    }
    showToast('Signed out of Josy Textile');
  };

  // Cart Actions (Accessible to unauthenticated guests)
  const addToCart = (item: Omit<CartItem, 'id'>) => {
    setCart((prev) => {
      if (item.selectedMode === 'RTW') {
        const idx = prev.findIndex(
          (i) =>
            i.productId === item.productId &&
            i.selectedMode === 'RTW' &&
            i.size === item.size &&
            i.swatch.id === item.swatch.id &&
            i.cutOption === item.cutOption
        );
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + item.quantity };
          return updated;
        }
      }
      return [
        ...prev,
        { ...item, id: `ci-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
      ];
    });
    setIsCartOpen(true);
    showToast(
      item.selectedMode === 'BESPOKE'
        ? `Added Custom-Tailored ${item.name} to Bag`
        : `Added ${item.name} (${item.size}) to Bag`
    );
  };

  const updateCartQuantity = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === itemId ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== itemId));
  };

  const clearCart = () => setCart([]);

  // Wishlist (Local session curation for shoppers; cloud sync for admin)
  const toggleWishlist = async (productId: string) => {
    const next = wishlistIds.includes(productId)
      ? wishlistIds.filter((id) => id !== productId)
      : [...wishlistIds, productId].slice(0, 50);

    setWishlistIds(next);

    if (user && isAdmin) {
      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          wishlistIds: next,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    }
    showToast(
      next.includes(productId) ? 'Saved look to your Event Shortlist' : 'Removed look from Saved Looks'
    );
  };

  const clearWishlist = () => {
    setWishlistIds([]);
    showToast('Cleared Saved Looks shortlist');
  };

  // Fitting & Virtual Measurement Appointment Booking
  const bookFittingAppointment = async (input: BookFittingInput): Promise<FittingAppointment> => {
    const bookingCode = `JT-FIT-${Math.floor(1000 + Math.random() * 9000)}`;
    const bookingId = sanitizeId(`fit-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`);
    const cleanName = clampStr(input.clientName, 120);
    const cleanEmail = clampStr(input.clientEmail || 'guest@josytextile.com', 180);
    const cleanPhone = clampStr(input.clientPhone, 40);
    const cleanCity = clampStr(input.cityOrLocation, 120);
    const cleanOccasion = clampStr(input.occasion, 80);
    const cleanNotes = clampStr(input.notes || '', 600);
    const modeLabel =
      input.mode === 'IN_STUDIO'
        ? 'In-Person Studio Fitting (Isoko Road, Ughelli)'
        : 'Virtual Video Measurement Session';

    const linkedLines =
      input.linkedOutfits.length > 0
        ? `\nInterested Outfits:\n${input.linkedOutfits
            .map((item, idx) => `${idx + 1}. ${item.name} (${item.sku})`)
            .join('\n')}`
        : '';

    const subject = clampStr(
      `Fitting Booking ${bookingCode}: ${modeLabel} — ${input.date} (${input.timeSlot})`,
      160
    );
    const message = clampStr(
      [
        `Booking Reference: ${bookingCode}`,
        `Session Type: ${modeLabel}`,
        `Date & Time: ${input.date} at ${input.timeSlot} WAT`,
        `Occasion / Line: ${cleanOccasion}`,
        `Client: ${cleanName}`,
        `Phone / WhatsApp: ${cleanPhone}`,
        `Location: ${cleanCity}`,
        linkedLines,
        cleanNotes ? `\nNotes: ${cleanNotes}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
      2000
    );

    let syncedToCloud = false;

    if (user) {
      const inqId = sanitizeId(`fit-${user.uid}-${Date.now().toString().slice(-5)}`);
      const path = `contactInquiries/${inqId}`;
      try {
        await setDoc(doc(db, 'contactInquiries', inqId), {
          uid: user.uid,
          name: cleanName.length >= 2 ? cleanName : 'Josy Client',
          email: cleanEmail.includes('@') ? cleanEmail : user.email || 'client@josytextile.com',
          subject: subject.length >= 2 ? subject : `Fitting Booking ${bookingCode}`,
          message: message.length >= 5 ? message : `Fitting request ${bookingCode}`,
          createdAt: serverTimestamp(),
        });
        syncedToCloud = true;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    }

    void forwardStudioInquiryToEmail({
      name: cleanName,
      email: cleanEmail,
      subject,
      message,
    });

    const record: FittingAppointment = {
      id: bookingId,
      bookingCode,
      mode: input.mode,
      date: input.date,
      timeSlot: input.timeSlot,
      occasion: cleanOccasion,
      clientName: cleanName,
      clientEmail: cleanEmail,
      clientPhone: cleanPhone,
      cityOrLocation: cleanCity,
      notes: cleanNotes,
      linkedOutfits: input.linkedOutfits.slice(0, 12),
      createdAt: new Date().toISOString(),
      syncedToCloud,
    };

    setFittingAppointments((prev) => [record, ...prev].slice(0, 20));
    showToast(`Fitting session ${bookingCode} scheduled for ${input.date}`);
    return record;
  };

  // Measurement Profiles (Customers can create new profiles; only Studio Admins can edit or delete)
  const saveMeasurementProfile = async (
    profile: Omit<MeasurementProfile, 'id' | 'updatedAt'>,
    existingId?: string
  ): Promise<MeasurementProfile | null> => {
    if (!user) {
      requireCustomerAuth('/bespoke');
      return null;
    }

    if (existingId && !isAdmin) {
      showToast('Editing saved records is restricted to Studio Administrators.');
      return null;
    }

    const profileId = sanitizeId(existingId || `prof-${Date.now()}`);
    const cleanName = clampStr(profile.name || 'Custom Fit Profile', 80);
    const cleanNotes = clampStr(profile.notes || '', 500);
    const path = `users/${user.uid}/measurementProfiles/${profileId}`;

    try {
      const parentRef = doc(db, 'users', user.uid);
      const parentSnap = await getDoc(parentRef);
      if (!parentSnap.exists()) {
        await setDoc(parentRef, {
          uid: user.uid,
          displayName: clampStr(user.displayName || 'Josy Customer', 120),
          email: clampStr(user.email || 'customer@josytextile.com', 180),
          wishlistIds: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const ref = doc(db, `users/${user.uid}/measurementProfiles`, profileId);
      const existingSnap = await getDoc(ref);

      if (existingSnap.exists()) {
        if (!isAdmin) {
          showToast('Editing saved records is restricted to Studio Administrators.');
          return null;
        }
        await updateDoc(ref, {
          name: cleanName,
          unit: profile.unit,
          measurements: profile.measurements,
          notes: cleanNotes,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          id: profileId,
          ownerId: user.uid,
          name: cleanName,
          unit: profile.unit,
          measurements: profile.measurements,
          notes: cleanNotes,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const saved: MeasurementProfile = {
        id: profileId,
        name: cleanName,
        unit: profile.unit,
        measurements: profile.measurements,
        notes: cleanNotes,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      showToast(`Saved measurement profile "${cleanName}"`);
      return saved;
    } catch (err) {
      handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
    }
  };

  const deleteMeasurementProfile = async (profileId: string) => {
    if (!user || !isAdmin) {
      showToast('Deleting records is restricted to Studio Administrators.');
      return;
    }
    const path = `users/${user.uid}/measurementProfiles/${profileId}`;
    try {
      await deleteDoc(doc(db, `users/${user.uid}/measurementProfiles`, profileId));
      showToast('Deleted measurement profile');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  // Place Order (Customer-Protected)
  const placeOrder = async (input: PlaceOrderInput): Promise<Order | null> => {
    if (!user) {
      requireCustomerAuth('/checkout');
      return null;
    }
    const activeUser = user;

    const rtwItems = cart.filter((i) => i.selectedMode === 'RTW');
    const bespokeItems = cart.filter((i) => i.selectedMode === 'BESPOKE');
    if (rtwItems.length + bespokeItems.length === 0) return null;

    const prepared = await prepareOrderOnServer({
      shippingZoneId: input.shippingZone.id,
      currency,
      paymentPlan: input.paymentPlan,
      paymentGateway: input.paymentGateway,
      splitDepositEnabled: settings.splitDepositEnabled,
      items: cart.map((item) => ({
        selectedMode: item.selectedMode,
        unitPriceNGN: item.unitPriceNGN,
        quantity: item.quantity,
      })),
    });

    const rtwSubtotal = rtwItems.reduce((sum, i) => sum + i.unitPriceNGN * i.quantity, 0);
    const bespokeSubtotal = bespokeItems.reduce((sum, i) => sum + i.unitPriceNGN * i.quantity, 0);
    const fallbackSubtotalNGN = Math.round(rtwSubtotal + bespokeSubtotal);
    const fallbackShippingNGN = Math.round(input.shippingZone.rateNGN);
    const fallbackTotalNGN = fallbackSubtotalNGN + fallbackShippingNGN;

    const useSplit =
      (prepared?.paymentPlan || input.paymentPlan) === 'SPLIT_DEPOSIT_60_40' &&
      bespokeItems.length > 0 &&
      settings.splitDepositEnabled;

    const subtotalNGN = prepared?.subtotalNGN ?? fallbackSubtotalNGN;
    const shippingNGN = prepared?.shippingNGN ?? fallbackShippingNGN;
    const totalNGN = prepared?.totalNGN ?? fallbackTotalNGN;
    const isPaymentPending =
      prepared?.paymentMode === 'pending' ||
      input.paymentGateway.toLowerCase().includes('pending');

    const amountPaidNGN = prepared
      ? prepared.amountPaidNGN
      : isPaymentPending
        ? 0
        : rtwSubtotal +
          (useSplit ? Math.round(bespokeSubtotal * 0.6) : bespokeSubtotal) +
          shippingNGN;
    const balanceDueNGN = prepared ? prepared.balanceDueNGN : totalNGN - amountPaidNGN;
    const balanceSettled = prepared ? prepared.balanceSettled : balanceDueNGN === 0;
    const paymentGatewayLabel = prepared?.paymentGatewayLabel || input.paymentGateway;

    const orderId = prepared?.orderId || `JT-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const fallbackTargetDate = new Date();
    fallbackTargetDate.setDate(fallbackTargetDate.getDate() + (bespokeItems.length > 0 ? 12 : 3));
    const targetCompletionDate =
      prepared?.targetCompletionDate || fallbackTargetDate.toISOString().slice(0, 10);
    const nowDisplay = new Date().toISOString().replace('T', ' ').slice(0, 16);

    const initialNotifications: Order['notifications'] = [
      {
        timestamp: nowDisplay,
        stage: bespokeItems.length > 0 ? 'Measurements Confirmed' : 'Order Confirmed',
        channel: input.whatsappOptIn ? 'Email & WhatsApp' : 'Email',
        message: isPaymentPending
          ? `Order ${orderId} reserved with payment pending studio confirmation. Our Isoko Road team will confirm payment via WhatsApp (07032802844) or email.`
          : useSplit
            ? `Order ${orderId} confirmed via ${paymentGatewayLabel}. 60% luxury production deposit received; 40% balance due upon Quality Control.`
            : `Order ${orderId} confirmed in full via ${paymentGatewayLabel}.`,
      },
    ];

    const cleanBespokeItems = bespokeItems.map((item) => {
      if (
        item.bespokeSpec?.referencePhotoDataUrl &&
        item.bespokeSpec.referencePhotoDataUrl.length > 180000
      ) {
        return {
          ...item,
          bespokeSpec: {
            ...item.bespokeSpec,
            referencePhotoDataUrl: undefined,
          },
        };
      }
      return item;
    });

    const docPayload = {
      id: orderId,
      customerUid: activeUser.uid,
      customerName: clampStr(input.customerName, 120),
      customerEmail: clampStr(input.customerEmail, 180),
      customerPhone: clampStr(input.customerPhone, 40),
      whatsappOptIn: Boolean(input.whatsappOptIn),
      deliveryAddress: clampStr(input.deliveryAddress, 300),
      shippingZone: input.shippingZone,
      currency,
      paymentGateway: clampStr(paymentGatewayLabel, 80),
      paymentPlan: useSplit ? 'SPLIT_DEPOSIT_60_40' : 'FULL_UPFRONT',
      rtwItems,
      bespokeItems: cleanBespokeItems,
      subtotalNGN,
      shippingNGN,
      totalNGN,
      amountPaidNGN,
      balanceDueNGN,
      balanceSettled,
      rtwStage: rtwItems.length > 0 ? 'Order Confirmed' : 'NONE',
      rtwTrackingCode: '',
      bespokeStage: bespokeItems.length > 0 ? 'Measurements Confirmed' : 'NONE',
      bespokeTrackingCode: '',
      targetCompletionDate,
      notifications: initialNotifications,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const path = `orders/${orderId}`;
    try {
      await setDoc(doc(db, 'orders', orderId), docPayload);

      if (rtwItems.length > 0) {
        setProducts((prev) =>
          prev.map((prod) => {
            const matched = rtwItems.filter((i) => i.productId === prod.id && i.size);
            if (matched.length === 0) return prod;
            const nextStock = { ...prod.stockBySize };
            matched.forEach((m) => {
              if (m.size) {
                nextStock[m.size] = Math.max(0, (nextStock[m.size] || 0) - m.quantity);
              }
            });
            return { ...prod, stockBySize: nextStock };
          })
        );
      }

      clearCart();
      setIsCartOpen(false);
      navigateToPath('/orders');

      const amountMajor =
        Math.round((amountPaidNGN || totalNGN) * CURRENCY_META[currency].rateFromNGN * 100) / 100;
      const paymentInit = await initializePaymentOnServer({
        orderId,
        gateway: paymentGatewayLabel,
        currency,
        amountMajor,
        customerName: docPayload.customerName,
        customerEmail: docPayload.customerEmail,
      });

      void dispatchMilestoneNotification({
        orderId,
        stage: initialNotifications[0].stage,
        message: initialNotifications[0].message,
        recipientEmail: docPayload.customerEmail,
        recipientPhone: docPayload.customerPhone,
        whatsappOptIn: docPayload.whatsappOptIn,
      });

      if (paymentInit?.mode === 'live' && isTrustedCheckoutUrl(paymentInit.authorizationUrl)) {
        showToast(`Order ${orderId} saved — redirecting to secure ${paymentInit.gateway} checkout`);
        window.location.assign(paymentInit.authorizationUrl);
      } else if (isPaymentPending || paymentInit?.mode === 'pending') {
        showToast(`Order ${orderId} submitted (payment pending studio confirmation)`);
      } else {
        showToast(`Order ${orderId} confirmed — live production tracker ready`);
      }

      return {
        ...docPayload,
        createdAt: new Date().toISOString(),
        rtwStage: rtwItems.length > 0 ? 'Order Confirmed' : undefined,
        bespokeStage: bespokeItems.length > 0 ? 'Measurements Confirmed' : undefined,
      } as Order;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  // Settle Remaining 40% Balance (Admin-confirmed record update only)
  const settleBespokeBalance = async (orderId: string) => {
    if (!isAdmin) {
      showToast(
        'Order payment updates are confirmed by Studio Administrators. Contact 07032802844 or josephwingie@gmail.com.'
      );
      return;
    }
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.balanceSettled) return;

    const nowDisplay = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const updatedNotifs = [
      ...target.notifications,
      {
        timestamp: nowDisplay,
        stage: 'Balance Settled (40%)',
        channel: target.whatsappOptIn ? ('Email & WhatsApp' as const) : ('Email' as const),
        message:
          'Remaining 40% luxury balance settled upon Quality Control. Cleared for dispatch.',
      },
    ].slice(-30);

    const path = `orders/${orderId}`;
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        balanceSettled: true,
        balanceDueNGN: 0,
        amountPaidNGN: target.totalNGN,
        notifications: updatedNotifs,
        updatedAt: serverTimestamp(),
      });
      showToast(`40% Balance settled for ${orderId} — cleared for dispatch`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const toggleOrderWhatsapp = async (orderId: string, optIn: boolean) => {
    if (!isAdmin) {
      showToast('Editing existing order records is restricted to Studio Administrators.');
      return;
    }
    const path = `orders/${orderId}`;
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        whatsappOptIn: optIn,
        updatedAt: serverTimestamp(),
      });
      showToast(optIn ? 'WhatsApp milestone alerts enabled' : 'WhatsApp alerts paused');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // Admin: Advance RTW or Luxury Pipeline
  const advanceOrderStage = async (orderId: string, track: 'RTW' | 'BESPOKE') => {
    if (!isAdmin) {
      showToast('Only Studio Administrators can update production stages.');
      return;
    }
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;

    const nowDisplay = new Date().toISOString().replace('T', ' ').slice(0, 16);
    let nextRtw = target.rtwStage;
    let nextBespoke = target.bespokeStage;
    let nextRtwCode = target.rtwTrackingCode || '';
    let nextBespokeCode = target.bespokeTrackingCode || '';
    let stageLabel = '';
    let msg = '';

    if (track === 'RTW' && target.rtwStage) {
      const idx = RTW_PIPELINE.indexOf(target.rtwStage);
      if (idx < 0 || idx >= RTW_PIPELINE.length - 1) return;
      nextRtw = RTW_PIPELINE[idx + 1];
      stageLabel = nextRtw || '';
      if (nextRtw === 'Dispatched' && !nextRtwCode) {
        const generated = await generateAdminTrackingCode({
          shippingZoneId: target.shippingZone.id,
          track: 'RTW',
        });
        nextRtwCode =
          generated?.trackingCode || `JT-TRK-${Math.floor(100000 + Math.random() * 900000)}`;
      }
      msg =
        nextRtw === 'Dispatched'
          ? `RTW package dispatched via ${target.shippingZone.carrier} (Tracking: ${nextRtwCode}).`
          : `RTW fulfillment status advanced to ${nextRtw}.`;
    } else if (track === 'BESPOKE' && target.bespokeStage) {
      const idx = BESPOKE_PIPELINE.indexOf(target.bespokeStage);
      if (idx < 0 || idx >= BESPOKE_PIPELINE.length - 1) return;
      nextBespoke = BESPOKE_PIPELINE[idx + 1];
      stageLabel = nextBespoke || '';
      if (nextBespoke === 'Dispatched' && !nextBespokeCode) {
        const generated = await generateAdminTrackingCode({
          shippingZoneId: target.shippingZone.id,
          track: 'BESPOKE',
        });
        nextBespokeCode =
          generated?.trackingCode || `JT-LX-${Math.floor(100000 + Math.random() * 900000)}`;
      }
      msg =
        nextBespoke === 'Finishing & Quality Check' && !target.balanceSettled
          ? 'Garment passed Isoko Road studio QC. Studio team will confirm remaining balance prior to dispatch.'
          : nextBespoke === 'Dispatched'
            ? `Custom garment dispatched via ${target.shippingZone.carrier} (Tracking: ${nextBespokeCode}).`
            : `Isoko Road atelier updated luxury tailoring status to ${nextBespoke}.`;
    } else {
      return;
    }

    const updatedNotifs = [
      ...target.notifications,
      {
        timestamp: nowDisplay,
        stage: stageLabel,
        channel: target.whatsappOptIn ? ('Email & WhatsApp' as const) : ('Email' as const),
        message: msg,
      },
    ].slice(-30);

    const path = `orders/${orderId}`;
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        rtwStage: nextRtw || 'NONE',
        bespokeStage: nextBespoke || 'NONE',
        rtwTrackingCode: nextRtwCode,
        bespokeTrackingCode: nextBespokeCode,
        notifications: updatedNotifs,
        updatedAt: serverTimestamp(),
      });
      void dispatchMilestoneNotification({
        orderId,
        stage: stageLabel,
        message: msg,
        recipientEmail: target.customerEmail,
        recipientPhone: target.customerPhone,
        whatsappOptIn: target.whatsappOptIn,
      });
      showToast(`Order ${orderId} advanced to "${stageLabel}"`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // Admin: Seed Initial Catalog to Firestore
  const seedInitialCatalogToCloud = async () => {
    if (!isAdmin) {
      showToast('Sign in with the studio admin account to sync catalog to Firestore.');
      return;
    }
    try {
      for (const prod of INITIAL_PRODUCTS) {
        const ref = doc(db, 'products', prod.id);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, {
            ...prod,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
      await setDoc(doc(db, 'settings', 'store'), {
        ...settings,
        updatedAt: serverTimestamp(),
      });
      showToast('Josy Textile catalog & studio settings synced to Firestore');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products');
    }
  };

  // Admin: Update Stock
  const updateProductStock = async (productId: string, size: SizeCode, count: number) => {
    if (!isAdmin) {
      showToast('Only Studio Administrators can edit inventory.');
      return;
    }
    const safeCount = Math.max(0, Math.min(10000, Math.floor(count)));
    const target = products.find((p) => p.id === productId);
    if (!target) return;

    const updatedStock = { ...target.stockBySize, [size]: safeCount };
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, stockBySize: updatedStock } : p))
    );

    const path = `products/${productId}`;
    try {
      const ref = doc(db, 'products', productId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          stockBySize: updatedStock,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ...target,
          stockBySize: updatedStock,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // Admin: Create Product
  const createProduct = async (product: Omit<Product, 'id'>) => {
    if (!isAdmin) {
      showToast('Only Studio Administrators can publish catalog items.');
      return;
    }
    const newId = sanitizeId(`jt-${product.categoryCode}-${Date.now().toString().slice(-5)}`);
    const fullProduct: Product = { ...product, id: newId };
    setProducts((prev) => [fullProduct, ...prev]);

    const path = `products/${newId}`;
    try {
      await setDoc(doc(db, 'products', newId), {
        ...fullProduct,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(`Published "${fullProduct.name}" to Firestore catalog`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  // Admin: Update Store Settings
  const updateStoreSettings = async (patch: Partial<StoreSettings>) => {
    if (!isAdmin) {
      showToast('Only Studio Administrators can edit store settings.');
      return;
    }
    const next = { ...settings, ...patch };
    setSettings(next);

    const path = 'settings/store';
    try {
      await setDoc(doc(db, 'settings', 'store'), {
        ...next,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
    showToast('Atelier capacity & payment rules updated');
  };

  // Newsletter Subscription
  const subscribeNewsletter = async (email: string): Promise<boolean> => {
    const cleanEmail = clampStr(email, 180);
    if (!cleanEmail || !cleanEmail.includes('@')) return false;

    if (user) {
      const subId = sanitizeId(`sub-${user.uid}-${Date.now().toString().slice(-5)}`);
      const path = `newsletterSubscribers/${subId}`;
      try {
        await setDoc(doc(db, 'newsletterSubscribers', subId), {
          uid: user.uid,
          email: cleanEmail,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    }
    showToast('Subscribed to Josy Textile Private Drop Alerts');
    return true;
  };

  // Contact Inquiry / Studio Request
  const submitContactInquiry = async (data: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }): Promise<boolean> => {
    if (!user) {
      openAuthModal('signup');
      showToast('Please create an account or sign in to submit a studio request.');
      return false;
    }

    const inqId = sanitizeId(`inq-${user.uid}-${Date.now().toString().slice(-5)}`);
    const path = `contactInquiries/${inqId}`;
    const cleanName = clampStr(data.name, 120);
    const cleanEmail = clampStr(data.email, 180);
    const cleanSubject = clampStr(data.subject, 160);
    const cleanMessage = clampStr(data.message, 2000);
    try {
      await setDoc(doc(db, 'contactInquiries', inqId), {
        uid: user.uid,
        name: cleanName,
        email: cleanEmail,
        subject: cleanSubject,
        message: cleanMessage,
        createdAt: serverTimestamp(),
      });
      void forwardStudioInquiryToEmail({
        name: cleanName,
        email: cleanEmail,
        subject: cleanSubject,
        message: cleanMessage,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
    showToast('Request delivered to our Isoko Road, Ughelli studio');
    return true;
  };

  return (
    <StoreContext.Provider
      value={{
        activePage,
        currentPath,
        postLoginRedirect,
        setActivePage,
        navigateToPath,
        requireCustomerAuth,
        workshopTab,
        setWorkshopTab,
        activeCategoryFilter,
        setActiveCategoryFilter,
        activeCategoryDrawer,
        setActiveCategoryDrawer,
        activeHomeTab,
        setActiveHomeTab,
        selectedProduct,
        setSelectedProduct,
        isCartOpen,
        setIsCartOpen,
        isWishlistOpen,
        setIsWishlistOpen,
        isFittingModalOpen,
        fittingPrefillProducts,
        openFittingModal,
        closeFittingModal,
        isSearchOpen,
        setIsSearchOpen,
        isSizingPolicyOpen,
        setIsSizingPolicyOpen,
        isAuthModalOpen,
        setIsAuthModalOpen,
        authModalMode,
        openAuthModal,
        toastMessage,
        showToast,
        user,
        authReady,
        isAdmin,
        signUpWithEmail,
        signInWithEmail,
        requestPasswordReset,
        signInWithGoogle,
        signOutUser,
        currency,
        setCurrency,
        products,
        settings,
        cart,
        wishlistIds,
        fittingAppointments,
        measurementProfiles,
        orders,
        isSyncingCloud,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        toggleWishlist,
        clearWishlist,
        bookFittingAppointment,
        saveMeasurementProfile,
        deleteMeasurementProfile,
        placeOrder,
        settleBespokeBalance,
        toggleOrderWhatsapp,
        advanceOrderStage,
        updateProductStock,
        createProduct,
        updateStoreSettings,
        seedInitialCatalogToCloud,
        subscribeNewsletter,
        submitContactInquiry,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within StoreProvider');
  }
  return ctx;
}
