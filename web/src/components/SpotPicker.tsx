import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Spot } from '../types/compass';

interface SpotPickerProps {
  id: string;
  label: string;
  spots: Spot[];
  regions: string[];
  value: string;
  onChange: (sourceId: string) => void;
  disabled?: boolean;
  excludeSourceId?: string;
}

export function SpotPicker({
  id,
  label,
  spots,
  regions,
  value,
  onChange,
  disabled = false,
  excludeSourceId,
}: SpotPickerProps) {
  const [regionFilter, setRegionFilter] = useState<string>('전체');
  const [query, setQuery] = useState<string>('');

  const filteredSpots = useMemo(() => {
    const q = query.trim().toLowerCase();
    return spots.filter((spot) => {
      if (excludeSourceId && spot.source_id === excludeSourceId) {
        return false;
      }
      if (regionFilter !== '전체' && spot.region !== regionFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      const haystack = [
        spot.spot_name,
        spot.source_id,
        spot.region,
        spot.district ?? '',
        spot.tourism_type,
        spot.address ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [spots, regionFilter, query, excludeSourceId]);

  const selectedSpot = useMemo(
    () => spots.find((s) => s.source_id === value) ?? null,
    [spots, value],
  );

  const options = useMemo(() => {
    if (!selectedSpot) return filteredSpots;
    if (filteredSpots.some((s) => s.source_id === selectedSpot.source_id)) {
      return filteredSpots;
    }
    return [selectedSpot, ...filteredSpots];
  }, [filteredSpots, selectedSpot]);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-[#17221D]">
          {label}
        </label>
        <div className="flex items-center gap-1" role="group" aria-label={`${label} 지역 필터`}>
          {['전체', ...regions].map((r) => {
            const active = regionFilter === r;
            return (
              <button
                key={r}
                type="button"
                disabled={disabled}
                onClick={() => setRegionFilter(r)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1B4332] ${
                  active
                    ? 'bg-[#1B4332] text-white'
                    : 'text-[#525E58] hover:bg-[#EFECE6] hover:text-[#17221D]'
                }`}
              >
                {r}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1.45fr)]">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A847E]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            disabled={disabled}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="장소 이름·지역 검색"
            aria-label={`${label} 목록 검색`}
            className="w-full rounded-md border border-[#D8D4CA] bg-white py-2.5 pl-9 pr-3 text-sm text-[#17221D] placeholder:text-[#8A928D] focus:border-[#1B4332] focus:outline-none disabled:bg-[#F3F1EC]"
          />
        </div>

        <select
          id={id}
          value={value}
          disabled={disabled || options.length === 0}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-md border border-[#D8D4CA] bg-white px-3 py-2.5 text-sm text-[#17221D] focus:border-[#1B4332] focus:outline-none disabled:bg-[#F3F1EC]"
        >
          {options.length === 0 ? (
            <option value="">일치하는 여행지가 없습니다</option>
          ) : (
            options.map((spot) => (
              <option key={spot.source_id} value={spot.source_id}>
                [{spot.region}
                {spot.district ? ` ${spot.district}` : ''}] {spot.spot_name} · {spot.tourism_type}
              </option>
            ))
          )}
        </select>
      </div>

      {selectedSpot && (
        <p className="text-xs text-[#525E58]">
          <span className="font-medium text-[#17221D]">{selectedSpot.spot_name}</span>
          <span aria-hidden="true"> · </span>
          <span>
            {selectedSpot.region}
            {selectedSpot.district ? ` ${selectedSpot.district}` : ''}
          </span>
          <span aria-hidden="true"> · </span>
          <span>{selectedSpot.tourism_type}</span>
          {selectedSpot.address ? (
            <>
              <span aria-hidden="true"> · </span>
              <span>{selectedSpot.address}</span>
            </>
          ) : null}
        </p>
      )}
    </div>
  );
}
