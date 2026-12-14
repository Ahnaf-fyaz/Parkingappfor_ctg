import React, { useEffect, useState, useMemo } from 'react';
import { ArrowLeft, Car, MapPin, Shield, Star, CheckCircle2 } from 'lucide-react';
import { api, type SpaceItem } from '../services/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { formatBDT, formatDateTime } from '../utils/format.ts';
import type { AppRoute } from '../components/Navbar.tsx';
import { ImageWithFallback } from '../components/ImageWithFallback.tsx';

interface SpaceDetailPageProps {
  spaceId: number;
  onNavigate: (route: AppRoute) => void;
}

function defaultStartISO() {
  const d = new Date(Date.now() + 2 * 3600000);
  d.setMinutes(0, 0, 0);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function defaultEndISO() {
  const d = new Date(Date.now() + 5 * 3600000);
  d.setMinutes(0, 0, 0);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export const SpaceDetailPage: React.FC<SpaceDetailPageProps> = ({ spaceId, onNavigate }) => {
  const { user } = useAuth();
  const [space, setSpace] = useState<SpaceItem | null>(null);
  const [reviews, setReviews] = useState<Array<{ id: number; rating: number; comment: string; created_at: string; renter_name: string }>>([]);
  const [reservedWindows, setReservedWindows] = useState<Array<{ start_time: string; end_time: string; booking_status: string }>>([]);
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Booking form state
  const [pricingMode, setPricingMode] = useState<'hourly' | 'daily'>('hourly');
  const [startTime, setStartTime] = useState(defaultStartISO);
  const [endTime, setEndTime] = useState(defaultEndISO);
  const [vehiclePlate, setVehiclePlate] = useState('Chatto Metro Ga-11-4521');
  const [vehicleModel, setVehicleModel] = useState('Toyota Premio');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [createdBookingId, setCreatedBookingId] = useState<number | null>(null);
  const [createdBookingCode, setCreatedBookingCode] = useState<string | null>(null);

  // Simulated payment inside post-booking drawer
  const [paymentMethod, setPaymentMethod] = useState<'bKash' | 'Nagad' | 'Card' | 'Rocket'>('bKash');
  const [accountRef, setAccountRef] = useState('01911-300201');
  const [paying, setPaying] = useState(false);
  const [paymentSuccessRef, setPaymentSuccessRef] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const res = await api.spaces.get(spaceId);
        if (!active) return;
        setSpace(res.space);
        setReviews(res.reviews);
        setReservedWindows(res.reservedWindows);
        setActiveImage(res.space.images?.[0]?.imageUrl || res.space.primary_image || null);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Space not found');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [spaceId]);

  const estimatedTotal = useMemo(() => {
    if (!space) return 0;
    const s = new Date(startTime).getTime();
    const e = new Date(endTime).getTime();
    if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return 0;
    if (pricingMode === 'daily') {
      const days = Math.max(1, Math.ceil((e - s) / 86400000));
      return days * space.price_per_day;
    }
    const hours = Math.max(1, Math.ceil((e - s) / 3600000));
    return hours * space.price_per_hour;
  }, [space, startTime, endTime, pricingMode]);

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onNavigate({ name: 'auth', mode: 'login' });
      return;
    }
    setBookingError(null);
    setSubmitting(true);
    try {
      const res = await api.bookings.create({
        spaceId,
        vehiclePlate,
        vehicleModel,
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
        pricingMode,
        notes: notes.trim() || undefined,
      });
      setCreatedBookingId(res.booking.booking_id);
      setCreatedBookingCode(res.booking.booking_code);
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Could not complete reservation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePayNow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createdBookingId) return;
    setPaying(true);
    setBookingError(null);
    try {
      const res = await api.payments.create({
        bookingId: createdBookingId,
        paymentMethod,
        accountReference: accountRef,
      });
      setPaymentSuccessRef(String(res.payment.transaction_ref));
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Payment failed');
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-slate-100" />
      </div>
    );
  }

  if (error || !space) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-16 text-center">
        <h2 className="text-xl font-semibold text-slate-900">{error || 'Parking space not found'}</h2>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'search' })}
          className="mt-4 rounded-lg bg-blue-800 px-4 py-2 text-sm font-medium text-white cursor-pointer"
        >
          Back to Search
        </button>
      </div>
    );
  }

  const gallery = space.images && space.images.length > 0
    ? space.images.map((i) => i.imageUrl)
    : space.primary_image ? [space.primary_image] : [];

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <button
        type="button"
        onClick={() => onNavigate({ name: 'search' })}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to all Chattogram spaces</span>
      </button>

      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left: Gallery + Details + Reviews */}
        <div className="lg:col-span-7 space-y-8">
          <div>
            <div className="aspect-[16/10] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              <ImageWithFallback
                src={activeImage}
                alt={space.title}
                title={space.title}
                className="h-full w-full object-cover"
              />
            </div>

            {gallery.length > 1 && (
              <div className="mt-3 flex gap-3 overflow-x-auto">
                {gallery.map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImage(url)}
                    className={`h-20 w-28 shrink-0 overflow-hidden rounded-lg border-2 transition-all cursor-pointer ${
                      activeImage === url ? 'border-blue-800' : 'border-slate-200 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <ImageWithFallback src={url} alt={`${space.title} view ${idx + 1}`} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="border-b border-slate-200 pb-6">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{space.area}, {space.city}</span>
              <span>·</span>
              <span>{space.category_name}</span>
              <span>·</span>
              <span className="capitalize">{space.parking_type} parking</span>
              <span>·</span>
              <span>{space.total_slots} total bays</span>
            </div>

            <h1 className="mt-2 text-3xl font-bold text-slate-900">{space.title}</h1>

            <div className="mt-3 flex flex-wrap items-center gap-6 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-slate-400" />
                {space.address}
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-slate-900 tabular-nums">
                <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
                {Number(space.avg_rating || 0) > 0 ? Number(space.avg_rating).toFixed(1) : 'New'} ({space.review_count} reviews)
              </span>
            </div>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-slate-900">Space Specifications</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{space.description}</p>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3 border-t border-b border-slate-200 py-5">
              <div>
                <p className="text-xs text-slate-500">Vehicle Compatibility</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-900">
                  <Car className="h-4 w-4 text-slate-500" />
                  {space.vehicle_size}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Security & Amenities</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-900">
                  <Shield className="h-4 w-4 text-emerald-700" />
                  {space.amenities}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Hosted By</p>
                <p className="mt-1 text-sm font-medium text-slate-900">{space.owner_name}</p>
              </div>
            </div>
          </div>

          {/* Reserved Windows */}
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Upcoming Reserved Windows</h2>
            {reservedWindows.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No upcoming reservations — all {space.total_slots} bays currently open.</p>
            ) : (
              <div className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                {reservedWindows.map((w, i) => (
                  <div key={i} className="flex items-center justify-between px-4 py-3 text-xs">
                    <span className="font-mono text-slate-700 tabular-nums">
                      {formatDateTime(w.start_time)} → {formatDateTime(w.end_time)}
                    </span>
                    <span className="capitalize font-medium text-amber-700">{w.booking_status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Reviews */}
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Verified Driver Reviews ({reviews.length})</h2>
            {reviews.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No reviews submitted yet for this location.</p>
            ) : (
              <div className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                {reviews.map((r) => (
                  <div key={r.id} className="p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-900">{r.renter_name}</span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                        {r.rating}.0
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-600">{r.comment}</p>
                    <p className="mt-1.5 text-xs text-slate-400">{formatDateTime(r.created_at)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Sticky Contiguous Reservation & Payment Module */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-2xl font-bold text-slate-900 tabular-nums">{formatBDT(space.price_per_hour)}</span>
                <span className="text-sm text-slate-500"> / hour</span>
              </div>
              <span className="text-sm font-medium text-slate-600 tabular-nums">
                {formatBDT(space.price_per_day)} / day
              </span>
            </div>

            {createdBookingId ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                  <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Reservation Requested ({createdBookingCode})</span>
                  </div>
                  <p className="mt-1 text-xs text-emerald-700">
                    Your slot is locked against double-booking. Complete simulated payment below or pay later from your Renter Dashboard.
                  </p>
                </div>

                {paymentSuccessRef ? (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm space-y-2">
                    <p className="font-semibold text-slate-900">Payment Completed</p>
                    <p className="text-xs text-slate-600 font-mono">Ref: {paymentSuccessRef}</p>
                    <button
                      type="button"
                      onClick={() => onNavigate({ name: 'dashboard' })}
                      className="mt-2 w-full rounded-lg bg-blue-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-900 cursor-pointer"
                    >
                      Go to Renter Dashboard
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handlePayNow} className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">Select Payment Method</label>
                      <div className="grid grid-cols-4 gap-2">
                        {(['bKash', 'Nagad', 'Card', 'Rocket'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setPaymentMethod(m)}
                            className={`rounded-lg border py-2 text-xs font-medium cursor-pointer ${
                              paymentMethod === m
                                ? 'border-blue-800 bg-blue-50 text-blue-800'
                                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        {paymentMethod === 'Card' ? 'Card Last 4 Digits' : `${paymentMethod} Wallet Number`}
                      </label>
                      <input
                        type="text"
                        required
                        value={accountRef}
                        onChange={(e) => setAccountRef(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      />
                    </div>

                    {bookingError && (
                      <p className="text-xs text-red-700">{bookingError}</p>
                    )}

                    <div className="flex gap-3">
                      <button
                        type="submit"
                        disabled={paying}
                        className="flex-1 rounded-lg bg-blue-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-900 disabled:opacity-50 cursor-pointer"
                      >
                        {paying ? 'Processing...' : `Pay ${formatBDT(estimatedTotal)}`}
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate({ name: 'dashboard' })}
                        className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Pay Later
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ) : (
              <form onSubmit={handleBookingSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">Pricing Mode</label>
                  <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => setPricingMode('hourly')}
                      className={`rounded-md py-1.5 text-xs font-medium cursor-pointer ${
                        pricingMode === 'hourly' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      Hourly ({formatBDT(space.price_per_hour)})
                    </button>
                    <button
                      type="button"
                      onClick={() => setPricingMode('daily')}
                      className={`rounded-md py-1.5 text-xs font-medium cursor-pointer ${
                        pricingMode === 'daily' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      Daily ({formatBDT(space.price_per_day)})
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Arrival Time</label>
                    <input
                      type="datetime-local"
                      required
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Departure Time</label>
                    <input
                      type="datetime-local"
                      required
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Vehicle Plate</label>
                    <input
                      type="text"
                      required
                      value={vehiclePlate}
                      onChange={(e) => setVehiclePlate(e.target.value)}
                      placeholder="Chatto Metro Ga-11-4521"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Vehicle Model</label>
                    <input
                      type="text"
                      required
                      value={vehicleModel}
                      onChange={(e) => setVehicleModel(e.target.value)}
                      placeholder="Toyota Premio"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Notes for Owner (Optional)</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Arriving from GEC intersection"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
                  <span className="font-medium text-slate-600">Estimated Total</span>
                  <span className="text-xl font-bold text-slate-900 tabular-nums">
                    {estimatedTotal > 0 ? formatBDT(estimatedTotal) : 'Invalid time range'}
                  </span>
                </div>

                {bookingError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    {bookingError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || estimatedTotal <= 0}
                  className="w-full rounded-lg bg-blue-800 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-900 disabled:opacity-50 cursor-pointer"
                >
                  {!user
                    ? 'Sign In to Reserve Bay'
                    : submitting
                      ? 'Reserving Slot...'
                      : 'Request Reservation'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
