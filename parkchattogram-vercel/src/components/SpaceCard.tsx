import React from 'react';
import { Star } from 'lucide-react';
import type { SpaceItem } from '../services/api.ts';
import { formatBDT } from '../utils/format.ts';
import { ImageWithFallback } from './ImageWithFallback.tsx';

interface SpaceCardProps {
  space: SpaceItem;
  onSelect: (id: number) => void;
}

export const SpaceCard: React.FC<SpaceCardProps> = ({ space, onSelect }) => {
  const ratingNum = Number(space.avg_rating || 0);
  const imageSrc = space.primary_image || space.images?.[0]?.imageUrl;

  return (
    <article
      onClick={() => onSelect(space.space_id)}
      className="group cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white transition-transform duration-150 hover:-translate-y-0.5 hover:border-slate-300"
    >
      <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
        <ImageWithFallback
          src={imageSrc}
          alt={space.title}
          title={space.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>

      <div className="p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="truncate">
            {space.area} · {space.category_name} · {space.total_slots} {space.total_slots === 1 ? 'bay' : 'bays'}
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-slate-800 shrink-0 tabular-nums">
            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
            {ratingNum > 0 ? ratingNum.toFixed(1) : 'New'}
          </span>
        </div>

        <h3 className="mt-2 text-base font-semibold text-slate-900 line-clamp-1 group-hover:text-blue-800">
          {space.title}
        </h3>
        <p className="mt-1 text-xs text-slate-500 line-clamp-1">{space.address}</p>

        <div className="mt-4 flex items-baseline justify-between border-t border-slate-100 pt-3">
          <div>
            <span className="text-base font-semibold text-slate-900 tabular-nums">
              {formatBDT(space.price_per_hour)}
            </span>
            <span className="text-xs text-slate-500"> / hr</span>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            {formatBDT(space.price_per_day)} / day
          </span>
        </div>
      </div>
    </article>
  );
};
