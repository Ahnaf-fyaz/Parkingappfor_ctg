import { auth } from '../lib/firebase.ts';

// Hold custom JWT exclusively in JS memory (never localStorage/sessionStorage)
let memoryJwtToken: string | null = null;

export function setSessionToken(token: string | null) {
  memoryJwtToken = token;
}

export function getSessionToken(): string | null {
  return memoryJwtToken;
}

async function getBearerToken(): Promise<string | null> {
  if (memoryJwtToken) {
    return memoryJwtToken;
  }
  await auth.authStateReady();
  if (auth.currentUser) {
    return auth.currentUser.getIdToken();
  }
  return null;
}

async function request<T>(url: string, options: RequestInit = {}, requireAuth = false): Promise<T> {
  const headers = new Headers(options.headers);
  const token = await getBearerToken();

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  } else if (requireAuth) {
    throw new Error('Please sign in to continue.');
  }

  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || 'Unexpected response from server.' };
  }

  if (!res.ok) {
    throw new Error((data.error as string) || `Request failed (${res.status})`);
  }
  return data as T;
}

export interface UserProfile {
  id: number;
  uid?: string | null;
  fullName: string;
  email: string;
  phone?: string | null;
  role: 'renter' | 'owner' | 'admin';
  isActive: boolean;
}

export interface SpaceItem {
  space_id: number;
  title: string;
  description: string;
  address: string;
  area: string;
  city: string;
  price_per_hour: number;
  price_per_day: number;
  total_slots: number;
  parking_type: string;
  vehicle_size: string;
  amenities: string;
  is_available: boolean;
  is_approved: boolean;
  category_id: number;
  category_name: string;
  owner_id: number;
  owner_name: string;
  owner_phone?: string;
  primary_image: string | null;
  avg_rating: string | number;
  review_count: number;
  confirmed_booking_count: number;
  total_earnings?: number;
  pending_requests?: number;
  images?: Array<{ id: number; imageUrl: string; isPrimary: boolean }>;
}

export interface BookingSummary {
  booking_id: number;
  booking_code: string;
  start_time: string;
  end_time: string;
  pricing_mode: string;
  total_amount: number;
  booking_status: string;
  vehicle_plate: string;
  vehicle_model: string;
  booking_created_at: string;
  renter_id: number;
  renter_name: string;
  renter_email: string;
  renter_phone?: string;
  space_id: number;
  space_title: string;
  space_area: string;
  space_address: string;
  parking_type: string;
  category_name: string;
  owner_id: number;
  owner_name: string;
  owner_email: string;
  payment_status: string;
  payment_method?: string;
  transaction_ref?: string;
  paid_at?: string;
  review_id?: number | null;
  review_rating?: number | null;
  review_comment?: string | null;
  space_image?: string | null;
}

