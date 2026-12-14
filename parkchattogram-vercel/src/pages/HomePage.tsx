import React, { useEffect, useState } from 'react';
import { ArrowRight, MapPin, Search, ShieldCheck, Clock } from 'lucide-react';
import { api, type SpaceItem } from '../services/api.ts';
import { formatBDT } from '../utils/format.ts';
import type { AppRoute } from '../components/Navbar.tsx';
import { SpaceCard } from '../components/SpaceCard.tsx';
import { ImageWithFallback } from '../components/ImageWithFallback.tsx';

interface HomePageProps {
  onNavigate: (route: AppRoute) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const [featuredSpaces, setFeaturedSpaces] = useState<SpaceItem[]>([]);
  const [areas, setAreas] = useState<Array<{ area: string; listing_count: number; total_slots: number; min_hourly_rate: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [areaQuery, setAreaQuery] = useState('');
  const [keyword, setKeyword] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const [spacesRes, catRes] = await Promise.all([
          api.spaces.list({ limit: 6, sortBy: 'rating_desc' }),
          api.spaces.categories(),
        ]);
        if (!active) return;
        setFeaturedSpaces(spacesRes.spaces);
        setAreas(catRes.areas);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load spaces');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate({
      name: 'search',
      area: areaQuery || undefined,
      q: keyword.trim() || undefined,
    });
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-10 px-6 py-12 lg:grid-cols-12 lg:py-16">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-medium tracking-wide text-blue-800">
              Chattogram Metropolitan Parking Network
            </p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl text-balance leading-[1.1]">
              Reserve verified parking across Chattogram in seconds.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
              Book secure covered garages, corporate basements, and private driveways in GEC Circle, Agrabad, Khulshi, and Nasirabad with transparent BDT rates.
            </p>

            <form
              onSubmit={handleSearchSubmit}
              className="mt-8 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-12"
            >
              <div className="sm:col-span-5">
                <label className="sr-only" htmlFor="hero-area">Neighborhood</label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <select
                    id="hero-area"
                    value={areaQuery}
                    onChange={(e) => setAreaQuery(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-800 focus:outline-none"
                  >
                    <option value="">All Chattogram Areas</option>
                    <option value="GEC Circle">GEC Circle</option>
                    <option value="Agrabad">Agrabad</option>
                    <option value="Khulshi">Khulshi</option>
                    <option value="Nasirabad">Nasirabad</option>
                    <option value="Panchlaish">Panchlaish</option>
                    <option value="Muradpur">Muradpur</option>
                    <option value="Halishahar">Halishahar</option>
                  </select>
                </div>
              </div>

              <div className="sm:col-span-4">
                <label className="sr-only" htmlFor="hero-keyword">Street or landmark</label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="hero-keyword"
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="Street or tower..."
                    className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-800 focus:outline-none"
                  />
                </div>
              </div>

              <div className="sm:col-span-3">
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-800 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-900 cursor-pointer whitespace-nowrap"
                >
                  <span>Find Space</span>
                </button>
              </div>
            </form>

            <div className="mt-8 grid grid-cols-3 gap-6 border-t border-slate-100 pt-6">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <ShieldCheck className="h-4 w-4 text-emerald-700" />
                  <span>Verified Bays</span>
                </div>
                <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">16+ Locations</p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Clock className="h-4 w-4 text-blue-800" />
                  <span>Instant Lock</span>
                </div>
                <p className="mt-1 text-lg font-semibold text-slate-900">Zero Double-Booking</p>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">Starting Rate</div>
                <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">৳ 50 / hour</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-72 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 lg:h-full lg:min-h-[420px]">
              <ImageWithFallback
                src="/src/assets/images/hero_parking_chattogram_1797222705611.jpg"
                alt="Modern covered parking pavilion in Chattogram at twilight"
                title="ParkChattogram Featured Facility"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Neighborhood Availability Strip */}
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-7xl px-6 py-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold text-slate-900">Browse by Chattogram Neighborhood</h2>
              <p className="mt-1 text-sm text-slate-600">Live capacity and minimum hourly BDT rates aggregated from active listings.</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'search' })}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-800 hover:underline cursor-pointer whitespace-nowrap"
            >
              <span>View all listings</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {areas.map((a) => (
              <button
                key={a.area}
                type="button"
                onClick={() => onNavigate({ name: 'search', area: a.area })}
                className="rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-blue-800 cursor-pointer"
              >
                <p className="text-sm font-semibold text-slate-900 truncate">{a.area}</p>
                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  {a.listing_count} {a.listing_count === 1 ? 'site' : 'sites'} · {a.total_slots} bays
                </p>
                <p className="mt-2 text-xs font-medium text-blue-800 tabular-nums">
                  From {formatBDT(a.min_hourly_rate)}/hr
                </p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Spaces Grid */}
      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-6 py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold text-slate-900">Top-Rated Parking Spaces</h2>
              <p className="mt-1 text-sm text-slate-600">
                Guarded facilities and private bays ranked by verified renter reviews.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'search' })}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              Explore Marketplace
            </button>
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
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredSpaces.map((space) => (
                <SpaceCard
                  key={space.space_id}
                  space={space}
                  onSelect={(id) => onNavigate({ name: 'space', id })}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
