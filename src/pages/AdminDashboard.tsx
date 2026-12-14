import React, { useEffect, useState, useCallback } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Building2,
  Calendar,
  CreditCard,
  Database,
  LayoutDashboard,
  MessageSquare,
  Search,
  Users,
} from 'lucide-react';
import { api, type BookingSummary, type SpaceItem } from '../services/api.ts';
import { formatBDT, formatDateOnly, formatDateTime, statusTextClass } from '../utils/format.ts';
import type { AppRoute } from '../components/Navbar.tsx';
import { DashboardLayout } from '../layouts/DashboardLayout.tsx';
import { ConfirmModal } from '../components/ConfirmModal.tsx';

export const AdminDashboard: React.FC<{ onNavigate: (route: AppRoute) => void }> = ({ onNavigate }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboardData, setDashboardData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Management lists
  const [searchQ, setSearchQ] = useState('');
  const [filterParam, setFilterParam] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [usersList, setUsersList] = useState<Array<Record<string, unknown>>>([]);
  const [spacesList, setSpacesList] = useState<SpaceItem[]>([]);
  const [bookingsList, setBookingsList] = useState<BookingSummary[]>([]);
  const [paymentsList, setPaymentsList] = useState<Array<Record<string, unknown>>>([]);
  const [reviewsList, setReviewsList] = useState<Array<Record<string, unknown>>>([]);

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => Promise<void>;
  }>({ open: false, title: '', message: '', onConfirm: async () => {} });
  const [confirmLoading, setConfirmLoading] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const data = await api.admin.dashboard();
      setDashboardData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin metrics');
    }
  }, []);

  const loadManagementTab = useCallback(async () => {
    try {
      if (activeTab === 'users') {
        const res = await api.admin.users({ q: searchQ, role: filterParam, page, limit: 10 });
        setUsersList(res.users);
        setTotalPages(res.pagination.totalPages);
      } else if (activeTab === 'spaces') {
        const res = await api.admin.spaces({ q: searchQ, area: filterParam, page, limit: 10 });
        setSpacesList(res.spaces);
        setTotalPages(res.pagination.totalPages);
      } else if (activeTab === 'bookings') {
        const res = await api.admin.bookings({ q: searchQ, status: filterParam, page, limit: 10 });
        setBookingsList(res.bookings);
        setTotalPages(res.pagination.totalPages);
      } else if (activeTab === 'payments') {
        const res = await api.admin.payments({ q: searchQ, status: filterParam, page, limit: 10 });
        setPaymentsList(res.payments);
        setTotalPages(res.pagination.totalPages);
      } else if (activeTab === 'reviews') {
        const res = await api.admin.reviews({ page, limit: 10 });
        setReviewsList(res.reviews);
        setTotalPages(res.pagination.totalPages);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load management data');
    }
  }, [activeTab, searchQ, filterParam, page]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    loadManagementTab();
  }, [loadManagementTab]);

  const switchTab = (id: string) => {
    setActiveTab(id);
    setSearchQ('');
    setFilterParam('');
    setPage(1);
  };

  const kpis = (dashboardData?.kpis as Record<string, number>) || {};
  const charts = (dashboardData?.charts as Record<string, Array<Record<string, unknown>>>) || {};
  const dbms = (dashboardData?.dbmsInsights as Record<string, Array<Record<string, unknown>>>) || {};

  return (
    <DashboardLayout
      title="Administration Console"
      subtitle="Platform analytics, relational SQL insights, and full moderation controls."
      activeId={activeTab}
      onSelect={switchTab}
      onNavigate={onNavigate}
      items={[
        { id: 'overview', label: 'Analytics & Charts', icon: <LayoutDashboard className="h-4 w-4" /> },
        { id: 'dbms', label: 'DBMS Insights', icon: <Database className="h-4 w-4" /> },
        { id: 'users', label: 'Users', icon: <Users className="h-4 w-4" /> },
        { id: 'spaces', label: 'Parking Spaces', icon: <Building2 className="h-4 w-4" /> },
        { id: 'bookings', label: 'Bookings', icon: <Calendar className="h-4 w-4" /> },
        { id: 'payments', label: 'Payments', icon: <CreditCard className="h-4 w-4" /> },
        { id: 'reviews', label: 'Reviews', icon: <MessageSquare className="h-4 w-4" /> },
      ]}
    >
      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="text-xs underline cursor-pointer">Dismiss</button>
        </div>
      )}

      {/* 7 Required Admin KPIs */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Total Users</p>
          <p className="mt-1.5 text-xl font-bold text-slate-900 tabular-nums">{kpis.total_users ?? 0}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Owners</p>
          <p className="mt-1.5 text-xl font-bold text-slate-900 tabular-nums">{kpis.total_owners ?? 0}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Renters</p>
          <p className="mt-1.5 text-xl font-bold text-slate-900 tabular-nums">{kpis.total_renters ?? 0}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Parking Spaces</p>
          <p className="mt-1.5 text-xl font-bold text-slate-900 tabular-nums">{kpis.total_spaces ?? 0}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Total Bookings</p>
          <p className="mt-1.5 text-xl font-bold text-slate-900 tabular-nums">{kpis.total_bookings ?? 0}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Paid Orders</p>
          <p className="mt-1.5 text-xl font-bold text-slate-900 tabular-nums">{kpis.completed_payments ?? 0}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Platform Revenue</p>
          <p className="mt-1.5 text-xl font-bold text-emerald-700 tabular-nums">{formatBDT(kpis.platform_revenue ?? 0)}</p>
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">Monthly Bookings</h2>
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.monthlyBookings || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="total_bookings" name="Bookings" fill="#1e40af" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">Monthly Gross & Platform Revenue (BDT)</h2>
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.monthlyRevenue || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val: unknown) => formatBDT(Number(val))} />
                  <Bar dataKey="gross_revenue" name="Gross Volume" fill="#0f172a" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="platform_revenue" name="Platform Fee" fill="#16a34a" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">User Registration Trends</h2>
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.userRegistrationTrends || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="renters" name="Renters" stroke="#1e40af" strokeWidth={2} />
                  <Line type="monotone" dataKey="owners" name="Owners" stroke="#16a34a" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">Parking Listing Growth</h2>
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.parkingListingGrowth || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="new_listings" name="New Listings" fill="#0284c7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'dbms' && (
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">Above-Average Rated Spaces (SQL Subquery)</h2>
            <p className="text-xs text-slate-500 mt-0.5">HAVING AVG(rating) &gt;= (SELECT AVG(rating) FROM reviews)</p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2">Space</th>
                    <th className="py-2">Area</th>
                    <th className="py-2 text-right">Avg Rating</th>
                    <th className="py-2 text-right">Reviews</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(dbms.aboveAverageSpaces || []).map((s, idx) => (
                    <tr key={idx}>
                      <td className="py-2 font-medium text-slate-900">{String(s.title)}</td>
                      <td className="py-2 text-slate-600">{String(s.area)}</td>
                      <td className="py-2 text-right font-semibold tabular-nums">{String(s.avg_rating)}</td>
                      <td className="py-2 text-right tabular-nums">{String(s.review_count)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">Top-Earning Owners (Owner_Revenue_View + Subquery)</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2">Owner</th>
                    <th className="py-2 text-right">Listings</th>
                    <th className="py-2 text-right">Bookings</th>
                    <th className="py-2 text-right">Net Earnings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(dbms.topOwners || []).map((o, idx) => (
                    <tr key={idx}>
                      <td className="py-2 font-medium text-slate-900">{String(o.owner_name)}</td>
                      <td className="py-2 text-right tabular-nums">{String(o.total_listings)}</td>
                      <td className="py-2 text-right tabular-nums">{String(o.total_bookings)}</td>
                      <td className="py-2 text-right font-semibold text-emerald-700 tabular-nums">{formatBDT(Number(o.net_owner_earnings))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">Repeat Renters (IN Subquery + HAVING)</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2">Renter</th>
                    <th className="py-2">Email</th>
                    <th className="py-2 text-right">Bookings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(dbms.repeatRenters || []).map((r, idx) => (
                    <tr key={idx}>
                      <td className="py-2 font-medium text-slate-900">{String(r.full_name)}</td>
                      <td className="py-2 text-slate-600">{String(r.email)}</td>
                      <td className="py-2 text-right font-semibold tabular-nums">{String(r.booking_count)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">Chattogram Area Availability (GROUP BY & HAVING)</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2">Area</th>
                    <th className="py-2 text-right">Listings</th>
                    <th className="py-2 text-right">Total Bays</th>
                    <th className="py-2 text-right">Avg Rate/hr</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(dbms.areaAvailability || []).map((a, idx) => (
                    <tr key={idx}>
                      <td className="py-2 font-medium text-slate-900">{String(a.area)}</td>
                      <td className="py-2 text-right tabular-nums">{String(a.listings)}</td>
                      <td className="py-2 text-right tabular-nums">{String(a.total_slots)}</td>
                      <td className="py-2 text-right font-semibold tabular-nums">{formatBDT(Number(a.avg_hourly_bdt))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {['users', 'spaces', 'bookings', 'payments', 'reviews'].includes(activeTab) && (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white overflow-hidden">
          {activeTab !== 'reviews' && (
            <div className="border-b border-slate-200 p-4 flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQ}
                  onChange={(e) => { setSearchQ(e.target.value); setPage(1); }}
                  placeholder="Search records..."
                  className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm"
                />
              </div>

              {activeTab === 'users' && (
                <select value={filterParam} onChange={(e) => { setFilterParam(e.target.value); setPage(1); }} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                  <option value="">All Roles</option>
                  <option value="renter">Renters</option>
                  <option value="owner">Owners</option>
                  <option value="admin">Admins</option>
                </select>
              )}
              {activeTab === 'spaces' && (
                <select value={filterParam} onChange={(e) => { setFilterParam(e.target.value); setPage(1); }} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                  <option value="">All Areas</option>
                  {['GEC Circle', 'Agrabad', 'Khulshi', 'Nasirabad', 'Panchlaish', 'Muradpur', 'Halishahar'].map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              )}
              {activeTab === 'bookings' && (
                <select value={filterParam} onChange={(e) => { setFilterParam(e.target.value); setPage(1); }} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                  <option value="">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="rejected">Rejected</option>
                </select>
              )}
              {activeTab === 'payments' && (
                <select value={filterParam} onChange={(e) => { setFilterParam(e.target.value); setPage(1); }} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                  <option value="">All Payment Statuses</option>
                  <option value="paid">Paid</option>
                  <option value="refunded">Refunded</option>
                  <option value="pending">Pending</option>
                </select>
              )}
            </div>
          )}

          <div className="overflow-x-auto">
            {activeTab === 'users' && (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Joined</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {usersList.map((u) => (
                    <tr key={String(u.id)}>
                      <td className="px-4 py-3 font-medium text-slate-900">{String(u.full_name)}</td>
                      <td className="px-4 py-3 text-slate-600">{String(u.email)}</td>
                      <td className="px-4 py-3 capitalize">{String(u.role)}</td>
                      <td className={`px-4 py-3 ${u.is_active ? 'text-emerald-700 font-semibold' : 'text-red-700 font-semibold'}`}>
                        {u.is_active ? 'Active' : 'Suspended'}
                      </td>
                      <td className="px-4 py-3 text-slate-500">{formatDateOnly(String(u.created_at))}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              open: true,
                              title: u.is_active ? 'Suspend User Account' : 'Reactivate User Account',
                              message: `Confirm ${u.is_active ? 'suspending' : 'reactivating'} ${String(u.full_name)} (${String(u.email)})?`,
                              onConfirm: async () => {
                                await api.admin.updateUser(Number(u.id), { isActive: !u.is_active });
                                await loadManagementTab();
                                await loadDashboard();
                              },
                            })
                          }
                          className="rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          {u.is_active ? 'Suspend' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              open: true,
                              title: 'Remove User Account',
                              message: `Deleting ${String(u.full_name)} will remove accounts with no bookings or deactivate accounts with existing financial history. Proceed?`,
                              onConfirm: async () => {
                                await api.admin.deleteUser(Number(u.id));
                                await loadManagementTab();
                                await loadDashboard();
                              },
                            })
                          }
                          className="rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'spaces' && (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3">Area</th>
                    <th className="px-4 py-3">Owner</th>
                    <th className="px-4 py-3 text-right">Hourly Rate</th>
                    <th className="px-4 py-3">Approval</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {spacesList.map((s) => (
                    <tr key={s.space_id}>
                      <td className="px-4 py-3 font-medium text-slate-900">{s.title}</td>
                      <td className="px-4 py-3 text-slate-600">{s.area}</td>
                      <td className="px-4 py-3 text-slate-600">{s.owner_name}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatBDT(s.price_per_hour)}</td>
                      <td className={`px-4 py-3 font-semibold ${s.is_approved ? 'text-emerald-700' : 'text-red-700'}`}>
                        {s.is_approved ? 'Approved' : 'Hidden'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              open: true,
                              title: s.is_approved ? 'Hide Parking Listing' : 'Approve Parking Listing',
                              message: `Confirm ${s.is_approved ? 'hiding' : 'approving'} "${s.title}" on the marketplace?`,
                              onConfirm: async () => {
                                await api.admin.updateSpace(s.space_id, { isApproved: !s.is_approved });
                                await loadManagementTab();
                              },
                            })
                          }
                          className="rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          {s.is_approved ? 'Hide Listing' : 'Approve'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'bookings' && (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Space</th>
                    <th className="px-4 py-3">Renter</th>
                    <th className="px-4 py-3">Window</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookingsList.map((b) => (
                    <tr key={b.booking_id}>
                      <td className="px-4 py-3 font-mono font-medium text-slate-900">{b.booking_code}</td>
                      <td className="px-4 py-3">{b.space_title}</td>
                      <td className="px-4 py-3">{b.renter_name}</td>
                      <td className="px-4 py-3 tabular-nums">{formatDateTime(b.start_time)}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatBDT(b.total_amount)}</td>
                      <td className={`px-4 py-3 capitalize ${statusTextClass(b.booking_status)}`}>{b.booking_status}</td>
                      <td className="px-4 py-3 text-right">
                        {(b.booking_status === 'pending' || b.booking_status === 'confirmed') && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                open: true,
                                title: 'Admin Cancel Booking',
                                message: `Cancel booking ${b.booking_code} and refund any paid transaction?`,
                                onConfirm: async () => {
                                  await api.bookings.cancel(b.booking_id);
                                  await loadManagementTab();
                                  await loadDashboard();
                                },
                              })
                            }
                            className="rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'payments' && (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Booking</th>
                    <th className="px-4 py-3">Payer</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-right">Fee</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paymentsList.map((p) => (
                    <tr key={String(p.payment_id)}>
                      <td className="px-4 py-3 font-mono font-medium text-slate-900">{String(p.transaction_ref)}</td>
                      <td className="px-4 py-3 font-mono text-slate-700">{String(p.booking_code)}</td>
                      <td className="px-4 py-3">{String(p.payer_name)}</td>
                      <td className="px-4 py-3">{String(p.payment_method)}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatBDT(Number(p.amount))}</td>
                      <td className="px-4 py-3 text-right text-slate-600 tabular-nums">{formatBDT(Number(p.platform_fee))}</td>
                      <td className={`px-4 py-3 capitalize ${statusTextClass(String(p.payment_status))}`}>{String(p.payment_status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'reviews' && (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Space</th>
                    <th className="px-4 py-3">Renter</th>
                    <th className="px-4 py-3">Rating</th>
                    <th className="px-4 py-3">Comment</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reviewsList.map((r) => (
                    <tr key={String(r.id)}>
                      <td className="px-4 py-3 font-medium text-slate-900">{String(r.space_title)}</td>
                      <td className="px-4 py-3">{String(r.renter_name)}</td>
                      <td className="px-4 py-3 font-semibold tabular-nums">{String(r.rating)} / 5</td>
                      <td className="px-4 py-3 text-slate-600 max-w-md">{String(r.comment)}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              open: true,
                              title: 'Delete Review',
                              message: `Permanently delete review by ${String(r.renter_name)} for ${String(r.space_title)}?`,
                              onConfirm: async () => {
                                await api.admin.deleteReview(Number(r.id));
                                await loadManagementTab();
                              },
                            })
                          }
                          className="rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {totalPages > 1 && (
            <div className="border-t border-slate-200 px-4 py-3 flex items-center justify-between text-xs">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded border border-slate-200 px-3 py-1 disabled:opacity-40 cursor-pointer">
                Previous
              </button>
              <span className="text-slate-600 tabular-nums">Page {page} of {totalPages}</span>
              <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="rounded border border-slate-200 px-3 py-1 disabled:opacity-40 cursor-pointer">
                Next
              </button>
            </div>
          )}
        </div>
      )}

      <ConfirmModal
        open={confirmState.open}
        destructive
        loading={confirmLoading}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel="Confirm Action"
        onConfirm={async () => {
          setConfirmLoading(true);
          try {
            await confirmState.onConfirm();
            setConfirmState((s) => ({ ...s, open: false }));
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Action failed');
            setConfirmState((s) => ({ ...s, open: false }));
          } finally {
            setConfirmLoading(false);
          }
        }}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />
    </DashboardLayout>
  );
};
