import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Copy,
  Eye,
  Heart,
  MessageCircle,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  buildProductInquiryMessage,
  buildWhatsAppUrl,
  buildWishlistMessage,
  copyTextToClipboard,
} from '../lib/concierge';

export function WishlistDrawer() {
  const {
    isWishlistOpen,
    setIsWishlistOpen,
    wishlistIds,
    products,
    toggleWishlist,
    clearWishlist,
    setSelectedProduct,
    openFittingModal,
    showToast,
  } = useStore();

  const [copiedAll, setCopiedAll] = useState(false);

  const savedProducts = useMemo(() => {
    const productById = new Map(products.map((p) => [p.id, p]));
    return wishlistIds
      .map((id) => productById.get(id))
      .filter((p): p is NonNullable<typeof p> => p !== undefined && p.categoryCode !== '03');
  }, [wishlistIds, products]);

  useEffect(() => {
    if (!isWishlistOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsWishlistOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isWishlistOpen, setIsWishlistOpen]);

  if (!isWishlistOpen) return null;

  const shortlistMessage = buildWishlistMessage(savedProducts);
  const shortlistWhatsAppUrl = buildWhatsAppUrl(shortlistMessage);

  const handleCopyShortlist = async () => {
    const ok = await copyTextToClipboard(shortlistMessage);
    if (ok) {
      setCopiedAll(true);
      showToast('Shortlist copied — ready to share with a partner or send on WhatsApp');
      window.setTimeout(() => setCopiedAll(false), 2400);
    }
  };

  const handleBookFittingForShortlist = () => {
    setIsWishlistOpen(false);
    openFittingModal(savedProducts);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Saved Looks Shortlist"
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex justify-end"
      onClick={() => setIsWishlistOpen(false)}
    >
      <div
        className="w-full max-w-xl bg-white h-full flex flex-col border-l border-[#E4E4E0] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Drawer Bar */}
        <div className="px-6 py-4 border-b border-[#E4E4E0] flex items-center justify-between bg-white">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#B48436]">
              <Heart className="w-3.5 h-3.5 fill-current" />
              <span>Shortlist for My Event</span>
            </div>
            <h2 className="font-editorial text-2xl font-medium text-[#111113] mt-0.5">
              Saved Looks ({savedProducts.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsWishlistOpen(false)}
            aria-label="Close saved looks"
            className="p-2 text-[#52525B] hover:text-[#111113] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        {savedProducts.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-10 text-center space-y-4">
            <Heart className="w-10 h-10 text-[#A1A1AA] stroke-[1.25]" />
            <h3 className="font-editorial text-2xl text-[#111113]">
              No looks saved yet
            </h3>
            <p className="text-sm text-[#71717A] max-w-xs leading-relaxed">
              Tap the heart icon on any Occasion Wear, Traditional set, Suit, or Bomber to compare favorites side by side and share your shortlist.
            </p>
            <button
              type="button"
              onClick={() => setIsWishlistOpen(false)}
              className="mt-2 px-6 py-3 bg-[#111113] text-white text-xs font-medium tracking-wider uppercase hover:bg-[#1B365D] transition-colors cursor-pointer"
            >
              Explore Collections
            </button>
          </div>
        ) : (
          <>
            <div className="px-6 py-3 bg-[#FAFAFA] border-b border-[#E4E4E0] flex items-center justify-between gap-3">
              <p className="text-xs text-[#52525B]">
                Compare your favorites or send your full shortlist directly to our Isoko Road studio.
              </p>
              <button
                type="button"
                onClick={clearWishlist}
                className="text-[11px] font-medium text-[#71717A] hover:text-[#991B1B] whitespace-nowrap cursor-pointer"
              >
                Clear All
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {savedProducts.map((product) => {
                const isStudioCutout = product.image.startsWith('/assets/aistudio/');
                const singleWaUrl = buildWhatsAppUrl(
                  buildProductInquiryMessage({ product })
                );

                return (
                  <div
                    key={product.id}
                    className="flex gap-4 pb-4 border-b border-[#F4F4F5] items-start"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setIsWishlistOpen(false);
                        setSelectedProduct(product);
                      }}
                      className={`w-22 h-28 shrink-0 overflow-hidden border border-[#E4E4E0] cursor-pointer ${
                        isStudioCutout ? 'bg-white p-1.5' : 'bg-[#F2F2F0]'
                      }`}
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full ${
                          isStudioCutout ? 'object-contain' : 'object-cover object-top'
                        }`}
                      />
                    </button>

                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] font-mono text-[#71717A]">
                            {product.sku} · {product.categoryName}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setIsWishlistOpen(false);
                              setSelectedProduct(product);
                            }}
                            className="text-left text-sm font-semibold text-[#111113] hover:text-[#1B365D] transition-colors leading-snug mt-0.5 cursor-pointer"
                          >
                            {product.name}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => void toggleWishlist(product.id)}
                          aria-label={`Remove ${product.name} from saved looks`}
                          className="text-[#A1A1AA] hover:text-[#991B1B] p-1 shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setIsWishlistOpen(false);
                            setSelectedProduct(product);
                          }}
                          className="h-8 px-3 border border-[#D4D4D8] bg-white text-[#111113] text-[11px] font-medium hover:border-[#111113] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Inspect / Size</span>
                        </button>

                        <a
                          href={singleWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Chat on WhatsApp 07032802844"
                          className="h-8 px-3 border border-[#14532D] bg-[#F0FDF4] text-[#14532D] text-[11px] font-medium hover:bg-[#14532D] hover:text-white transition-colors inline-flex items-center gap-1.5"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span className="font-mono tabular-nums">07032802844</span>
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer Shortlist Actions */}
            <div className="p-6 border-t border-[#E4E4E0] bg-[#FAFAFA] space-y-2.5">
              <a
                href={shortlistWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-4 bg-[#14532D] text-white text-xs font-semibold tracking-wider uppercase hover:bg-[#166534] transition-colors inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Send Full Shortlist on WhatsApp ({savedProducts.length})</span>
              </a>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleBookFittingForShortlist}
                  className="py-3 px-3 bg-[#111113] text-white text-xs font-medium tracking-wide uppercase hover:bg-[#1B365D] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Book Fitting for Looks</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyShortlist()}
                  className="py-3 px-3 border border-[#D4D4D8] bg-white text-[#111113] text-xs font-medium tracking-wide uppercase hover:border-[#111113] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedAll ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#14532D]" />
                      <span>Shortlist Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy to Share</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
