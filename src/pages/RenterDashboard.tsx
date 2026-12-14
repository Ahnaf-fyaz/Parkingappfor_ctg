import React, { useEffect, useState, useCallback } from 'react';
import { Bell, Calendar, CheckCircle2, CreditCard, LayoutDashboard, Star, X } from 'lucide-react';
import { api, type BookingSummary } from '../services/api.ts';
import { formatBDT, formatDateTime, formatDuration, statusTextClass } from '../utils/format.ts';
import type { AppRoute } from '../components/Navbar.tsx';
import { DashboardLayout } from '../layouts/DashboardLayout.tsx';
import { ConfirmModal } from '../components/ConfirmModal.tsx';

export const RenterDashboard: React.FC<{ onNavigate: (route: AppRoute) => void }> = ({ onNavigate }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [bookings, setBookings] = useState<BookingSummary[]>([]);
  const [summary, setSummary] = useState({
    active_bookings: 0,
    upcoming_reservations: 0,
    completed_bookings: 0,
    total_spent: 0,
  });
  const [notifications, setNotifications] = useState<
    Array<{ id: number; title: string; message: string; type: string; is_read: boolean; created_at: string }>
  >([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modals
  const [selectedBooking, setSelectedBooking] = useState<BookingSummary | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BookingSummary | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const [payTarget, setPayTarget] = useState<BookingSummary | null>(null);
  const [payMethod, setPayMethod] = useState<'bKash' | 'Nagad' | 'Card' | 'Rocket'>('bKash');
  const [payRef, setPayRef] = useState('01911-300201');
  const [paying, setPaying] = useState(false);

  const [reviewTarget, setReviewTarget] = useState<BookingSummary | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [bRes, nRes] = await Promise.all([api.bookings.my(), api.notifications.list()]);
      setBookings(bRes.bookings);
      setSummary(bRes.summary);
      setNotifications(nRes.notifications);
      setUnreadCount(nRes.unreadCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await api.bookings.cancel(cancelTarget.booking_id);
      setCancelTarget(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cancellation failed');
    } finally {
      setCancelling(false);
    }
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    setPaying(true);
    try {
      await api.payments.create({
        bookingId: payTarget.booking_id,
        paymentMethod: payMethod,
        accountReference: payRef,
      });
      setPayTarget(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed');
    } finally {
      setPaying(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setSubmittingReview(true);
    try {
      await api.reviews.create({
        bookingId: reviewTarget.booking_id,
        rating,
        comment,
      });
      setReviewTarget(null);
      setComment('');
      setRating(5);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleMarkRead = async (id: number) => {
    await api.notifications.markRead(id);
    await loadData();
  };

  const upcomingList = bookings.filter(
    (b) => (b.booking_status === 'pending' || b.booking_status === 'confirmed') && new Date(b.end_time) >= new Date(),
  );

  return (
    <DashboardLayout
      title="Renter Dashboard"
      subtitle="Manage your parking reservations, simulated payments, and completed booking reviews."
      activeId={activeTab}
      onSelect={setActiveTab}
      onNavigate={onNavigate}
      items={[
        { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
        { id: 'bookings', label: 'Booking History', icon: <Calendar className="h-4 w-4" />, badge: upcomingList.length },
        { id: 'notifications', label: 'Notifications', icon: <Bell className="h-4 w-4" />, badge: unreadCount },
      ]}
      headerAction={
        <button
          type="button"
          onClick={() => onNavigate({ name: 'search' })}
          className="rounded-lg bg-blue-800 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-900 cursor-pointer whitespace-nowrap"
        >
          Book New Parking
        </button>
      }
    >
      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="text-xs underline cursor-pointer">Dismiss</button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Active Bookings</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{summary.active_bookings}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Upcoming Reservations</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{summary.upcoming_reservations}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Completed Bookings</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{summary.completed_bookings}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Amount Spent</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{formatBDT(summary.total_spent)}</p>
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-semibold text-slate-900">Upcoming Reservations</h2>
              {upcomingList.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No upcoming reservations. Explore Chattogram parking bays to reserve a slot.</p>
              ) : (
                <div className="mt-4 divide-y divide-slate-100">
                  {upcomingList.map((b) => (
                    <div key={b.booking_id} className="flex flex-wrap items-center justify-between gap-4 py-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{b.space_title}</p>
                        <p className="text-xs text-slate-500">
                          {b.booking_code} · {formatDateTime(b.start_time)} ({formatDuration(b.start_time, b.end_time)})
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-xs capitalize ${statusTextClass(b.booking_status)}`}>{b.booking_status}</span>
                        {b.payment_status !== 'paid' && (
                          <button
                            type="button"
                            onClick={() => setPayTarget(b)}
                            className="rounded-lg bg-blue-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-900 cursor-pointer"
                          >
                            Pay {formatBDT(b.total_amount)}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-semibold text-slate-900">Recent Activity</h2>
              <div className="mt-4 divide-y divide-slate-100">
                {bookings.slice(0, 5).map((b) => (
                  <div key={b.booking_id} className="flex items-center justify-between py-2.5 text-xs">
                    <div>
                      <span className="font-mono font-medium text-slate-700">{b.booking_code}</span>
                      <span className="mx-2 text-slate-300">·</span>
                      <span className="text-slate-800">{b.space_title}</span>
                    </div>
                    <span className={`capitalize ${statusTextClass(b.booking_status)}`}>{b.booking_status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">Recent Notifications</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('notifications')}
                  className="text-xs font-medium text-blue-800 hover:underline cursor-pointer"
                >
                  View all
                </button>
              </div>
              <div className="mt-4 divide-y divide-slate-100">
                {notifications.slice(0, 5).map((n) => (
                  <div key={n.id} className="py-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-xs font-semibold ${n.is_read ? 'text-slate-700' : 'text-blue-800'}`}>{n.title}</p>
                      <span className="text-[11px] text-slate-400">{formatDateTime(n.created_at)}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                  </div>
                ))}
                {notifications.length === 0 && (
                  <p className="py-4 text-xs text-slate-500">No notifications yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {(activeTab === 'bookings' || activeTab === 'overview') && (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Booking History</h2>
            <span className="text-xs text-slate-500 tabular-nums">{bookings.length} records</span>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading bookings...</div>
          ) : bookings.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm text-slate-600">You have not made any parking reservations yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Booking ID</th>
                    <th className="px-4 py-3 font-semibold">Parking Space</th>
                    <th className="px-4 py-3 font-semibold">Rental Period</th>
                    <th className="px-4 py-3 font-semibold text-right">Total Amount</th>
                    <th className="px-4 py-3 font-semibold">Booking Status</th>
                    <th className="px-4 py-3 font-semibold">Payment Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.map((b) => {
                    const canPay = b.payment_status !== 'paid' && (b.booking_status === 'pending' || b.booking_status === 'confirmed');
                    const canCancel = b.booking_status === 'pending' || b.booking_status === 'confirmed';
                    const canReview = b.booking_status === 'completed' && !b.review_id;

                    return (
                      <tr key={b.booking_id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono font-medium text-slate-900 whitespace-nowrap">
                          {b.booking_code}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-900">{b.space_title}</p>
                          <p className="text-[11px] text-slate-500">{b.space_area} · {b.vehicle_plate}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-600 whitespace-nowrap tabular-nums">
                          <div>{formatDateTime(b.start_time)}</div>
                          <div className="text-[11px] text-slate-400">to {formatDateTime(b.end_time)}</div>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {formatBDT(b.total_amount)}
                        </td>
                        <td className={`px-4 py-3 capitalize whitespace-nowrap ${statusTextClass(b.booking_status)}`}>
                          {b.booking_status}
                        </td>
                        <td className={`px-4 py-3 capitalize whitespace-nowrap ${statusTextClass(b.payment_status)}`}>
                          {b.payment_status} {b.payment_method ? `(${b.payment_method})` : ''}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedBooking(b)}
                              className="rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                              Details
                            </button>
                            {canPay && (
                              <button
                                type="button"
                                onClick={() => setPayTarget(b)}
                                className="rounded bg-blue-800 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-900 cursor-pointer"
                              >
                                Pay
                              </button>
                            )}
                            {canReview && (
                              <button
                                type="button"
                                onClick={() => setReviewTarget(b)}
                                className="rounded border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100 cursor-pointer"
                              >
                                Review
                              </button>
                            )}
                            {canCancel && (
                              <button
                                type="button"
                                onClick={() => setCancelTarget(b)}
                                className="rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">All Notifications</h2>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={async () => { await api.notifications.markAllRead(); await loadData(); }}
                className="text-xs font-medium text-blue-800 hover:underline cursor-pointer"
              >
                Mark all as read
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
                    onClick={() => handleMarkRead(n.id)}
                    className="rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Details Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-semibold text-slate-900">Booking {selectedBooking.booking_code}</h3>
              <button type="button" onClick={() => setSelectedBooking(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-xs">
              <div>
                <dt className="text-slate-500">Parking Space</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">{selectedBooking.space_title}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Area & Address</dt>
                <dd className="mt-0.5 text-slate-800">{selectedBooking.space_area} · {selectedBooking.space_address}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Check-In</dt>
                <dd className="mt-0.5 font-mono text-slate-800">{formatDateTime(selectedBooking.start_time)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Check-Out</dt>
                <dd className="mt-0.5 font-mono text-slate-800">{formatDateTime(selectedBooking.end_time)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Vehicle</dt>
                <dd className="mt-0.5 text-slate-800">{selectedBooking.vehicle_model} ({selectedBooking.vehicle_plate})</dd>
              </div>
              <div>
                <dt className="text-slate-500">Owner</dt>
                <dd className="mt-0.5 text-slate-800">{selectedBooking.owner_name}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Total Amount</dt>
                <dd className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">{formatBDT(selectedBooking.total_amount)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Payment Reference</dt>
                <dd className="mt-0.5 font-mono text-slate-800">{selectedBooking.transaction_ref || 'Not paid yet'}</dd>
              </div>
            </dl>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Simulated Payment Modal */}
      {payTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handlePaymentSubmit} className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-blue-800" />
                <h3 className="text-lg font-semibold text-slate-900">Complete Payment</h3>
              </div>
              <button type="button" onClick={() => setPayTarget(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Paying for <span className="font-semibold text-slate-900">{payTarget.space_title}</span> ({payTarget.booking_code})
            </p>
            <div className="rounded-lg bg-slate-50 p-3 flex items-center justify-between">
              <span className="text-xs text-slate-600">Amount Due</span>
              <span className="text-lg font-bold text-slate-900 tabular-nums">{formatBDT(payTarget.total_amount)}</span>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Payment Method</label>
              <div className="grid grid-cols-4 gap-2">
                {(['bKash', 'Nagad', 'Card', 'Rocket'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPayMethod(m)}
                    className={`rounded-lg border py-2 text-xs font-medium cursor-pointer ${
                      payMethod === m ? 'border-blue-800 bg-blue-50 text-blue-800' : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Account / Card Reference</label>
              <input
                type="text"
                required
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setPayTarget(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={paying} className="rounded-lg bg-blue-800 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-900 cursor-pointer">
                {paying ? 'Processing...' : `Confirm ${formatBDT(payTarget.total_amount)}`}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Review Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleReviewSubmit} className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                <h3 className="text-lg font-semibold text-slate-900">Rate Your Experience</h3>
              </div>
              <button type="button" onClick={() => setReviewTarget(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">{reviewTarget.space_title} · {reviewTarget.booking_code}</p>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Rating (1 to 5)</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className={`flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      rating >= star ? 'border-amber-400 bg-amber-50 text-amber-800' : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    <Star className={`h-3.5 w-3.5 ${rating >= star ? 'fill-amber-500 text-amber-500' : ''}`} />
                    {star}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Review Comment</label>
              <textarea
                required
                minLength={5}
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share details on entry access, security guard, and bay lighting..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setReviewTarget(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={submittingReview} className="rounded-lg bg-blue-800 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-900 cursor-pointer">
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        destructive
        loading={cancelling}
        title="Cancel Parking Reservation"
        message={`Are you sure you want to cancel booking ${cancelTarget?.booking_code}? Any completed payment will be automatically refunded inside the transaction.`}
        confirmLabel="Yes, Cancel Booking"
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </DashboardLayout>
  );
};
