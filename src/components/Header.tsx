import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Search,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { CATEGORIES, CURRENCY_META } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { CategoryCode, CurrencyCode } from '../types/josy';
import { JosyLogo } from './JosyLogo';

const ANNOUNCEMENTS = [
  'Crafted in Ughelli, Delta State, shipped worldwide — Explore the Josy Textile 2026 Collection',
  'Complimentary In-Store Pickup at Isoko Road, Ughelli · DHL Express International Delivery',
  'Luxury Nigerian Traditional & Corporate Tailoring — 60% Deposit Option Available',
];

export function Header() {
  const {
    activePage,
    navigateToPath,
    setActiveCategoryFilter,
    setActiveCategoryDrawer,
    setActiveHomeTab,
    currency,
    setCurrency,
    cart,
    setIsCartOpen,
    setIsSearchOpen,
    user,
    isAdmin,
    setWorkshopTab,
  } = useStore();

  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [megaOpen, setMegaOpen] = useState(false);
  const [currencyOpen, setCurrencyOpen] = useState(false);

  const megaRef = useRef<HTMLDivElement>(null);
  const currencyRef = useRef<HTMLDivElement>(null);

  const totalBagCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const isHomePage = activePage === 'home';

  useEffect(() => {
    const timer = window.setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % ANNOUNCEMENTS.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (megaRef.current && !megaRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
      }
      if (currencyRef.current && !currencyRef.current.contains(e.target as Node)) {
        setCurrencyOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navigateToCategory = (code: CategoryCode | 'ALL') => {
    setMegaOpen(false);
    if (code === 'ALL') {
      setActiveCategoryDrawer(null);
      navigateToPath('/shop');
    } else {
      setActiveCategoryDrawer(code);
    }
  };

  const handlePathClick = (path: string) => {
    setMegaOpen(false);
    navigateToPath(path);
  };

  return (
    <div className="relative md:sticky md:top-0 z-40 w-full bg-[#FAFAFA]/95 backdrop-blur-md border-b border-[#E4E4E0]">
      {/* Slim Dismissible Announcement Bar */}
      {!bannerDismissed && (
        <div className="bg-[#111113] text-[#F4F4F5] px-4 h-8 flex items-center justify-center relative text-xs tracking-wide">
          <p className="truncate max-w-[85vw] text-center font-normal">
            {ANNOUNCEMENTS[bannerIndex]}
          </p>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 p-1 text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Row 1: Prominent Logo + Utility Controls */}
      <header
        className={`max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 transition-all ${
          isHomePage ? 'py-3 sm:py-3.5' : 'py-2.5'
        }`}
      >
        {/* Clicking the Logo Opens the Dedicated Brand House Page */}
        <button
          type="button"
          onClick={() => handlePathClick('/brand-house')}
          title="Open The House of Josy Textile Brand Page"
          aria-label="Open The House of Josy Textile Brand Page"
          className="shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
        >
          <JosyLogo
            variant="light"
            size={isHomePage ? 'lg' : 'md'}
            showTagline={isHomePage}
          />
        </button>

        {/* Compact Utilities + Always-Visible Sign In / Account + Bag Action */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* Live Currency Switcher */}
          <div className="relative" ref={currencyRef}>
            <button
              type="button"
              onClick={() => setCurrencyOpen((v) => !v)}
              aria-label="Select currency"
              className="h-9 px-2.5 text-xs font-mono font-medium text-[#27272A] hover:text-[#111113] border border-transparent hover:border-[#E4E4E0] flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{CURRENCY_META[currency].label}</span>
              <ChevronDown className="w-3 h-3" />
            </button>
            {currencyOpen && (
              <div className="absolute right-0 top-full mt-2 w-32 bg-white border border-[#E4E4E0] shadow-lg py-1 z-50">
                {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      setCurrency(code);
                      setCurrencyOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs font-mono flex items-center justify-between hover:bg-[#F4F4F5] transition-colors cursor-pointer ${
                      currency === code ? 'font-semibold text-[#1B365D]' : 'text-[#3F3F46]'
                    }`}
                  >
                    <span>{code}</span>
                    <span>{CURRENCY_META[code].symbol}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Predictive Search Trigger */}
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            aria-label="Search garments and textiles"
            className="w-9 h-9 flex items-center justify-center text-[#27272A] hover:text-[#111113] transition-colors cursor-pointer"
          >
            <Search className="w-[18px] h-[18px]" />
          </button>

          {/* Always-Visible Sign In / Account Link */}
          <button
            type="button"
            onClick={() => handlePathClick(user ? '/profile' : '/login')}
            aria-label={user ? 'My Account' : 'Sign In or Create Account'}
            className={`flex h-9 px-2.5 sm:px-3 items-center gap-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === 'account' ||
              activePage === 'orders' ||
              activePage === 'login' ||
              activePage === 'signup'
                ? 'border-[#1B365D] text-[#1B365D] bg-[#F8FAFC]'
                : 'border-[#E4E4E0] text-[#27272A] hover:border-[#111113] hover:text-[#111113]'
            }`}
          >
            <UserIcon className="w-[16px] h-[16px]" />
            <span>
              {user ? user.displayName?.split(' ')[0] || 'Account' : 'Sign In'}
            </span>
          </button>

          {/* Primary Action: Slide-Out Cart Drawer */}
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="h-9 px-3.5 sm:px-4 bg-[#111113] text-white text-xs font-medium tracking-wide flex items-center gap-2 hover:bg-[#1B365D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Bag</span>
            <span className="font-mono tabular-nums">({totalBagCount})</span>
          </button>
        </div>
      </header>

      {/* Row 2: Editorial Split Navigation — Top-Left Horizontal Cluster & Right-Hand Vertical Stack */}
      <div className="border-t border-[#E4E4E0] bg-white/95">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 relative" ref={megaRef}>
          <nav
            aria-label="Primary navigation"
            className="flex items-start justify-between gap-4 sm:gap-8 py-3 sm:py-3.5"
          >
            {/* Top-Left Cluster: HOME, ABOUT, CONTACT, FAQ close to each other */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-x-3.5 sm:gap-x-5 lg:gap-x-6 gap-y-1.5 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  setActiveCategoryFilter('ALL');
                  setActiveHomeTab('All');
                  handlePathClick('/');
                }}
                className={`font-editorial uppercase text-[15px] sm:text-[18px] lg:text-[20px] font-bold tracking-[0.11em] leading-none pb-1.5 whitespace-nowrap shrink-0 border-b-2 transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1B365D] focus-visible:outline-offset-4 ${
                  activePage === 'home'
                    ? 'text-[#111113] border-[#B48436]'
                    : 'text-[#27272A] border-transparent hover:text-[#1B365D] hover:border-[#B48436]/60'
                }`}
              >
                HOME
              </button>

              <button
                type="button"
                onClick={() => handlePathClick('/about')}
                className={`font-editorial uppercase text-[15px] sm:text-[18px] lg:text-[20px] font-bold tracking-[0.11em] leading-none pb-1.5 whitespace-nowrap shrink-0 border-b-2 transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1B365D] focus-visible:outline-offset-4 ${
                  activePage === 'story'
                    ? 'text-[#111113] border-[#B48436]'
                    : 'text-[#27272A] border-transparent hover:text-[#1B365D] hover:border-[#B48436]/60'
                }`}
              >
                ABOUT
              </button>

              <button
                type="button"
                onClick={() => handlePathClick('/contact')}
                className={`font-editorial uppercase text-[15px] sm:text-[18px] lg:text-[20px] font-bold tracking-[0.11em] leading-none pb-1.5 whitespace-nowrap shrink-0 border-b-2 transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1B365D] focus-visible:outline-offset-4 ${
                  activePage === 'contact'
                    ? 'text-[#111113] border-[#B48436]'
                    : 'text-[#27272A] border-transparent hover:text-[#1B365D] hover:border-[#B48436]/60'
                }`}
              >
                CONTACT
              </button>

              <button
                type="button"
                onClick={() => handlePathClick('/faq')}
                className={`font-editorial uppercase text-[15px] sm:text-[18px] lg:text-[20px] font-bold tracking-[0.11em] leading-none pb-1.5 whitespace-nowrap shrink-0 border-b-2 transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1B365D] focus-visible:outline-offset-4 ${
                  activePage === 'faq'
                    ? 'text-[#111113] border-[#B48436]'
                    : 'text-[#27272A] border-transparent hover:text-[#1B365D] hover:border-[#B48436]/60'
                }`}
              >
                FAQ
              </button>
            </div>

            {/* Right-Hand Vertical Stack: SHOP, CUSTOM TAILORING, ORDER & ACCOUNT */}
            <div className="flex flex-col items-end gap-1.5 sm:gap-2 shrink-0">
              {/* Shop RTW Mega-Dropdown Trigger */}
              <button
                type="button"
                onClick={() => setMegaOpen((o) => !o)}
                aria-expanded={megaOpen}
                className={`group font-editorial uppercase text-[16px] sm:text-[20px] lg:text-[22px] font-bold tracking-[0.12em] leading-none pb-1 flex items-center justify-end gap-1.5 whitespace-nowrap shrink-0 border-b-2 transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1B365D] focus-visible:outline-offset-4 ${
                  megaOpen
                    ? 'text-[#1B365D] border-[#B48436]'
                    : 'text-[#111113] border-transparent hover:text-[#1B365D] hover:border-[#B48436]/70 hover:-translate-x-0.5'
                }`}
              >
                <span>SHOP</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#B48436] transition-transform duration-200 ${
                    megaOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => handlePathClick('/bespoke')}
                className={`font-editorial uppercase text-[16px] sm:text-[20px] lg:text-[22px] font-bold tracking-[0.12em] leading-none pb-1 text-right whitespace-nowrap shrink-0 border-b-2 transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1B365D] focus-visible:outline-offset-4 ${
                  activePage === 'custom-tailoring'
                    ? 'text-[#1B365D] border-[#B48436]'
                    : 'text-[#111113] border-transparent hover:text-[#1B365D] hover:border-[#B48436]/70 hover:-translate-x-0.5'
                }`}
              >
                CUSTOM TAILORING
              </button>

              <button
                type="button"
                onClick={() => handlePathClick('/orders')}
                className={`font-editorial uppercase text-[16px] sm:text-[20px] lg:text-[22px] font-bold tracking-[0.12em] leading-none pb-1 text-right whitespace-nowrap shrink-0 border-b-2 transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1B365D] focus-visible:outline-offset-4 ${
                  activePage === 'orders' || activePage === 'account'
                    ? 'text-[#1B365D] border-[#B48436]'
                    : 'text-[#111113] border-transparent hover:text-[#1B365D] hover:border-[#B48436]/70 hover:-translate-x-0.5'
                }`}
              >
                ORDER &amp; ACCOUNT
              </button>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setWorkshopTab('dashboard');
                    handlePathClick('/admin');
                  }}
                  className={`font-editorial uppercase text-[14px] sm:text-[17px] font-bold tracking-[0.12em] leading-none pb-1 pt-0.5 text-right whitespace-nowrap shrink-0 border-b-2 transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1B365D] focus-visible:outline-offset-4 ${
                    activePage === 'workshop'
                      ? 'text-[#1B365D] border-[#1B365D]'
                      : 'text-[#1B365D] border-transparent hover:border-[#1B365D] hover:-translate-x-0.5'
                  }`}
                >
                  ADMIN PORTAL
                </button>
              )}
            </div>
          </nav>

          {/* Shop 8-Category Mega-Dropdown Panel — All Lines Visible with Scrollbar Support */}
          {megaOpen && (
            <div className="absolute left-4 right-4 sm:left-auto sm:right-6 lg:right-8 top-full mt-1 sm:w-[740px] max-w-[94vw] max-h-[72vh] overflow-y-auto overscroll-contain josy-catalog-scroll bg-white border border-[#E4E4E0] shadow-xl z-50">
              <div className="sticky top-0 z-10 bg-white flex items-center justify-between px-6 sm:px-7 pt-5 pb-4 border-b border-[#E4E4E0]">
                <div>
                  <p className="text-xs text-[#71717A]">Josy Textile Catalog</p>
                  <h3 className="font-editorial text-xl sm:text-2xl font-medium text-[#111113]">
                    Eight Core Garment Lines (01–08)
                  </h3>
                </div>
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => navigateToCategory('ALL')}
                    className="text-xs font-medium text-[#1B365D] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    View Complete Catalog
                  </button>
                  <button
                    type="button"
                    onClick={() => setMegaOpen(false)}
                    aria-label="Close catalog menu"
                    className="p-1 text-[#71717A] hover:text-[#111113] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 p-6 sm:p-7">
                {CATEGORIES.map((cat, idx) => (
                  <button
                    key={cat.code}
                    type="button"
                    onClick={() => navigateToCategory(cat.code)}
                    className="text-left group py-2 px-2.5 -mx-2.5 hover:bg-[#FAFAFA] border border-transparent hover:border-[#E4E4E0] transition-colors cursor-pointer"
                  >
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-xs text-[#B48436] font-medium tabular-nums shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-[15px] font-semibold text-[#111113] group-hover:text-[#1B365D] transition-colors">
                        {cat.shortName}
                      </span>
                    </div>
                    <p className="text-xs text-[#71717A] mt-1 leading-relaxed pl-7">
                      {cat.scope}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
