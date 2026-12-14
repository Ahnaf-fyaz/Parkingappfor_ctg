import React, { useEffect, useState, useCallback } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Bell,
  Building2,
  CalendarCheck,
  Clock,
  DollarSign,
  LayoutDashboard,
  PlusCircle,
  Star,
  Upload,
} from 'lucide-react';
import { api, type BookingSummary, type SpaceItem } from '../services/api.ts';
import {
  CURATED_SPACE_IMAGES,
  formatBDT,
  formatDateTime,
  statusTextClass,
} from '../utils/format.ts';
import type { AppRoute } from '../components/Navbar.tsx';
import { DashboardLayout } from '../layouts/DashboardLayout.tsx';
import { ConfirmModal } from '../components/ConfirmModal.tsx';
import { ImageWithFallback } from '../components/ImageWithFallback.tsx';

export const OwnerDashboard: React.FC<{ onNavigate: (route: AppRoute) => void }> = ({ onNavigate }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [spaces, setSpaces] = useState<SpaceItem[]>([]);
  const [categories, setCategories] = useState<Array<{ id: number; name: string }>>([]);
  const [bookings, setBookings] = useState<BookingSummary[]>([]);
  const [summary, setSummary] = useState({
    total_listings: 0,
    active_listings: 0,
    pending_requests: 0,
    confirmed_reservations: 0,
    total_earnings: 0,
  });
  const [monthlyRevenue, setMonthlyRevenue] = useState<
    Array<{ month_label: string; total_bookings: number; gross_revenue: number; platform_fees: number; net_payout: number }>
  >([]);
  const [reviews, setReviews] = useState<
    Array<{ id: number; rating: number; comment: string; created_at: string; space_title: string; renter_name: string }>
  >([]);
  const [notifications, setNotifications] = useState<
    Array<{ id: number; title: string; message: string; is_read: boolean; created_at: string }>
  >([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Add/Edit Listing Form
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState(1);
  const [formArea, setFormArea] = useState('GEC Circle');
  const [formAddress, setFormAddress] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formPriceHour, setFormPriceHour] = useState(90);
  const [formPriceDay, setFormPriceDay] = useState(650);
  const [formTotalSlots, setFormTotalSlots] = useState(3);
  const [formParkingType, setFormParkingType] = useState<'covered' | 'open' | 'basement' | 'driveway'>('covered');
  const [formVehicleSize, setFormVehicleSize] = useState('Sedan / SUV');
  const [formAmenities, setFormAmenities] = useState('CCTV, 24/7 Guard, Covered Roof');
  const [formAvailable, setFormAvailable] = useState(true);
  const [formImages, setFormImages] = useState<string[]>([CURATED_SPACE_IMAGES[0].url]);
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingSpace, setSavingSpace] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<SpaceItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [sRes, bRes, cRes, nRes] = await Promise.all([
        api.spaces.my(),
        api.bookings.owner(),
        api.spaces.categories(),
        api.notifications.list(),
      ]);
      setSpaces(sRes.spaces);
      setBookings(bRes.bookings);
      setSummary(bRes.summary);
      setMonthlyRevenue(bRes.monthlyRevenue);
      setReviews(bRes.reviews);
      setCategories(cRes.categories);
      setNotifications(nRes.notifications);
      setUnreadCount(nRes.unreadCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load owner dashboard');
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const startNewListing = () => {
    setEditingId(null);
    setFormTitle('');
    setFormCategory(categories[0]?.id || 1);
    setFormArea('GEC Circle');
    setFormAddress('');
    setFormDescription('');
    setFormPriceHour(90);
    setFormPriceDay(650);
    setFormTotalSlots(2);
    setFormParkingType('covered');
    setFormVehicleSize('Sedan / SUV');
    setFormAmenities('CCTV, 24/7 Guard');
    setFormAvailable(true);
    setFormImages([CURATED_SPACE_IMAGES[0].url]);
    setActiveTab('add-space');
  };

  const startEditListing = (space: SpaceItem) => {
    setEditingId(space.space_id);
    setFormTitle(space.title);
    setFormCategory(space.category_id);
    setFormArea(space.area);
    setFormAddress(space.address);
    setFormDescription(space.description);
    setFormPriceHour(space.price_per_hour);
    setFormPriceDay(space.price_per_day);
    setFormTotalSlots(space.total_slots);
    setFormParkingType(space.parking_type as 'covered' | 'open' | 'basement' | 'driveway');
    setFormVehicleSize(space.vehicle_size);
    setFormAmenities(space.amenities);
    setFormAvailable(space.is_available);
    setFormImages(
      space.images && space.images.length > 0
        ? space.images.map((i) => i.imageUrl)
        : space.primary_image ? [space.primary_image] : [CURATED_SPACE_IMAGES[0].url],
    );
    setActiveTab('add-space');
  };

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setError(null);
    try {
      const res = await api.spaces.uploadImage(file);
      setFormImages((prev) => [...prev, res.url]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveSpace = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSavingSpace(true);
    try {
      const payload = {
        categoryId: Number(formCategory),
        title: formTitle,
        description: formDescription,
        address: formAddress,
        area: formArea,
        pricePerHour: Number(formPriceHour),
        pricePerDay: Number(formPriceDay),
        totalSlots: Number(formTotalSlots),
        parkingType: formParkingType,
        vehicleSize: formVehicleSize,
        amenities: formAmenities,
        isAvailable: formAvailable,
        images: formImages.length ? formImages : [CURATED_SPACE_IMAGES[0].url],
      };

      if (editingId) {
        await api.spaces.update(editingId, payload);
        setSuccessMsg('Parking listing updated successfully.');
      } else {
        await api.spaces.create(payload);
        setSuccessMsg('New parking space published to ParkChattogram.');
      }
      await loadData();
      setActiveTab('spaces');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save listing');
    } finally {
      setSavingSpace(false);
    }
  };

  const handleDeleteSpace = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.spaces.delete(deleteTarget.space_id);
      setDeleteTarget(null);
      setSuccessMsg('Parking listing deleted.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete listing');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleBookingAction = async (bookingId: number, status: 'confirmed' | 'rejected' | 'completed') => {
    setError(null);
    try {
      await api.bookings.updateStatus(bookingId, status);
      setSuccessMsg(`Booking marked as ${status}.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update booking');
    }
  };

  const pendingRequests = bookings.filter((b) => b.booking_status === 'pending');

  return (
    <DashboardLayout
      title="Owner Dashboard"
      subtitle="Manage your Chattogram parking properties, approve booking requests, and track net earnings."
      activeId={activeTab}
      onSelect={setActiveTab}
      onNavigate={onNavigate}
      items={[
        { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
        { id: 'spaces', label: 'My Parking Spaces', icon: <Building2 className="h-4 w-4" />, badge: spaces.length },
        { id: 'add-space', label: editingId ? 'Edit Listing' : 'Add Parking Space', icon: <PlusCircle className="h-4 w-4" /> },
        { id: 'requests', label: 'Booking Requests', icon: <Clock className="h-4 w-4" />, badge: pendingRequests.length },
        { id: 'history', label: 'Reservation History', icon: <CalendarCheck className="h-4 w-4" /> },
        { id: 'earnings', label: 'Earnings & Reports', icon: <DollarSign className="h-4 w-4" /> },
        { id: 'notifications', label: 'Notifications', icon: <Bell className="h-4 w-4" />, badge: unreadCount },
      ]}
      headerAction={
        <button
          type="button"
          onClick={startNewListing}
          className="rounded-lg bg-blue-800 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-900 cursor-pointer whitespace-nowrap"
        >
          + Add New Space
        </button>
      }
    >
      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="text-xs underline cursor-pointer">Dismiss</button>
        </div>
      )}
      {successMsg && (
        <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 flex items-center justify-between">
          <span>{successMsg}</span>
          <button type="button" onClick={() => setSuccessMsg(null)} className="text-xs underline cursor-pointer">Dismiss</button>
        </div>
      )}

      {/* 5 Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Listings</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{summary.total_listings}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Active Listings</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{summary.active_listings}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Pending Requests</p>
          <p className="mt-2 text-2xl font-bold text-amber-700 tabular-nums">{summary.pending_requests}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Confirmed Reservations</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{summary.confirmed_reservations}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Net Earnings</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">{formatBDT(summary.total_earnings)}</p>
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="mt-8 space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Monthly Revenue Chart */}
            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">Monthly Revenue (Net Payout in BDT)</h2>
              <p className="text-xs text-slate-500 mt-0.5">Calculated via PostgreSQL stored function generate_owner_revenue_report</p>
              <div className="mt-4 h-64 w-full">
                {monthlyRevenue.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-slate-500">
                    No monthly revenue data yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyRevenue}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="month_label" tick={{ fontSize: 12, fill: '#475569' }} />
                      <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                      <Tooltip formatter={(val: unknown) => formatBDT(Number(val))} />
                      <Bar dataKey="net_payout" name="Net Payout" fill="#1e40af" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Recent Booking Requests */}
            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">Recent Booking Requests</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('requests')}
                  className="text-xs font-medium text-blue-800 hover:underline cursor-pointer"
                >
                  Manage all
                </button>
              </div>
              <div className="mt-4 divide-y divide-slate-100">
                {pendingRequests.length === 0 ? (
                  <p className="py-6 text-sm text-slate-500">No pending approval requests.</p>
                ) : (
                  pendingRequests.slice(0, 4).map((b) => (
                    <div key={b.booking_id} className="py-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-900">{b.space_title}</span>
                        <span className="text-xs font-bold text-slate-900 tabular-nums">{formatBDT(b.total_amount)}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {b.renter_name} · {formatDateTime(b.start_time)}
                      </p>
                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleBookingAction(b.booking_id, 'confirmed')}
                          className="rounded bg-emerald-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-800 cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleBookingAction(b.booking_id, 'rejected')}
                          className="rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Listing Performance */}
            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">Listing Performance</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2 font-semibold">Space</th>
                      <th className="py-2 font-semibold">Area</th>
                      <th className="py-2 font-semibold text-right">Bookings</th>
                      <th className="py-2 font-semibold text-right">Rating</th>
                      <th className="py-2 font-semibold text-right">Net Earnings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {spaces.map((s) => (
                      <tr key={s.space_id}>
                        <td className="py-2.5 font-medium text-slate-900">{s.title}</td>
                        <td className="py-2.5 text-slate-600">{s.area}</td>
                        <td className="py-2.5 text-right tabular-nums">{s.confirmed_booking_count}</td>
                        <td className="py-2.5 text-right tabular-nums">{Number(s.avg_rating || 0).toFixed(1)}</td>
                        <td className="py-2.5 text-right font-semibold text-slate-900 tabular-nums">{formatBDT(s.total_earnings)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Customer Reviews */}
            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">Customer Reviews</h2>
              <div className="mt-4 divide-y divide-slate-100">
                {reviews.length === 0 ? (
                  <p className="py-4 text-xs text-slate-500">No reviews received yet.</p>
                ) : (
                  reviews.slice(0, 5).map((r) => (
                    <div key={r.id} className="py-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-900">{r.renter_name}</span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 tabular-nums">
                          <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                          {r.rating}.0
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">{r.space_title}</p>
                      <p className="mt-1 text-xs text-slate-600">{r.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'spaces' && (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {spaces.map((s) => (
            <div key={s.space_id} className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col">
              <div className="aspect-[4/3] w-full bg-slate-100">
                <ImageWithFallback
                  src={s.primary_image || s.images?.[0]?.imageUrl}
                  alt={s.title}
                  title={s.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{s.area} · {s.total_slots} bays</span>
                    <span className={s.is_available ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                      {s.is_available ? 'Available' : 'Paused'}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold text-slate-900">{s.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">{s.address}</p>
                  <p className="mt-2 text-sm font-semibold text-slate-900 tabular-nums">
                    {formatBDT(s.price_per_hour)}/hr · {formatBDT(s.price_per_day)}/day
                  </p>
                </div>

                <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => startEditListing(s)}
                    className="flex-1 rounded-lg border border-slate-200 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.spaces.update(s.space_id, { isAvailable: !s.is_available });
                      await loadData();
                    }}
                    className="flex-1 rounded-lg border border-slate-200 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {s.is_available ? 'Pause' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(s)}
                    className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'add-space' && (
        <form onSubmit={handleSaveSpace} className="mt-8 max-w-3xl rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <h2 className="text-lg font-semibold text-slate-900">
            {editingId ? 'Edit Parking Listing' : 'Add New Parking Space'}
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Listing Title</label>
              <input
                type="text"
                required
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="e.g. GEC Circle Covered Tower Bay"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Chattogram Area</label>
              <select
                value={formArea}
                onChange={(e) => setFormArea(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {['GEC Circle', 'Agrabad', 'Khulshi', 'Nasirabad', 'Panchlaish', 'Muradpur', 'Halishahar'].map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Parking Type</label>
              <select
                value={formParkingType}
                onChange={(e) => setFormParkingType(e.target.value as 'covered' | 'open' | 'basement' | 'driveway')}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="covered">Covered Garage</option>
                <option value="basement">Basement Parking</option>
                <option value="open">Gated Open Lot</option>
                <option value="driveway">Private Driveway</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Street Address</label>
            <input
              type="text"
              required
              value={formAddress}
              onChange={(e) => setFormAddress(e.target.value)}
              placeholder="House 14, O.R. Nizam Road, Chattogram"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Description</label>
            <textarea
              required
              rows={3}
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              placeholder="Describe gate access, guard hours, ramp clearance, and nearby landmarks..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Hourly Rate (BDT)</label>
              <input
                type="number"
                required
                min={20}
                value={formPriceHour}
                onChange={(e) => setFormPriceHour(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Daily Rate (BDT)</label>
              <input
                type="number"
                required
                min={100}
                value={formPriceDay}
                onChange={(e) => setFormPriceDay(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Total Parking Bays</label>
              <input
                type="number"
                required
                min={1}
                value={formTotalSlots}
                onChange={(e) => setFormTotalSlots(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Vehicle Compatibility</label>
              <input
                type="text"
                required
                value={formVehicleSize}
                onChange={(e) => setFormVehicleSize(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Amenities</label>
              <input
                type="text"
                required
                value={formAmenities}
                onChange={(e) => setFormAmenities(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Multi-Image Manager */}
          <div className="border-t border-slate-100 pt-4">
            <label className="block text-xs font-medium text-slate-600 mb-2">Listing Photos (Multiple Images Supported)</label>
            <div className="flex flex-wrap gap-2 mb-3">
              {CURATED_SPACE_IMAGES.map((img) => (
                <button
                  key={img.url}
                  type="button"
                  onClick={() => {
                    if (!formImages.includes(img.url)) setFormImages((p) => [...p, img.url]);
                  }}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  + {img.label}
                </button>
              ))}
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-800 cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                <span>{uploadingImage ? 'Uploading...' : 'Upload Image File'}</span>
                <input type="file" accept="image/*" onChange={handleImageFileUpload} className="hidden" />
              </label>
            </div>

            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={customImageUrl}
                onChange={(e) => setCustomImageUrl(e.target.value)}
                placeholder="Or paste custom image path/URL..."
                className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (customImageUrl.trim()) {
                    setFormImages((p) => [...p, customImageUrl.trim()]);
                    setCustomImageUrl('');
                  }
                }}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Add URL
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {formImages.map((url, idx) => (
                <div key={idx} className="relative rounded-lg border border-slate-200 overflow-hidden aspect-[4/3]">
                  <ImageWithFallback src={url} alt={`Preview ${idx + 1}`} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setFormImages((p) => p.filter((_, i) => i !== idx))}
                    className="absolute right-1 top-1 rounded bg-slate-900/75 px-1.5 py-0.5 text-[10px] text-white cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={formAvailable}
              onChange={(e) => setFormAvailable(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>Available for immediate bookings</span>
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setActiveTab('spaces')}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingSpace}
              className="rounded-lg bg-blue-800 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-900 cursor-pointer"
            >
              {savingSpace ? 'Saving...' : editingId ? 'Update Listing' : 'Publish Listing'}
            </button>
          </div>
        </form>
      )}

      {(activeTab === 'requests' || activeTab === 'history') && (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              {activeTab === 'requests' ? 'Pending Booking Requests' : 'All Reservation History'}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Code</th>
                  <th className="px-4 py-3 font-semibold">Space</th>
                  <th className="px-4 py-3 font-semibold">Renter & Vehicle</th>
                  <th className="px-4 py-3 font-semibold">Window</th>
                  <th className="px-4 py-3 font-semibold text-right">Amount</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(activeTab === 'requests' ? pendingRequests : bookings).map((b) => (
                  <tr key={b.booking_id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">{b.booking_code}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{b.space_title}</td>
                    <td className="px-4 py-3">
                      <p className="text-slate-900">{b.renter_name}</p>
                      <p className="text-[11px] text-slate-500">{b.vehicle_model} · {b.vehicle_plate}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 tabular-nums whitespace-nowrap">
                      <div>{formatDateTime(b.start_time)}</div>
                      <div className="text-[11px] text-slate-400">to {formatDateTime(b.end_time)}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900 tabular-nums">{formatBDT(b.total_amount)}</td>
                    <td className={`px-4 py-3 capitalize ${statusTextClass(b.booking_status)}`}>{b.booking_status}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {b.booking_status === 'pending' && (
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleBookingAction(b.booking_id, 'confirmed')}
                            className="rounded bg-emerald-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-800 cursor-pointer"
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => handleBookingAction(b.booking_id, 'rejected')}
                            className="rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                      {b.booking_status === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => handleBookingAction(b.booking_id, 'completed')}
                          className="rounded bg-blue-800 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-900 cursor-pointer"
                        >
                          Mark Completed
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'earnings' && (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">Owner Earnings Report (BDT)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Month</th>
                  <th className="px-4 py-3 font-semibold text-right">Bookings</th>
                  <th className="px-4 py-3 font-semibold text-right">Gross Revenue</th>
                  <th className="px-4 py-3 font-semibold text-right">Platform Fee (10%)</th>
                  <th className="px-4 py-3 font-semibold text-right">Net Owner Payout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthlyRevenue.map((m) => (
                  <tr key={m.month_label}>
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">{m.month_label}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{m.total_bookings}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatBDT(m.gross_revenue)}</td>
                    <td className="px-4 py-3 text-right text-slate-600 tabular-nums">{formatBDT(m.platform_fees)}</td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-700 tabular-nums">{formatBDT(m.net_payout)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Owner Notifications</h2>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={async () => { await api.notifications.markAllRead(); await loadData(); }}
                className="text-xs font-medium text-blue-800 hover:underline cursor-pointer"
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="divide-y divide-slate-100">
            {notifications.map((n) => (
              <div key={n.id} className="flex items-start justify-between gap-4 px-6 py-4">
                <div>
                  <p className={`text-sm font-semibold ${n.is_read ? 'text-slate-700' : 'text-blue-800'}`}>{n.title}</p>
                  <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                  <p className="mt-1 text-[11px] text-slate-400">{formatDateTime(n.created_at)}</p>
                </div>
                {!n.is_read && (
                  <button
                    type="button"
                    onClick={async () => { await api.notifications.markRead(n.id); await loadData(); }}
                    className="rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        destructive
        loading={deleting}
        title="Delete Parking Space"
        message={`Are you sure you want to permanently remove "${deleteTarget?.title}"? Listings with active or pending bookings cannot be deleted.`}
        confirmLabel="Delete Space"
        onConfirm={handleDeleteSpace}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
};
