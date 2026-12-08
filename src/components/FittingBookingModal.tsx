import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Copy,
  MapPin,
  MessageCircle,
  Plus,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { FittingAppointment, FittingSessionMode } from '../types/josy';
import {
  buildFittingWhatsAppMessage,
  buildWhatsAppUrl,
  copyTextToClipboard,
  STUDIO_ADDRESS,
  STUDIO_PHONE_DISPLAY,
} from '../lib/concierge';

const TIME_SLOTS = [
  '10:00 AM',
  '11:30 AM',
  '1:00 PM',
  '2:30 PM',
  '4:00 PM',
  '5:30 PM',
];

const OCCASION_OPTIONS = [
  'Wedding / Couple Set',
  'Nigerian Traditional Ceremony',
  'Corporate & Executive Suiting',
  'Owambe / Dinner / Gala',
  'Ready-to-Wear & General Wardrobe',
];

function getDefaultNextBusinessDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  // Skip Sunday
  if (d.getDay() === 0) {
    d.setDate(d.getDate() + 1);
  }
  return d.toISOString().slice(0, 10);
}

export function FittingBookingModal() {
  const {
    isFittingModalOpen,
    closeFittingModal,
    fittingPrefillProducts,
    wishlistIds,
    products,
    user,
    fittingAppointments,
    bookFittingAppointment,
    showToast,
  } = useStore();

  const [mode, setMode] = useState<FittingSessionMode>('IN_STUDIO');
  const [date, setDate] = useState<string>(getDefaultNextBusinessDate);
  const [timeSlot, setTimeSlot] = useState<string>('11:30 AM');
  const [occasion, setOccasion] = useState<string>(OCCASION_OPTIONS[0]);
  const [clientName, setClientName] = useState<string>('');
  const [clientPhone, setClientPhone] = useState<string>('+234 ');
  const [clientEmail, setClientEmail] = useState<string>('');
  const [cityOrLocation, setCityOrLocation] = useState<string>('Ughelli, Delta State');
  const [notes, setNotes] = useState<string>('');
  const [linkedOutfits, setLinkedOutfits] = useState<
    Array<{ id: string; name: string; sku: string; image: string }>
  >([]);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<FittingAppointment | null>(null);
  const [copiedConfirm, setCopiedConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const savedWishlistProducts = useMemo(() => {
    const map = new Map(products.map((p) => [p.id, p]));
    return wishlistIds
      .map((id) => map.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
  }, [wishlistIds, products]);

  // Reset / sync prefilled fields when modal opens
  useEffect(() => {
    if (!isFittingModalOpen) return;
    setConfirmed(null);
    setErrorMsg(null);
    setDate(getDefaultNextBusinessDate());
    if (user?.displayName && !clientName) setClientName(user.displayName);
    if (user?.email && !clientEmail) setClientEmail(user.email);
    setLinkedOutfits(
      fittingPrefillProducts.map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        image: p.image,
      }))
    );
  }, [isFittingModalOpen, fittingPrefillProducts, user]);

  useEffect(() => {
    if (!isFittingModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeFittingModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFittingModalOpen, closeFittingModal]);

  if (!isFittingModalOpen) return null;

  const handleModeSwitch = (nextMode: FittingSessionMode) => {
    setMode(nextMode);
    if (nextMode === 'IN_STUDIO' && (!cityOrLocation || cityOrLocation === 'Lagos / Abuja / Diaspora')) {
      setCityOrLocation('Ughelli, Delta State');
    } else if (nextMode === 'VIRTUAL_VIDEO' && cityOrLocation === 'Ughelli, Delta State') {
      setCityOrLocation('Lagos / Abuja / Diaspora');
    }
  };

  const handleAttachWishlist = () => {
    setLinkedOutfits((prev) => {
      const existing = new Set(prev.map((i) => i.id));
      const added = savedWishlistProducts
        .filter((p) => !existing.has(p.id))
        .map((p) => ({ id: p.id, name: p.name, sku: p.sku, image: p.image }));
      return [...prev, ...added].slice(0, 12);
    });
  };

  const handleRemoveLinked = (id: string) => {
    setLinkedOutfits((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (clientName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (clientPhone.replace(/[^0-9+]/g, '').length < 7) {
      setErrorMsg('Please enter a valid phone or WhatsApp number.');
      return;
    }
    if (!date) {
      setErrorMsg('Please select a preferred appointment date.');
      return;
    }

    setSubmitting(true);
    try {
      const booking = await bookFittingAppointment({
        mode,
        date,
        timeSlot,
        occasion,
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim() || user?.email || 'client@josytextile.com',
        clientPhone: clientPhone.trim(),
        cityOrLocation: cityOrLocation.trim() || (mode === 'IN_STUDIO' ? 'Ughelli, Delta State' : 'Virtual Video'),
        notes: notes.trim(),
        linkedOutfits,
      });
      setConfirmed(booking);
    } catch {
      setErrorMsg('Could not submit right now. Please try again or reach us on WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  };

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Book a Fitting or Virtual Measurement Session"
      className="fixed inset-0 z-[55] bg-black/60 backdrop-blur-xs flex items-center justify-center p-0 sm:p-6 overflow-y-auto"
      onClick={closeFittingModal}
    >
      <div
        className="bg-white w-full max-w-3xl max-h-full sm:max-h-[92vh] overflow-y-auto border border-[#E4E4E0] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 sm:px-8 py-5 border-b border-[#E4E4E0] flex items-start justify-between gap-4 bg-white sticky top-0 z-10">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#B48436]">
              Josy Textile Atelier Concierge
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#111113] mt-1">
              Book a Fitting or Virtual Measurement
            </h2>
            <p className="text-xs text-[#52525B] mt-1">
              In-person tailoring at Isoko Road, Ughelli or guided video measurement from Lagos, Abuja &amp; worldwide.
            </p>
          </div>
          <button
            type="button"
            onClick={closeFittingModal}
            aria-label="Close fitting booking modal"
            className="p-2 text-[#52525B] hover:text-[#111113] border border-[#E4E4E0] hover:border-[#111113] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Confirmed State */}
        {confirmed ? (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="p-5 bg-[#F0FDF4] border border-[#BBF7D0] space-y-2">
              <div className="flex items-center gap-2 text-[#14532D] text-xs font-semibold uppercase tracking-wider">
                <Check className="w-4 h-4" />
                <span>Appointment Reserved</span>
              </div>
              <p className="font-editorial text-2xl text-[#111113]">
                Reference {confirmed.bookingCode}
              </p>
              <p className="text-xs text-[#3F3F46] leading-relaxed">
                Our Isoko Road concierge team has logged your{' '}
                <strong>
                  {confirmed.mode === 'IN_STUDIO'
                    ? 'In-Person Studio Fitting'
                    : 'Virtual Video Measurement Session'}
                </strong>{' '}
                for <span className="font-mono">{confirmed.date}</span> at{' '}
                <span className="font-mono">{confirmed.timeSlot} WAT</span>. Tap below to send an instant confirmation message on WhatsApp.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs border border-[#E4E4E0] p-4 bg-[#FAFAFA]">
              <div>
                <p className="text-[#71717A] uppercase font-mono text-[10px]">Session Type</p>
                <p className="font-medium text-[#111113] mt-0.5">
                  {confirmed.mode === 'IN_STUDIO'
                    ? `In-Person — ${STUDIO_ADDRESS}`
                    : 'WhatsApp Video / Zoom Measurement'}
                </p>
              </div>
              <div>
                <p className="text-[#71717A] uppercase font-mono text-[10px]">Date &amp; Time</p>
                <p className="font-medium font-mono text-[#111113] mt-0.5">
                  {confirmed.date} · {confirmed.timeSlot} WAT
                </p>
              </div>
              <div>
                <p className="text-[#71717A] uppercase font-mono text-[10px]">Client</p>
                <p className="font-medium text-[#111113] mt-0.5">
                  {confirmed.clientName} ({confirmed.clientPhone})
                </p>
              </div>
              <div>
                <p className="text-[#71717A] uppercase font-mono text-[10px]">Occasion</p>
                <p className="font-medium text-[#111113] mt-0.5">{confirmed.occasion}</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href={buildWhatsAppUrl(buildFittingWhatsAppMessage(confirmed))}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-3.5 px-5 bg-[#14532D] text-white text-xs font-semibold tracking-wider uppercase hover:bg-[#166534] transition-colors inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Confirm Instantly on WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={async () => {
                  const ok = await copyTextToClipboard(buildFittingWhatsAppMessage(confirmed));
                  if (ok) {
                    setCopiedConfirm(true);
                    showToast('Booking confirmation copied');
                    window.setTimeout(() => setCopiedConfirm(false), 2400);
                  }
                }}
                className="py-3.5 px-4 border border-[#D4D4D8] bg-white text-[#111113] text-xs font-medium tracking-wider uppercase hover:border-[#111113] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedConfirm ? <Check className="w-3.5 h-3.5 text-[#14532D]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedConfirm ? 'Copied' : 'Copy Details'}</span>
              </button>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-[#E4E4E0]">
              <button
                type="button"
                onClick={() => setConfirmed(null)}
                className="text-xs font-medium text-[#1B365D] hover:underline cursor-pointer"
              >
                Book Another Session
              </button>
              <button
                type="button"
                onClick={closeFittingModal}
                className="px-5 py-2.5 bg-[#111113] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#1B365D] transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
            {/* Step 1: Session Mode Toggle */}
            <div className="space-y-2.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#27272A]">
                1. Choose Fitting Format
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleModeSwitch('IN_STUDIO')}
                  className={`p-4 text-left border transition-colors cursor-pointer ${
                    mode === 'IN_STUDIO'
                      ? 'border-[#111113] bg-[#111113] text-white'
                      : 'border-[#D4D4D8] bg-white text-[#111113] hover:border-[#111113]'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <MapPin className="w-4 h-4 text-[#B48436]" />
                    <span>In-Person Studio Fitting</span>
                  </div>
                  <p
                    className={`text-[11px] mt-1.5 leading-relaxed ${
                      mode === 'IN_STUDIO' ? 'text-[#D4D4D8]' : 'text-[#52525B]'
                    }`}
                  >
                    Flagship Atelier · Isoko Road, Ughelli, Delta State. Live measurements &amp; physical swatch viewing.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleModeSwitch('VIRTUAL_VIDEO')}
                  className={`p-4 text-left border transition-colors cursor-pointer ${
                    mode === 'VIRTUAL_VIDEO'
                      ? 'border-[#1B365D] bg-[#1B365D] text-white'
                      : 'border-[#D4D4D8] bg-white text-[#111113] hover:border-[#1B365D]'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <Video className="w-4 h-4 text-[#B48436]" />
                    <span>Virtual Video Measurement</span>
                  </div>
                  <p
                    className={`text-[11px] mt-1.5 leading-relaxed ${
                      mode === 'VIRTUAL_VIDEO' ? 'text-[#CBD5E1]' : 'text-[#52525B]'
                    }`}
                  >
                    15-min WhatsApp Video or Zoom guidance with our master tailor for Lagos, Abuja &amp; Diaspora clients.
                  </p>
                </button>
              </div>
            </div>

            {/* Step 2: Date & Time Window */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-5 space-y-2">
                <label
                  htmlFor="fitting-date"
                  className="text-xs font-semibold uppercase tracking-wider text-[#27272A] flex items-center gap-1.5"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#B48436]" />
                  <span>2. Preferred Date</span>
                </label>
                <input
                  id="fitting-date"
                  type="date"
                  min={todayIso}
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full h-11 px-3.5 border border-[#D4D4D8] bg-white text-sm text-[#111113] font-mono focus:outline-none focus:border-[#111113]"
                />
                <p className="text-[11px] text-[#71717A]">
                  Open Monday – Saturday · 9:00 AM – 6:30 PM WAT
                </p>
              </div>

              <div className="sm:col-span-7 space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#27272A] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#B48436]" />
                  <span>3. Time Window (WAT)</span>
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setTimeSlot(slot)}
                      className={`h-10 text-xs font-mono border transition-colors cursor-pointer ${
                        timeSlot === slot
                          ? 'bg-[#111113] text-white border-[#111113]'
                          : 'bg-white text-[#27272A] border-[#D4D4D8] hover:border-[#111113]'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Step 3: Occasion & Linked Outfits */}
            <div className="space-y-3">
              <label
                htmlFor="fitting-occasion"
                className="text-xs font-semibold uppercase tracking-wider text-[#27272A] block"
              >
                4. Occasion / Garment Focus
              </label>
              <select
                id="fitting-occasion"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                className="w-full h-11 px-3.5 border border-[#D4D4D8] bg-white text-sm text-[#111113] focus:outline-none focus:border-[#111113]"
              >
                {OCCASION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>

              {/* Linked Outfits Preview */}
              {(linkedOutfits.length > 0 || savedWishlistProducts.length > 0) && (
                <div className="p-3.5 bg-[#FAFAFA] border border-[#E4E4E0] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[#52525B]">
                      Attached Reference Outfits ({linkedOutfits.length})
                    </span>
                    {savedWishlistProducts.length > 0 && (
                      <button
                        type="button"
                        onClick={handleAttachWishlist}
                        className="text-[11px] font-medium text-[#1B365D] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Attach Saved Looks ({savedWishlistProducts.length})</span>
                      </button>
                    )}
                  </div>
                  {linkedOutfits.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {linkedOutfits.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-2 bg-white border border-[#E4E4E0] pr-2 text-xs"
                        >
                          <img
                            src={item.image}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="w-8 h-10 object-cover bg-[#F2F2F0]"
                          />
                          <span className="max-w-[170px] truncate text-[#111113] font-medium">
                            {item.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveLinked(item.id)}
                            aria-label={`Remove ${item.name}`}
                            className="text-[#A1A1AA] hover:text-[#991B1B] cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Step 4: Client Details */}
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#27272A]">
                5. Your Contact Details
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Full Name *"
                  className="h-11 px-3.5 border border-[#D4D4D8] text-sm text-[#111113] focus:outline-none focus:border-[#111113]"
                />
                <input
                  type="tel"
                  required
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="WhatsApp / Phone Number *"
                  className="h-11 px-3.5 border border-[#D4D4D8] text-sm text-[#111113] focus:outline-none focus:border-[#111113]"
                />
                <input
                  type="email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="Email Address (Optional)"
                  className="h-11 px-3.5 border border-[#D4D4D8] text-sm text-[#111113] focus:outline-none focus:border-[#111113]"
                />
                <input
                  type="text"
                  value={cityOrLocation}
                  onChange={(e) => setCityOrLocation(e.target.value)}
                  placeholder="City / Country (e.g. Warri, Lagos, London)"
                  className="h-11 px-3.5 border border-[#D4D4D8] text-sm text-[#111113] focus:outline-none focus:border-[#111113]"
                />
              </div>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Event date, couple/group count, fabric preferences, or special tailoring notes..."
                className="w-full p-3.5 border border-[#D4D4D8] text-sm text-[#111113] focus:outline-none focus:border-[#111113] resize-none"
              />
            </div>

            {errorMsg && (
              <p className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5">
                {errorMsg}
              </p>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#E4E4E0]">
              <p className="text-[11px] text-[#71717A]">
                Direct Concierge Line: <span className="font-mono text-[#111113]">{STUDIO_PHONE_DISPLAY}</span>
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="px-7 py-3.5 bg-[#111113] text-white text-xs font-semibold tracking-wider uppercase hover:bg-[#1B365D] transition-colors disabled:bg-[#A1A1AA] cursor-pointer"
              >
                {submitting ? 'Scheduling Session...' : 'Reserve Fitting Session'}
              </button>
            </div>

            {/* Recent Scheduled Appointments */}
            {fittingAppointments.length > 0 && (
              <div className="pt-4 border-t border-[#F4F4F5] space-y-2">
                <p className="text-[11px] font-mono uppercase tracking-wider text-[#71717A]">
                  Your Recent Scheduled Sessions ({fittingAppointments.length})
                </p>
                <div className="space-y-2">
                  {fittingAppointments.slice(0, 3).map((apt) => (
                    <div
                      key={apt.id}
                      className="flex flex-wrap items-center justify-between gap-2 text-xs p-2.5 bg-[#FAFAFA] border border-[#E4E4E0]"
                    >
                      <div>
                        <span className="font-mono font-semibold text-[#111113]">
                          {apt.bookingCode}
                        </span>{' '}
                        ·{' '}
                        <span className="text-[#52525B]">
                          {apt.mode === 'IN_STUDIO' ? 'Isoko Road Studio' : 'Virtual Video'} ·{' '}
                          {apt.date} ({apt.timeSlot})
                        </span>
                      </div>
                      <a
                        href={buildWhatsAppUrl(buildFittingWhatsAppMessage(apt))}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-medium text-[#14532D] hover:underline inline-flex items-center gap-1"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
