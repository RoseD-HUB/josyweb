import React, { useEffect, useMemo, useState } from 'react';
import {
  Eye,
  Heart,
  MessageCircle,
  Scissors,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  SIZES,
  isProductSoldOut,
} from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { CategoryCode, Product, SizeCode } from '../types/josy';
import { buildProductInquiryMessage, buildWhatsAppUrl } from '../lib/concierge';

interface SubFilterDef {
  id: string;
  label: string;
  match: (p: Product) => boolean;
}

const CATEGORY_SUB_FILTERS: Partial<Record<CategoryCode, SubFilterDef[]>> = {
  '01': [
    { id: 'all', label: 'All Tops', match: () => true },
    {
      id: 'half-zip',
      label: 'Half-Zip & Mandarin',
      match: (p) => /half-zip|mandarin|tunic/i.test(`${p.name} ${p.description}`),
    },
    {
      id: 'printed-shirts',
      label: 'Printed & Button-Down',
      match: (p) => /shirt|tee|button-down|chevron|paisley|mudcloth/i.test(`${p.name} ${p.description}`),
    },
  ],
  '02': [
    { id: 'all', label: 'All Bombers & Jackets', match: () => true },
    {
      id: 'bombers',
      label: 'Bomber Jackets',
      match: (p) => /bomber/i.test(p.name),
    },
    {
      id: 'sets',
      label: 'Ankara Sets & Tunics',
      match: (p) => /set|tunic/i.test(p.name),
    },
  ],
  '05': [
    { id: 'all', label: 'All Traditional', match: () => true },
    {
      id: 'wrappers',
      label: 'Wrapper & Tunic Sets',
      match: (p) => /wrapper|george/i.test(`${p.name} ${p.description}`),
    },
    {
      id: 'senator',
      label: 'Senator & Kaftans',
      match: (p) => /senator|kaftan/i.test(`${p.name} ${p.description}`),
    },
    {
      id: 'agbada-asooke',
      label: 'Agbada & Aso-Oke',
      match: (p) => /agbada|aso-oke/i.test(`${p.name} ${p.description}`),
    },
  ],
  '06': [
    { id: 'all', label: 'All Occasion', match: () => true },
    {
      id: 'couples',
      label: 'Couple Sets',
      match: (p) => /couple|his & hers/i.test(`${p.name} ${p.description}`),
    },
    {
      id: 'mens-senator',
      label: "Men's Senator & Kaftans",
      match: (p) =>
        !/couple|gown/i.test(`${p.name}`) && /senator|kaftan/i.test(`${p.name} ${p.description}`),
    },
    {
      id: 'gala',
      label: 'Gala & Owambe',
      match: (p) => /gown|owambe|gala|aso-oke/i.test(`${p.name} ${p.description}`),
    },
  ],
  '07': [
    { id: 'all', label: 'All Suits', match: () => true },
    {
      id: 'solid',
      label: 'Solid & Tuxedo',
      match: (p) => !/plaid|tartan|check|pinstripe|windowpane/i.test(p.name),
    },
    {
      id: 'patterned',
      label: 'Plaid, Check & Pinstripe',
      match: (p) => /plaid|tartan|check|pinstripe|windowpane/i.test(p.name),
    },
  ],
  '08': [
    { id: 'all', label: 'All Athleisure', match: () => true },
    {
      id: 'full-sets',
      label: 'Full Tracksuit Sets',
      match: (p) => /tracksuit/i.test(p.name),
    },
    {
      id: 'joggers-colorblock',
      label: 'Joggers & Colorblock',
      match: (p) => /jogger|colorblock|raglan|chevron|stripe/i.test(`${p.name} ${p.description}`),
    },
  ],
};

type FitFilterMode = 'ALL' | 'RTW' | 'BESPOKE';

