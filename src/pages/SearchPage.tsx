import React, { useEffect, useState, useCallback } from 'react';
import { Search, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { api, type SpaceItem } from '../services/api.ts';
import type { AppRoute } from '../components/Navbar.tsx';
import { SpaceCard } from '../components/SpaceCard.tsx';

interface SearchPageProps {
  initialArea?: string;
  initialQuery?: string;
  onNavigate: (route: AppRoute) => void;
}

export const SearchPage: React.FC<SearchPageProps> = ({
  initialArea = '',
  initialQuery = '',
  onNavigate,
}) => {
  const [spaces, setSpaces] = useState<SpaceItem[]>([]);
  const [categories, setCategories] = useState<Array<{ id: number; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [q, setQ] = useState(initialQuery);
  const [area, setArea] = useState(initialArea);
  const [parkingType, setParkingType] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [sortBy, setSortBy] = useState('rating_desc');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const fetchSpaces = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.spaces.list({
        q: q.trim() || undefined,
        area: area || undefined,
        parkingType: parkingType || undefined,
        categoryId: categoryId || undefined,
        maxPrice: maxPrice || undefined,
        startTime: startTime || undefined,
        endTime: endTime || undefined,
        sortBy,
        page,
        limit: 9,
      });
      setSpaces(res.spaces);
      setTotalPages(res.pagination.totalPages);
      setTotalCount(res.pagination.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load parking spaces');
    } finally {
      setLoading(false);
    }
  }, [q, area, parkingType, categoryId, maxPrice, startTime, endTime, sortBy, page]);

  useEffect(() => {
    api.spaces.categories().then((res) => setCategories(res.categories)).catch(() => {});
  }, []);

  useEffect(() => {
    fetchSpaces();
  }, [fetchSpaces]);

  const resetFilters = () => {
    setQ('');
    setArea('');
    setParkingType('');
    setCategoryId('');
    setMaxPrice('');
    setStartTime('');
    setEndTime('');
    setSortBy('rating_desc');
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Find Parking in Chattogram</h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            Showing {spaces.length} of {totalCount} verified parking locations
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="sort-select" className="text-xs font-medium text-slate-500">Sort by</label>
          <select
            id="sort-select"
            value={sortBy}
            onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-800 focus:outline-none"
          >
            <option value="rating_desc">Highest Rated</option>
            <option value="price_asc">Lowest Price / hr</option>
            <option value="price_desc">Highest Price / hr</option>
            <option value="popular">Most Booked</option>
            <option value="newest">Newest Listed</option>
          </select>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <SlidersHorizontal className="h-4 w-4 text-slate-500" />
            <span>Filter Locations & Availability Window</span>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Search Address or Name</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={q}
                onChange={(e) => { setQ(e.target.value); setPage(1); }}
                placeholder="e.g. Sanmar, Agrabad, Road 2"
                className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-blue-800 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Chattogram Area</label>
            <select
              value={area}
              onChange={(e) => { setArea(e.target.value); setPage(1); }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-800 focus:outline-none"
            >
              <option value="">All Neighborhoods</option>
              <option value="GEC Circle">GEC Circle</option>
              <option value="Agrabad">Agrabad</option>
              <option value="Khulshi">Khulshi</option>
              <option value="Nasirabad">Nasirabad</option>
              <option value="Panchlaish">Panchlaish</option>
              <option value="Muradpur">Muradpur</option>
              <option value="Halishahar">Halishahar</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Parking Type</label>
            <select
              value={parkingType}
              onChange={(e) => { setParkingType(e.target.value); setPage(1); }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-800 focus:outline-none"
            >
              <option value="">All Types</option>
              <option value="covered">Covered Garage</option>
              <option value="basement">Underground Basement</option>
              <option value="open">Gated Open Lot</option>
              <option value="driveway">Private Driveway</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Max Hourly Rate (BDT)</label>
            <select
              value={maxPrice}
              onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-800 focus:outline-none"
            >
              <option value="">Any Budget</option>
              <option value="70">Up to ৳ 70 / hr</option>
              <option value="100">Up to ৳ 100 / hr</option>
              <option value="130">Up to ৳ 130 / hr</option>
              <option value="200">Up to ৳ 200 / hr</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
            <select
              value={categoryId}
              onChange={(e) => { setCategoryId(e.target.value); setPage(1); }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-800 focus:outline-none"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Check-In Availability</label>
            <input
              type="datetime-local"
              value={startTime}
              onChange={(e) => { setStartTime(e.target.value); setPage(1); }}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-800 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Check-Out Availability</label>
            <input
              type="datetime-local"
              value={endTime}
              onChange={(e) => { setEndTime(e.target.value); setPage(1); }}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-800 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-80 animate-pulse rounded-xl border border-slate-200 bg-slate-100" />
          ))}
        </div>
      ) : spaces.length === 0 ? (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-12 text-center">
          <h3 className="text-lg font-semibold text-slate-900">No parking spaces match these filters</h3>
          <p className="mt-1 text-sm text-slate-600">Try clearing the area or budget filters to view all 16+ Chattogram spaces.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-lg bg-blue-800 px-4 py-2 text-sm font-medium text-white hover:bg-blue-900 cursor-pointer"
          >
            Show All Spaces
          </button>
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {spaces.map((space) => (
              <SpaceCard
                key={space.space_id}
                space={space}
                onSelect={(id) => onNavigate({ name: 'space', id })}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <span className="text-sm text-slate-600 tabular-nums">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
