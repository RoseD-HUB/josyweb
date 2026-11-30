import { ActivePageView, CategoryCode, HomeFilterTab } from '../types/josy';

export const CUSTOMER_PROTECTED_PAGES: ReadonlySet<ActivePageView> = new Set([
  'checkout',
  'custom-tailoring',
  'account',
  'orders',
]);

export const ADMIN_PROTECTED_PAGES: ReadonlySet<ActivePageView> = new Set(['workshop']);

export interface ResolvedRoute {
  page: ActivePageView;
  canonicalPath: string;
  categoryFilter?: CategoryCode | 'ALL';
  homeTab?: HomeFilterTab;
  scrollToCatalog?: boolean;
}

export function pageToPath(page: ActivePageView): string {
  switch (page) {
    case 'home':
      return '/';
    case 'brand-house':
      return '/brand-house';
    case 'custom-tailoring':
      return '/bespoke';
    case 'story':
      return '/about';
    case 'contact':
      return '/contact';
    case 'faq':
      return '/faq';
    case 'checkout':
      return '/checkout';
    case 'account':
      return '/profile';
    case 'orders':
      return '/orders';
    case 'login':
      return '/login';
    case 'signup':
      return '/signup';
    case 'admin-login':
      return '/admin/login';
    case 'workshop':
      return '/admin';
  }
}

export function resolvePathToRoute(rawPathname: string): ResolvedRoute {
  const clean = (rawPathname || '/').replace(/\/+$/, '') || '/';
  const lower = clean.toLowerCase();

  if (lower === '/') {
    return { page: 'home', canonicalPath: '/' };
  }
  if (lower === '/shop') {
    return {
      page: 'home',
      canonicalPath: '/shop',
      categoryFilter: 'ALL',
      homeTab: 'All',
      scrollToCatalog: true,
    };
  }
  if (lower.startsWith('/shop/')) {
    const slug = lower.slice('/shop/'.length);
    if (slug === 'ready-to-wear') {
      return {
        page: 'home',
        canonicalPath: '/shop/ready-to-wear',
        categoryFilter: 'ALL',
        homeTab: 'Ready-to-Wear',
        scrollToCatalog: true,
      };
    }
    if (slug === 'traditional' || slug === 'nigerian-traditional') {
      return {
        page: 'home',
        canonicalPath: '/shop/traditional',
        categoryFilter: '05',
        homeTab: 'All',
        scrollToCatalog: true,
      };
    }
    if (slug === 'occasion' || slug === 'occasion-wear') {
      return {
        page: 'home',
        canonicalPath: '/shop/occasion',
        categoryFilter: '06',
        homeTab: 'All',
        scrollToCatalog: true,
      };
    }
    if (slug === 'corporate' || slug === 'suits') {
      return {
        page: 'home',
        canonicalPath: '/shop/corporate',
        categoryFilter: '07',
        homeTab: 'All',
        scrollToCatalog: true,
      };
    }
    if (slug === 'tracksuits' || slug === 'joggers') {
      return {
        page: 'home',
        canonicalPath: '/shop/tracksuits',
        categoryFilter: '08',
        homeTab: 'All',
        scrollToCatalog: true,
      };
    }
    if (/^0[12456789]$/.test(slug)) {
      return {
        page: 'home',
        canonicalPath: `/shop/${slug}`,
        categoryFilter: slug as CategoryCode,
        homeTab: 'All',
        scrollToCatalog: true,
      };
    }
    return {
      page: 'home',
      canonicalPath: '/shop',
      categoryFilter: 'ALL',
      homeTab: 'All',
      scrollToCatalog: true,
    };
  }
  if (lower === '/about' || lower === '/story') {
    return { page: 'story', canonicalPath: '/about' };
  }
  if (lower === '/brand-house') {
    return { page: 'brand-house', canonicalPath: '/brand-house' };
  }
  if (lower === '/contact') {
    return { page: 'contact', canonicalPath: '/contact' };
  }
  if (lower === '/faq') {
    return { page: 'faq', canonicalPath: '/faq' };
  }
  if (lower === '/bespoke' || lower === '/custom-tailoring') {
    return { page: 'custom-tailoring', canonicalPath: '/bespoke' };
  }
  if (lower === '/checkout') {
    return { page: 'checkout', canonicalPath: '/checkout' };
  }
  if (lower === '/profile' || lower === '/account') {
    return { page: 'account', canonicalPath: '/profile' };
  }
  if (lower === '/orders') {
    return { page: 'orders', canonicalPath: '/orders' };
  }
  if (lower === '/login') {
    return { page: 'login', canonicalPath: '/login' };
  }
  if (lower === '/signup' || lower === '/register') {
    return { page: 'signup', canonicalPath: '/signup' };
  }
  if (lower === '/admin/login') {
    return { page: 'admin-login', canonicalPath: '/admin/login' };
  }
  if (lower === '/admin' || lower === '/workshop') {
    return { page: 'workshop', canonicalPath: '/admin' };
  }

  return { page: 'home', canonicalPath: '/' };
}

export function describeRedirectDestination(path: string | null): string | null {
  if (!path) return null;
  const lower = path.toLowerCase();
  if (lower.startsWith('/checkout')) return 'Checkout';
  if (lower.startsWith('/bespoke')) return 'Custom Tailoring & Measurements';
  if (lower.startsWith('/orders')) return 'Your Orders & Production Tracker';
  if (lower.startsWith('/profile')) return 'My Account & Saved Measurements';
  return null;
}