export const api = {
  auth: {
    register: (payload: { fullName: string; email: string; phone?: string; password: string; role: 'renter' | 'owner' }) =>
      request<{ token: string; user: UserProfile }>('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
    login: (payload: { email: string; password: string }) =>
      request<{ token: string; user: UserProfile }>('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
    syncFirebase: (payload?: { role?: 'renter' | 'owner'; phone?: string; fullName?: string }) =>
      request<{ user: UserProfile }>('/api/auth/firebase-sync', { method: 'POST', body: JSON.stringify(payload ?? {}) }, true),
    me: () => request<{ user: UserProfile }>('/api/auth/me', {}, true),
  },
  spaces: {
    categories: () =>
      request<{
        categories: Array<{ id: number; name: string; description: string; vehicleType: string }>;
        areas: Array<{ area: string; listing_count: number; total_slots: number; min_hourly_rate: number }>;
      }>('/api/spaces/categories'),
    list: (params: Record<string, string | number | undefined>) => {
      const sp = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== '') sp.set(k, String(v));
      });
      return request<{
        spaces: SpaceItem[];
        pagination: { page: number; limit: number; total: number; totalPages: number };
      }>(`/api/spaces?${sp.toString()}`);
    },
    get: (id: number) =>
      request<{
        space: SpaceItem;
        reviews: Array<{ id: number; rating: number; comment: string; created_at: string; renter_name: string }>;
        reservedWindows: Array<{ start_time: string; end_time: string; booking_status: string }>;
      }>(`/api/spaces/${id}`),
    my: () => request<{ spaces: SpaceItem[] }>('/api/spaces/my', {}, true),
    create: (payload: Record<string, unknown>) =>
      request<{ space: unknown }>('/api/spaces', { method: 'POST', body: JSON.stringify(payload) }, true),
    update: (id: number, payload: Record<string, unknown>) =>
      request<{ space: unknown }>(`/api/spaces/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, true),
    delete: (id: number) => request<{ message: string }>(`/api/spaces/${id}`, { method: 'DELETE' }, true),
    uploadImage: (file: File) => {
      const form = new FormData();
      form.append('image', file);
      return request<{ url: string }>('/api/spaces/upload-image', { method: 'POST', body: form }, true);
    },
  },
  bookings: {
    create: (payload: {
      spaceId: number;
      vehiclePlate: string;
      vehicleModel: string;
      startTime: string;
      endTime: string;
      pricingMode: 'hourly' | 'daily';
      notes?: string;
    }) => request<{ booking: BookingSummary }>('/api/bookings', { method: 'POST', body: JSON.stringify(payload) }, true),
    my: () =>
      request<{
        bookings: BookingSummary[];
        summary: {
          active_bookings: number;
          upcoming_reservations: number;
          completed_bookings: number;
          total_spent: number;
        };
      }>('/api/bookings/my', {}, true),
    owner: () =>
      request<{
        bookings: BookingSummary[];
        summary: {
          total_listings: number;
          active_listings: number;
          pending_requests: number;
          confirmed_reservations: number;
          total_earnings: number;
        };
        monthlyRevenue: Array<{
          month_label: string;
          total_bookings: number;
          gross_revenue: number;
          platform_fees: number;
          net_payout: number;
        }>;
        reviews: Array<{
          id: number;
          rating: number;
          comment: string;
          created_at: string;
          space_title: string;
          renter_name: string;
        }>;
      }>('/api/bookings/owner', {}, true),
    get: (id: number) => request<{ booking: BookingSummary }>(`/api/bookings/${id}`, {}, true),
    updateStatus: (id: number, status: 'confirmed' | 'rejected' | 'completed') =>
      request<{ booking: BookingSummary }>(`/api/bookings/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }, true),
    cancel: (id: number) =>
      request<{ booking: BookingSummary }>(`/api/bookings/${id}/cancel`, { method: 'POST' }, true),
  },
  payments: {
    create: (payload: { bookingId: number; paymentMethod: 'bKash' | 'Nagad' | 'Card' | 'Rocket'; accountReference?: string }) =>
      request<{ payment: Record<string, unknown> }>('/api/payments', { method: 'POST', body: JSON.stringify(payload) }, true),
    my: () => request<{ payments: Array<Record<string, unknown>> }>('/api/payments/my', {}, true),
  },
  reviews: {
    create: (payload: { bookingId: number; rating: number; comment: string }) =>
      request<{ review: unknown }>('/api/reviews', { method: 'POST', body: JSON.stringify(payload) }, true),
  },
  notifications: {
    list: () =>
      request<{
        notifications: Array<{
          id: number;
          title: string;
          message: string;
          type: string;
          is_read: boolean;
          related_booking_id: number | null;
          created_at: string;
        }>;
        unreadCount: number;
      }>('/api/notifications', {}, true),
    markRead: (id: number) =>
      request<{ notification: unknown }>(`/api/notifications/${id}/read`, { method: 'PATCH' }, true),
    markAllRead: () =>
      request<{ message: string }>('/api/notifications/read-all', { method: 'PATCH' }, true),
  },
  admin: {
    dashboard: () => request<Record<string, unknown>>('/api/admin/dashboard', {}, true),
    users: (params: Record<string, string | number | undefined>) => {
      const sp = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => v !== undefined && v !== '' && sp.set(k, String(v)));
      return request<{ users: Array<Record<string, unknown>>; pagination: { page: number; totalPages: number; total: number } }>(`/api/admin/users?${sp.toString()}`, {}, true);
    },
    updateUser: (id: number, payload: { role?: string; isActive?: boolean }) =>
      request<{ user: Record<string, unknown> }>(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }, true),
    deleteUser: (id: number) =>
      request<{ message: string }>(`/api/admin/users/${id}`, { method: 'DELETE' }, true),
    spaces: (params: Record<string, string | number | undefined>) => {
      const sp = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => v !== undefined && v !== '' && sp.set(k, String(v)));
      return request<{ spaces: SpaceItem[]; pagination: { page: number; totalPages: number; total: number } }>(`/api/admin/spaces?${sp.toString()}`, {}, true);
    },
    updateSpace: (id: number, payload: { isApproved?: boolean; isAvailable?: boolean }) =>
      request<{ space: unknown }>(`/api/admin/spaces/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }, true),
    bookings: (params: Record<string, string | number | undefined>) => {
      const sp = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => v !== undefined && v !== '' && sp.set(k, String(v)));
      return request<{ bookings: BookingSummary[]; pagination: { page: number; totalPages: number; total: number } }>(`/api/admin/bookings?${sp.toString()}`, {}, true);
    },
    payments: (params: Record<string, string | number | undefined>) => {
      const sp = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => v !== undefined && v !== '' && sp.set(k, String(v)));
      return request<{ payments: Array<Record<string, unknown>>; pagination: { page: number; totalPages: number; total: number } }>(`/api/admin/payments?${sp.toString()}`, {}, true);
    },
    reviews: (params: Record<string, string | number | undefined>) => {
      const sp = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => v !== undefined && v !== '' && sp.set(k, String(v)));
      return request<{ reviews: Array<Record<string, unknown>>; pagination: { page: number; totalPages: number; total: number } }>(`/api/admin/reviews?${sp.toString()}`, {}, true);
    },
    deleteReview: (id: number) =>
      request<{ message: string }>(`/api/admin/reviews/${id}`, { method: 'DELETE' }, true),
  },
};