function CategoryOutfitCard({
  product,
  onInspect,
}: {
  product: Product;
  onInspect: (p: Product) => void;
}) {
  const { addToCart, wishlistIds, toggleWishlist } = useStore();
  const [selectedSize, setSelectedSize] = useState<SizeCode>('L');
  const soldOut = isProductSoldOut(product);
  const isBespokeOnly = product.fulfillmentMode === 'BESPOKE_ONLY';
  const isStudioCutout = product.image.startsWith('/assets/aistudio/');
  const isWishlisted = wishlistIds.includes(product.id);

  const whatsAppUrl = useMemo(
    () =>
      buildWhatsAppUrl(
        buildProductInquiryMessage({
          product,
          mode: isBespokeOnly ? 'BESPOKE' : 'RTW',
          size: isBespokeOnly ? undefined : selectedSize,
          swatchName: product.swatches[0]?.name,
          cutOption: product.cutOptions[0],
        })
      ),
    [product, isBespokeOnly, selectedSize]
  );

  const handleQuickAdd = () => {
    if (soldOut) return;
    if (isBespokeOnly) {
      onInspect(product);
      return;
    }
    const defaultSwatch = product.swatches[0] || {
      id: 'default-swatch',
      name: 'Signature Textile',
      material: 'Josy Atelier Fabric',
      hexPrimary: '#111113',
      hexSecondary: '#1B365D',
      hexAccent: '#B48436',
      patternType: 'cotton' as const,
    };
    addToCart({
      productId: product.id,
      sku: product.sku,
      name: product.name,
      image: product.image,
      selectedMode: 'RTW',
      size: selectedSize,
      swatch: defaultSwatch,
      cutOption: product.cutOptions[0] || 'Standard Atelier Cut',
      unitPriceNGN: product.priceNGN,
      quantity: 1,
    });
  };

  return (
    <article className="group bg-white border border-[#E4E4E0] hover:border-[#111113] transition-all duration-200 flex flex-col">
      {/* Garment Visual — Full Uncropped View for Studio Cutouts */}
      <div
        className={`relative aspect-[3/4] w-full overflow-hidden border-b border-[#E4E4E0] ${
          isStudioCutout ? 'bg-white p-4' : 'bg-[#F2F2F0]'
        }`}
      >
        <button
          type="button"
          onClick={() => onInspect(product)}
          className="w-full h-full block cursor-pointer text-left"
        >
          <img
            src={product.image}
            alt={product.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            className={`w-full h-full transition-transform duration-300 group-hover:scale-[1.03] ${
              isStudioCutout ? 'object-contain' : 'object-cover object-top'
            }`}
          />
        </button>

        {soldOut && (
          <span className="absolute top-3 left-3 bg-[#111113] text-white text-[11px] font-medium px-2.5 py-1">
            Sold Out
          </span>
        )}

        {/* Save Look / Wishlist Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void toggleWishlist(product.id);
          }}
          aria-label={isWishlisted ? `Remove ${product.name} from saved looks` : `Save ${product.name} to shortlist`}
          title={isWishlisted ? 'Saved to Shortlist' : 'Save Look for My Event'}
          className={`absolute top-3 right-3 w-9 h-9 border flex items-center justify-center transition-colors cursor-pointer ${
            isWishlisted
              ? 'bg-[#1B365D] text-white border-[#1B365D]'
              : 'bg-white/95 text-[#111113] border-[#E4E4E0] hover:border-[#111113]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Product Info & Controls */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#71717A]">
            <span className="font-mono uppercase">{product.sku}</span>
            <span>
              {product.fulfillmentMode === 'BESPOKE_ONLY'
                ? 'Custom Tailored'
                : product.fulfillmentMode === 'HYBRID'
                  ? 'RTW · Custom Fit'
                  : 'Ready-to-Wear'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onInspect(product)}
            className="text-left block w-full cursor-pointer"
          >
            <h3 className="text-[15px] font-semibold text-[#111113] group-hover:text-[#1B365D] transition-colors leading-snug">
              {product.name}
            </h3>
          </button>

          <p className="text-xs text-[#52525B] leading-relaxed line-clamp-2">
            {product.description}
          </p>
        </div>

        {/* Size Selector & Actions */}
        <div className="space-y-2.5 pt-2 border-t border-[#F4F4F5]">
          {!isBespokeOnly && !soldOut && (
            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-[11px] text-[#71717A] mr-1">Size:</span>
              {SIZES.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  className={`min-w-[30px] h-7 px-1.5 text-[11px] font-mono border transition-colors cursor-pointer ${
                    selectedSize === sz
                      ? 'bg-[#111113] text-white border-[#111113]'
                      : 'bg-white text-[#3F3F46] border-[#E4E4E0] hover:border-[#111113]'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onInspect(product)}
              className="h-9 px-3 border border-[#D4D4D8] bg-white text-[#111113] text-xs font-medium hover:border-[#111113] hover:bg-[#FAFAFA] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Details</span>
            </button>

            <button
              type="button"
              disabled={soldOut}
              onClick={handleQuickAdd}
              className={`h-9 px-3 text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                soldOut
                  ? 'bg-[#E4E4E7] text-[#71717A] cursor-not-allowed'
                  : 'bg-[#111113] text-white hover:bg-[#1B365D] cursor-pointer'
              }`}
            >
              {isBespokeOnly ? (
                <>
                  <Scissors className="w-3.5 h-3.5" />
                  <span>Tailor Fit</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>{soldOut ? 'Sold Out' : 'Add to Bag'}</span>
                </>
              )}
            </button>
          </div>

          <a
            href={whatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat on WhatsApp 07032802844"
            className="w-full h-9 px-3 border border-[#14532D]/35 bg-[#F0FDF4] text-[#14532D] text-xs font-medium hover:bg-[#14532D] hover:text-white transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span className="font-mono tabular-nums">07032802844</span>
          </a>
        </div>
      </div>
    </article>
  );
}

export function CategoryDrawerModal() {
  const {
    activeCategoryDrawer,
    setActiveCategoryDrawer,
    products,
    selectedProduct,
    setSelectedProduct,
    cart,
    setIsCartOpen,
    wishlistIds,
    setIsWishlistOpen,
  } = useStore();

  const [activeSubFilter, setActiveSubFilter] = useState<string>('all');
  const [fitFilter, setFitFilter] = useState<FitFilterMode>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const totalBagCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Reset sub-filters whenever user switches category
  useEffect(() => {
    setActiveSubFilter('all');
    setFitFilter('ALL');
    setSearchTerm('');
  }, [activeCategoryDrawer]);

  // Close on Escape key only when ProductDetailModal is not open on top
  useEffect(() => {
    if (!activeCategoryDrawer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !selectedProduct) {
        setActiveCategoryDrawer(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeCategoryDrawer, selectedProduct, setActiveCategoryDrawer]);

  // Prevent background page scroll while overlay is open
  useEffect(() => {
    if (!activeCategoryDrawer) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [activeCategoryDrawer]);

  const activeCategory = useMemo(() => {
    if (!activeCategoryDrawer) return null;
    const idx = CATEGORIES.findIndex((c) => c.code === activeCategoryDrawer);
    if (idx === -1) return null;
    return {
      ...CATEGORIES[idx],
      displayNumber: String(idx + 1).padStart(2, '0'),
    };
  }, [activeCategoryDrawer]);

  const categoryProducts = useMemo(() => {
    if (!activeCategoryDrawer) return [];
    return products.filter(
      (p) => p.categoryCode === activeCategoryDrawer && p.categoryCode !== '03'
    );
  }, [products, activeCategoryDrawer]);

  const subFilters = useMemo(() => {
    if (!activeCategoryDrawer) return [];
    return CATEGORY_SUB_FILTERS[activeCategoryDrawer] || [];
  }, [activeCategoryDrawer]);

  const filteredProducts = useMemo(() => {
    const activeDef = subFilters.find((sf) => sf.id === activeSubFilter);
    const q = searchTerm.trim().toLowerCase();

    return categoryProducts.filter((p) => {
      if (activeDef && !activeDef.match(p)) return false;
      if (fitFilter === 'RTW' && p.fulfillmentMode === 'BESPOKE_ONLY') return false;
      if (fitFilter === 'BESPOKE' && p.fulfillmentMode === 'RTW_ONLY') return false;
      if (q) {
        const hay = `${p.name} ${p.sku} ${p.description} ${p.swatches.map((s) => s.name).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [categoryProducts, subFilters, activeSubFilter, fitFilter, searchTerm]);

  if (!activeCategoryDrawer || !activeCategory) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${activeCategory.shortName} Collection`}
      className="fixed inset-0 z-[45] bg-black/60 backdrop-blur-xs flex items-start justify-center p-0 sm:p-4 lg:p-6 overflow-hidden"
      onClick={() => setActiveCategoryDrawer(null)}
    >
      <div
        className="w-full max-w-[1360px] h-full sm:max-h-[92vh] bg-[#FAFAFA] border border-[#E4E4E0] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Overlay Header with Prominent Close Button */}
        <div className="bg-white border-b border-[#E4E4E0] px-4 sm:px-6 lg:px-8 py-4 sm:py-5 shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#71717A]">
                <span className="font-mono text-[#B48436] font-semibold tabular-nums">
                  {activeCategory.displayNumber}
                </span>
                <span aria-hidden="true">·</span>
                <span>Josy Textile Catalog</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {filteredProducts.length === categoryProducts.length
                    ? `${categoryProducts.length} ${categoryProducts.length === 1 ? 'Outfit' : 'Outfits'}`
                    : `${filteredProducts.length} of ${categoryProducts.length} Outfits`}
                </span>
              </div>
              <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-[#111113] leading-tight">
                {activeCategory.shortName}
              </h2>
              <p className="text-xs sm:text-sm text-[#52525B] max-w-2xl">
                {activeCategory.scope}
              </p>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsWishlistOpen(true)}
                className="h-10 px-3 border border-[#D4D4D8] bg-white text-[#111113] text-xs font-medium hover:border-[#111113] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                aria-label={`Open Saved Looks (${wishlistIds.length})`}
              >
                <Heart className={`w-3.5 h-3.5 ${wishlistIds.length > 0 ? 'fill-[#1B365D] text-[#1B365D]' : ''}`} />
                <span className="hidden sm:inline">Saved</span>
                <span className="font-mono tabular-nums">({wishlistIds.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                className="h-10 px-3 sm:px-4 border border-[#D4D4D8] bg-white text-[#111113] text-xs font-medium hover:border-[#111113] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Bag</span>
                <span className="font-mono tabular-nums">({totalBagCount})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveCategoryDrawer(null)}
                aria-label="Close category showcase"
                className="h-10 px-4 bg-[#111113] text-white text-xs font-semibold tracking-wide hover:bg-[#1B365D] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Close</span>
              </button>
            </div>
          </div>

          {/* Quick Category Switcher Bar (01–08) */}
          <div className="flex items-center gap-2 overflow-x-auto pt-3.5 mt-3.5 border-t border-[#F4F4F5]">
            {CATEGORIES.map((cat, idx) => {
              const isActive = cat.code === activeCategoryDrawer;
              return (
                <button
                  key={cat.code}
                  type="button"
                  onClick={() => setActiveCategoryDrawer(cat.code)}
                  className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#111113] text-white border-[#111113]'
                      : 'bg-white text-[#3F3F46] border-[#E4E4E0] hover:border-[#111113] hover:text-[#111113]'
                  }`}
                >
                  <span className="font-mono opacity-75 mr-1.5 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span>{cat.shortName}</span>
                </button>
              );
            })}
          </div>

          {/* Contextual Sub-Filters, Fit Filter & Inline Search */}
          {categoryProducts.length > 1 && (
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 mt-3 border-t border-[#F4F4F5]">
              {/* Sub-Category Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {subFilters.map((sf) => {
                  const count = categoryProducts.filter(sf.match).length;
                  const active = activeSubFilter === sf.id;
                  return (
                    <button
                      key={sf.id}
                      type="button"
                      onClick={() => setActiveSubFilter(sf.id)}
                      className={`px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1B365D] text-white border-[#1B365D]'
                          : 'bg-[#FAFAFA] text-[#3F3F46] border-[#E4E4E0] hover:border-[#1B365D] hover:text-[#1B365D]'
                      }`}
                    >
                      <span>{sf.label}</span>
                      <span className="font-mono ml-1.5 opacity-80 tabular-nums">({count})</span>
                    </button>
                  );
                })}
              </div>

              {/* Fit Mode & Quick Search */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="flex items-center border border-[#E4E4E0] bg-[#FAFAFA]">
                  {(
                    [
                      { id: 'ALL', label: 'All Fits' },
                      { id: 'RTW', label: 'Ready-to-Wear' },
                      { id: 'BESPOKE', label: 'Custom Fit' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFitFilter(opt.id)}
                      className={`px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        fitFilter === opt.id
                          ? 'bg-[#111113] text-white'
                          : 'text-[#52525B] hover:text-[#111113]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {categoryProducts.length >= 5 && (
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Filter color or style..."
                      aria-label={`Filter within ${activeCategory.shortName}`}
                      className="h-8 pl-8 pr-7 w-44 sm:w-52 border border-[#D4D4D8] bg-white text-xs text-[#111113] focus:outline-none focus:border-[#111113]"
                    />
                    {searchTerm && (
                      <button
                        type="button"
                        onClick={() => setSearchTerm('')}
                        aria-label="Clear filter text"
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#111113] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Scrollable Outfits Grid */}
        <div className="flex-1 overflow-y-auto overscroll-contain josy-catalog-scroll px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-[#E4E4E0] p-12 text-center space-y-3">
              <p className="font-editorial text-2xl text-[#111113]">
                {categoryProducts.length === 0
                  ? `New pieces for ${activeCategory.shortName} are being curated`
                  : 'No outfits match your current filter'}
              </p>
              <p className="text-xs text-[#71717A] max-w-md mx-auto">
                {categoryProducts.length === 0
                  ? 'Explore another garment line above or close this showcase to continue browsing.'
                  : 'Clear your sub-filter or search keyword to view all pieces in this collection.'}
              </p>
              {categoryProducts.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveSubFilter('all');
                    setFitFilter('ALL');
                    setSearchTerm('');
                  }}
                  className="mt-2 px-5 py-2.5 bg-[#111113] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#1B365D] transition-colors cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
              {filteredProducts.map((product) => (
                <CategoryOutfitCard
                  key={product.id}
                  product={product}
                  onInspect={(p) => setSelectedProduct(p)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
