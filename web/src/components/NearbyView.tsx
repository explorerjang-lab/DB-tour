import { ArrowRight, Check, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ApiError, fetchNearby } from '../lib/api';
import type { NearbyResponse, Spot } from '../types/compass';
import { SpotMap } from './SpotMap';
import { SpotPicker } from './SpotPicker';

interface NearbyViewProps {
  spots: Spot[];
  regions: string[];
  tourismTypes: string[];
  connected: boolean;
  initialAnchorId: string;
  courseIds: Set<string>;
  onAddToCourse: (spot: Spot) => void;
  onOpenCustomRadius: (anchorId: string, type: string) => void;
}

const QUICK_RADII = [1, 3, 5];

export function NearbyView({
  spots,
  regions,
  tourismTypes,
  connected,
  initialAnchorId,
  courseIds,
  onAddToCourse,
  onOpenCustomRadius,
}: NearbyViewProps) {
  const [anchorId, setAnchorId] = useState<string>(initialAnchorId);
  const [radiusInput, setRadiusInput] = useState<string>('3');
  const [tourismType, setTourismType] = useState<string>('전체');
  const [data, setData] = useState<NearbyResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedSpotId, setSelectedSpotId] = useState<string | null>(null);

  const itemRefs = useRef<Map<string, HTMLLIElement>>(new Map());

  useEffect(() => {
    if (initialAnchorId) {
      setAnchorId(initialAnchorId);
    }
  }, [initialAnchorId]);

  useEffect(() => {
    if (!anchorId && spots.length > 0) {
      setAnchorId(spots[0].source_id);
    }
  }, [anchorId, spots]);

  useEffect(() => {
    if (!connected || !anchorId) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchNearby(
          { anchor: anchorId, radius: radiusInput.trim(), type: tourismType },
          controller.signal,
        );
        setData(result);
        setSelectedSpotId(null);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setData(null);
        setError(
          err instanceof ApiError
            ? err.message
            : '관광정보를 불러오지 못했습니다. 다시 시도해 주세요.',
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [connected, anchorId, radiusInput, tourismType]);

  const handleSelectFromMap = (sourceId: string) => {
    setSelectedSpotId(sourceId);
    const el = itemRefs.current.get(sourceId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const typeOptions = ['전체', ...tourismTypes];

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-semibold text-[#0E6F68]">반경 내 여행지 찾기</p>
        <h1 className="font-editorial text-2xl font-semibold tracking-tight text-[#17221D] sm:text-3xl">
          주변 여행지 탐색
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#525E58]">
          기준 여행지를 중심으로 원하는 거리 안에 어떤 여행지가 있는지 지도와 목록으로 함께 살펴보세요.
        </p>
      </header>

      {/* Unified Search Controls */}
      <section className="rounded-lg border border-[#E4E0D8] bg-white p-5 sm:p-6">
        <div className="space-y-5">
          <SpotPicker
            id="nearby-anchor"
            label="기준 여행지"
            spots={spots}
            regions={regions}
            value={anchorId}
            onChange={setAnchorId}
            disabled={!connected || spots.length === 0}
          />

          <div className="grid grid-cols-1 gap-5 border-t border-[#EFECE6] pt-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="nearby-radius" className="text-sm font-semibold text-[#17221D]">
                  탐색 반경 (직선거리)
                </label>
                <span className="text-xs text-[#7A847E]">1 ~ 500 km</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <input
                    id="nearby-radius"
                    type="text"
                    inputMode="decimal"
                    value={radiusInput}
                    disabled={!connected}
                    onChange={(e) => setRadiusInput(e.target.value)}
                    className="w-24 rounded-md border border-[#D8D4CA] bg-white py-2 pl-3 pr-8 font-mono-num text-sm font-semibold text-[#17221D] focus:border-[#1B4332] focus:outline-none disabled:bg-[#F3F1EC]"
                  />
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[#7A847E]">
                    km
                  </span>
                </div>

                <div className="flex items-center gap-1" role="group" aria-label="반경 빠른 선택">
                  {QUICK_RADII.map((r) => {
                    const active = radiusInput.trim() === String(r);
                    return (
                      <button
                        key={r}
                        type="button"
                        disabled={!connected}
                        onClick={() => setRadiusInput(String(r))}
                        className={`rounded-md px-3 py-2 font-mono-num text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#0E6F68] text-white'
                            : 'bg-[#F0EDE7] text-[#45524C] hover:bg-[#E5E0D7]'
                        }`}
                      >
                        {r} km
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-semibold text-[#17221D]">관광 유형</span>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="관광 유형 선택">
                {typeOptions.map((type) => {
                  const active = tourismType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      disabled={!connected}
                      onClick={() => setTourismType(type)}
                      className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#1B4332] text-white'
                          : 'border border-[#DDD8CE] bg-white text-[#45524C] hover:bg-[#F5F3EE]'
                      }`}
                    >
                      {type}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[#E5CECE] bg-[#FDF8F8] px-5 py-4 text-sm text-[#7F2323]"
        >
          {error}
        </div>
      )}

      {loading && !data && !error && (
        <div className="rounded-lg border border-[#E4E0D8] bg-white px-6 py-8 text-sm text-[#6B756F]">
          주변 여행지를 찾는 중입니다...
        </div>
      )}

      {data && (
        <>
          {/* Natural result summary bar */}
          <div className="flex flex-col gap-3 border-b border-[#E4E0D8] pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <p className="text-base font-semibold text-[#17221D]">
                {data.anchor.spot_name} 반경{' '}
                <span className="font-mono-num text-[#1B4332]">{data.radiusKm}km</span> 안에서{' '}
                <span className="font-mono-num text-[#1B4332]">
                  {data.totalCount.toLocaleString('ko-KR')}곳
                </span>
                을 찾았습니다.
              </p>
              <p className="text-xs text-[#6B756F]">
                유형: {data.type} · 표시된 거리는 실제 이동거리가 아닌 직선거리입니다.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onOpenCustomRadius(data.anchor.source_id, data.type)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] hover:underline whitespace-nowrap shrink-0"
            >
              이 기준점으로 맞춤 탐색 반경 계산하기
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Interactive Map + Synchronized Destination List */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
            <div className="lg:sticky lg:top-20">
              <SpotMap
                anchor={data.anchor}
                points={data.items}
                radiusKm={data.radiusKm}
                selectedSpotId={selectedSpotId}
                onSelectSpot={handleSelectFromMap}
                title={`${data.anchor.spot_name} 주변 ${data.radiusKm} km`}
                heightClass="h-80 lg:h-[480px]"
              />
            </div>

            <section className="rounded-lg border border-[#E4E0D8] bg-white">
              <div className="border-b border-[#ECE9E2] px-5 py-4">
                <h2 className="text-base font-semibold text-[#17221D]">
                  주변 여행지 목록 ({data.items.length}곳)
                </h2>
                <p className="mt-0.5 text-xs text-[#6B756F]">
                  지도 마커나 목록 항목을 누르면 서로 위치가 연결됩니다.
                </p>
              </div>

              {data.items.length === 0 ? (
                <div className="space-y-3 px-6 py-12 text-center">
                  <p className="text-sm font-medium text-[#17221D]">
                    {data.radiusKm}km 안에는 조건에 맞는 여행지가 없습니다.
                  </p>
                  <p className="text-xs text-[#6B756F]">
                    탐색 반경을 넓히거나 맞춤 탐색 반경에서 필요한 거리를 바로 계산해 보세요.
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenCustomRadius(data.anchor.source_id, data.type)}
                    className="mt-1 inline-flex items-center gap-1.5 rounded-md bg-[#1B4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#143326]"
                  >
                    맞춤 탐색 반경으로 찾기
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#EFECE6] lg:max-h-[480px] lg:overflow-y-auto">
                  {data.items.map((item) => {
                    const inCourse = courseIds.has(item.source_id);
                    const isSelected = selectedSpotId === item.source_id;
                    return (
                      <li
                        key={item.source_id}
                        ref={(el) => {
                          if (el) itemRefs.current.set(item.source_id, el);
                          else itemRefs.current.delete(item.source_id);
                        }}
                        className={`px-5 py-4 transition-colors ${
                          isSelected ? 'bg-[#F3F7F5]' : 'hover:bg-[#FAF8F4]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedSpotId(item.source_id)}
                            className="min-w-0 flex-1 space-y-1 text-left"
                          >
                            <h3 className="text-sm font-semibold text-[#17221D]">
                              {item.spot_name}
                            </h3>
                            <p className="text-xs text-[#525E58]">
                              {item.tourism_type} · {item.region}
                              {item.district ? ` ${item.district}` : ''}
                            </p>
                            {item.address && (
                              <p className="text-xs text-[#7A847E]">{item.address}</p>
                            )}
                          </button>

                          <div className="shrink-0 text-right">
                            <p className="font-mono-num text-sm font-semibold text-[#1B4332]">
                              {item.distance_km !== null
                                ? `${item.distance_km.toFixed(3)} km`
                                : '-'}
                            </p>
                            <p className="text-[11px] text-[#7A847E]">직선거리</p>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => onAddToCourse(item)}
                            disabled={inCourse}
                            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                              inCourse
                                ? 'bg-[#EFECE6] text-[#7A847E]'
                                : 'border border-[#1B4332] text-[#1B4332] hover:bg-[#1B4332] hover:text-white'
                            }`}
                          >
                            {inCourse ? (
                              <>
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                코스에 담김
                              </>
                            ) : (
                              <>
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                코스 담기
                              </>
                            )}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          {/* Type Distribution Bar Chart */}
          {data.typeDistribution.length > 0 && (
            <section className="rounded-lg border border-[#E4E0D8] bg-white p-6">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-semibold text-[#17221D]">주변 여행지 유형 분포</h2>
                <span className="text-xs text-[#6B756F]">
                  반경 {data.radiusKm}km 내 {data.totalCount}곳 기준
                </span>
              </div>

              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.typeDistribution}
                    margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#EAE6DF" vertical={false} />
                    <XAxis dataKey="type" tick={{ fontSize: 12, fill: '#3C4842' }} />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 12, fill: '#6B756F' }}
                      width={32}
                    />
                    <Tooltip
                      formatter={(value: unknown) => [`${String(value)}곳`, '여행지 수']}
                      contentStyle={{
                        borderRadius: '8px',
                        borderColor: '#E4E0D8',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" fill="#0E6F68" radius={[4, 4, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
