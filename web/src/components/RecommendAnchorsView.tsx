import { ArrowRight, MapPin } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ApiError, fetchRecommendAnchors } from '../lib/api';
import type { RecommendAnchorsResponse } from '../types/compass';

interface RecommendAnchorsViewProps {
  regions: string[];
  tourismTypes: string[];
  connected: boolean;
  initialRegion?: string;
  initialType?: string;
  onSelectForCustomRadius: (anchorId: string, type: string, n: number) => void;
  onSelectForNearby: (anchorId: string) => void;
}

const DEFAULT_REGIONS = ['서울', '부산', '제주'];
const QUICK_N_OPTIONS = [1, 3, 5, 10];

export function RecommendAnchorsView({
  regions,
  tourismTypes,
  connected,
  initialRegion,
  initialType,
  onSelectForCustomRadius,
  onSelectForNearby,
}: RecommendAnchorsViewProps) {
  const availableRegions = regions.length > 0 ? regions : DEFAULT_REGIONS;
  const [region, setRegion] = useState<string>(initialRegion || availableRegions[0] || '서울');
  const [tourismType, setTourismType] = useState<string>(initialType || '전체');
  const [countInput, setCountInput] = useState<string>('3');
  const [data, setData] = useState<RecommendAnchorsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialRegion && availableRegions.includes(initialRegion)) {
      setRegion(initialRegion);
    }
  }, [initialRegion, availableRegions]);

  useEffect(() => {
    if (initialType) {
      setTourismType(initialType);
    }
  }, [initialType]);

  useEffect(() => {
    if (availableRegions.length > 0 && !availableRegions.includes(region)) {
      setRegion(availableRegions[0]);
    }
  }, [availableRegions, region]);

  useEffect(() => {
    if (!connected || !region) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchRecommendAnchors(
          { region, type: tourismType, n: countInput.trim() },
          controller.signal,
        );
        setData(result);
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
  }, [connected, region, tourismType, countInput]);

  const maxFulfilledRadius = useMemo(() => {
    if (!data) return 1;
    const values = data.recommendations
      .map((r) => r.min_radius_km)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0);
    return values.length > 0 ? Math.max(...values) : 1;
  }, [data]);

  const typeOptions = ['전체', ...tourismTypes];

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-semibold text-[#0E6F68]">지역별 출발지 제안</p>
        <h1 className="font-editorial text-2xl font-semibold tracking-tight text-[#17221D] sm:text-3xl">
          여행 시작점 추천
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#525E58]">
          선택한 지역에서 출발할 때, 원하는 테마의 추가 여행지를 가장 가까운 범위 안에 품고 있는
          후보지 10곳을 추천합니다.
        </p>
      </header>

      {/* Controls */}
      <section className="rounded-lg border border-[#E4E0D8] bg-white p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-2">
            <span className="block text-sm font-semibold text-[#17221D]">여행 지역</span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="여행 지역 선택">
              {availableRegions.map((r) => {
                const active = region === r;
                return (
                  <button
                    key={r}
                    type="button"
                    disabled={!connected}
                    onClick={() => setRegion(r)}
                    className={`rounded-md px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#1B4332] text-white'
                        : 'border border-[#DDD8CE] bg-white text-[#45524C] hover:bg-[#F5F3EE]'
                    }`}
                  >
                    {r}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-semibold text-[#17221D]">선호 관광 유형</span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="선호 유형 선택">
              {typeOptions.map((type) => {
                const active = tourismType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    disabled={!connected}
                    onClick={() => setTourismType(type)}
                    className={`rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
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

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="recommend-n" className="text-sm font-semibold text-[#17221D]">
                추가 방문 희망 장소 수
              </label>
              <span className="text-xs text-[#7A847E]">1 ~ 120곳</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="recommend-n"
                type="text"
                inputMode="numeric"
                value={countInput}
                disabled={!connected}
                onChange={(e) => setCountInput(e.target.value)}
                className="w-20 rounded-md border border-[#D8D4CA] bg-white px-3 py-2 font-mono-num text-sm font-semibold text-[#17221D] focus:border-[#1B4332] focus:outline-none disabled:bg-[#F3F1EC]"
              />
              {QUICK_N_OPTIONS.map((num) => {
                const active = countInput.trim() === String(num);
                return (
                  <button
                    key={num}
                    type="button"
                    disabled={!connected}
                    onClick={() => setCountInput(String(num))}
                    className={`rounded-md px-2.5 py-2 font-mono-num text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#0E6F68] text-white'
                        : 'bg-[#F0EDE7] text-[#45524C] hover:bg-[#E5E0D7]'
                    }`}
                  >
                    {num}곳
                  </button>
                );
              })}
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
          {region} 지역의 추천 시작점을 찾는 중입니다...
        </div>
      )}

      {data && (
        <section className={`space-y-4 transition-opacity ${loading ? 'opacity-65' : 'opacity-100'}`}>
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <h2 className="text-base font-semibold text-[#17221D]">
              {data.region} 추천 시작점 TOP {data.recommendations.length}
              {loading && (
                <span className="ml-2 text-xs font-normal text-[#0E6F68]">불러오는 중...</span>
              )}
            </h2>
            <p className="text-xs text-[#6B756F]">
              유형: {data.type} · 추가 {data.requestedCount}곳 확보 기준 (직선거리)
            </p>
          </div>

          {data.recommendations.length === 0 ? (
            <div className="rounded-lg border border-[#E4E0D8] bg-white px-6 py-12 text-center text-sm text-[#6B756F]">
              선택한 지역에서 추천할 시작점을 찾지 못했습니다.
            </div>
          ) : (
            <ol className="divide-y divide-[#E9E5DD] rounded-lg border border-[#E4E0D8] bg-white">
              {data.recommendations.map((item) => {
                const isFulfilled = item.min_radius_km !== null && item.status === '충족';
                const ratioPercent = isFulfilled
                  ? Math.max(8, Math.min(100, (item.min_radius_km! / maxFulfilledRadius) * 100))
                  : 0;

                return (
                  <li
                    key={item.source_id}
                    className="flex flex-col gap-4 px-5 py-5 transition-colors hover:bg-[#FAF8F4] md:flex-row md:items-center md:justify-between"
                  >
                    {/* Left: Rank + Destination Name + Proportion Bar */}
                    <div className="flex min-w-0 flex-1 items-start gap-4">
                      <span
                        className={`mt-0.5 w-7 shrink-0 font-mono-num text-base font-bold ${
                          item.rank === 1 && isFulfilled ? 'text-[#1B4332]' : 'text-[#7A847E]'
                        }`}
                      >
                        {String(item.rank).padStart(2, '0')}
                      </span>

                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                          <h3 className="text-base font-semibold text-[#17221D]">
                            {item.spot_name}
                          </h3>
                          <span className="text-xs text-[#6B756F]">
                            {item.region} · 일치 후보 {item.available_count}곳
                          </span>
                        </div>

                        {isFulfilled ? (
                          <div className="flex items-center gap-3">
                            <div className="h-1.5 w-full max-w-[240px] overflow-hidden rounded-full bg-[#ECE8E0]">
                              <div
                                className="h-full rounded-full bg-[#1B4332]"
                                style={{ width: `${ratioPercent}%` }}
                              />
                            </div>
                            <span className="font-mono-num text-sm font-semibold text-[#1B4332] whitespace-nowrap">
                              {item.min_radius_km!.toFixed(3)} km
                            </span>
                          </div>
                        ) : (
                          <p className="text-xs font-medium text-[#9A5A13]">
                            후보 부족 — 필요한 반경을 산출할 수 없습니다
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Right: Direct Navigation Actions */}
                    <div className="flex shrink-0 items-center gap-2 pl-11 md:pl-0">
                      <button
                        type="button"
                        onClick={() =>
                          onSelectForCustomRadius(item.source_id, data.type, data.requestedCount)
                        }
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#1B4332] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#143326] whitespace-nowrap"
                      >
                        맞춤 탐색 반경
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectForNearby(item.source_id)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#D8D4CA] bg-white px-3 py-2 text-xs font-medium text-[#45524C] transition-colors hover:bg-[#F3F0EA] whitespace-nowrap"
                      >
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        주변 탐색
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          <p className="text-xs leading-relaxed text-[#6B756F]">
            안내: 시작점은 선택한 지역({data.region}) 안에서 고르되 주변 후보는 수집된 전체 지역에서
            찾으므로, 조건에 따라 큰 반경이 나타날 수 있습니다. 모든 거리는 직선거리 기준입니다.
          </p>
        </section>
      )}
    </div>
  );
}
