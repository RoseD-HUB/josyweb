import React, { useEffect, useMemo, useState } from 'react';
import {
  Eye,
  Scissors,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  SIZES,
  formatMoney,
  isProductSoldOut,
} from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { Product, SizeCode } from '../types/josy';

function CategoryOutfitCard({
  product,
  onInspect,
}: {
  product: Product;
  onInspect: (p: Product) => void;
}) {
  const { currency, addToCart } = useStore();
  const [selectedSize, setSelectedSize] = useState<SizeCode>('L');
  const soldOut = isProductSoldOut(product);
  const isBespokeOnly = product.fulfillmentMode === 'BESPOKE_ONLY';
  const isStudioCutout = product.image.startsWith('/assets/aistudio/');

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
      <button
        type="button"
        onClick={() => onInspect(product)}
        className={`relative aspect-[3/4] w-full overflow-hidden border-b border-[#E4E4E0] cursor-pointer text-left ${
          isStudioCutout ? 'bg-white p-4' : 'bg-[#F2F2F0]'
        }`}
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
        {soldOut && (
          <span className="absolute top-3 left-3 bg-[#111113] text-white text-[11px] font-medium px-2.5 py-1">
            Sold Out
          </span>
        )}
      </button>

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

          <p className="text-base font-semibold text-[#111113] font-mono tabular-nums pt-1">
            {formatMoney(product.priceNGN, currency)}
          </p>
        </div>

        {/* Size Selector (for RTW / Hybrid pieces) */}
        <div className="space-y-3 pt-2 border-t border-[#F4F4F5]">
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
  } = useStore();

  const totalBagCount = cart.reduce((sum, item) => sum + item.quantity, 0);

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
                  {categoryProducts.length}{' '}
                  {categoryProducts.length === 1 ? 'Outfit' : 'Outfits'}
                </span>
              </div>
              <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-[#111113] leading-tight">
                {activeCategory.shortName}
              </h2>
              <p className="text-xs sm:text-sm text-[#52525B] max-w-2xl">
                {activeCategory.scope}
              </p>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                className="h-10 px-3 sm:px-4 border border-[#D4D4D8] bg-white text-[#111113] text-xs font-medium hover:border-[#111113] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Bag</span>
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
          <div className="flex items-center gap-2 overflow-x-auto pt-4 mt-4 border-t border-[#F4F4F5]">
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
        </div>

        {/* Scrollable Outfits Grid */}
        <div className="flex-1 overflow-y-auto overscroll-contain josy-catalog-scroll px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {categoryProducts.length === 0 ? (
            <div className="bg-white border border-[#E4E4E0] p-12 text-center space-y-3">
              <p className="font-editorial text-2xl text-[#111113]">
                New pieces for {activeCategory.shortName} are being curated
              </p>
              <p className="text-xs text-[#71717A] max-w-md mx-auto">
                Explore another garment line above or close this showcase to continue browsing.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
              {categoryProducts.map((product) => (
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
