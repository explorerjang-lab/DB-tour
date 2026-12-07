import { AlertCircle, Check, Compass, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ApiError, fetchCustomRadius } from '../lib/api';
import type { CustomRadiusResponse, Spot } from '../types/compass';
import { SpotMap } from './SpotMap';
import { SpotPicker } from './SpotPicker';

interface CustomRadiusViewProps {
  spots: Spot[];
  regions: string[];
  tourismTypes: string[];
  connected: boolean;
  initialAnchorId: string;
  initialType: string;
  initialN: number;
  courseIds: Set<string>;
  onAddToCourse: (spot: Spot) => void;
  onSyncSelection: (anchorId: string, type: string, n: number) => void;
}

const QUICK_N_OPTIONS = [1, 3, 5, 10];

function formatThemeNoun(type: string): string {
  if (type === '전체') return '주변 여행지';
  if (type.endsWith('관광')) return `${type}지`;
  return `${type} 장소`;
}

export function CustomRadiusView({
  spots,
  regions,
  tourismTypes,
  connected,
  initialAnchorId,
  initialType,
  initialN,
  courseIds,
  onAddToCourse,
  onSyncSelection,
}: CustomRadiusViewProps) {
  const [anchorId, setAnchorId] = useState<string>(initialAnchorId);
  const [tourismType, setTourismType] = useState<string>(initialType || '전체');
  const [countInput, setCountInput] = useState<string>(String(initialN || 3));
  const [data, setData] = useState<CustomRadiusResponse | null>(null);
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
    if (initialType) {
      setTourismType(initialType);
    }
  }, [initialType]);

  useEffect(() => {
    if (initialN >= 1 && initialN <= 120) {
      setCountInput(String(initialN));
    }
  }, [initialN]);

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
        const result = await fetchCustomRadius(
          { anchor: anchorId, type: tourismType, n: countInput.trim() },
          controller.signal,
        );
        setData(result);
        setSelectedSpotId(null);
        onSyncSelection(anchorId, tourismType, result.requestedCount);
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
  }, [connected, anchorId, tourismType, countInput]);

  const handleSelectFromMap = (sourceId: string) => {
    setSelectedSpotId(sourceId);
    const el = itemRefs.current.get(sourceId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleSwitchAnchor = (nextId: string) => {
    setAnchorId(nextId);
    setSelectedSpotId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const typeOptions = ['전체', ...tourismTypes];

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-semibold text-[#0E6F68]">TRIP COMPASS 대표 기능</p>
        <h1 className="font-editorial text-2xl font-semibold tracking-tight text-[#17221D] sm:text-3xl">
          맞춤 탐색 반경
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#525E58]">
          기준 여행지에서 원하는 테마의 장소를 몇 곳 더 둘러보고 싶은지 정하면, 필요한 최소 탐색
          반경을 찾아드립니다.
        </p>
      </header>

      {/* Controls */}
      <section className="rounded-lg border border-[#E4E0D8] bg-white p-5 sm:p-6">
        <div className="space-y-6">
          <SpotPicker
            id="custom-radius-anchor"
            label="기준 여행지"
            spots={spots}
            regions={regions}
            value={anchorId}
            onChange={setAnchorId}
            disabled={!connected || spots.length === 0}
          />

          <div className="grid grid-cols-1 gap-6 border-t border-[#EFECE6] pt-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div className="space-y-2">
              <span className="block text-sm font-semibold text-[#17221D]">선호 관광 유형</span>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="선호 관광 유형 선택">
                {typeOptions.map((type) => {
                  const active = tourismType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      disabled={!connected}
                      onClick={() => setTourismType(type)}
                      className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1B4332] ${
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
                <label htmlFor="custom-radius-n" className="text-sm font-semibold text-[#17221D]">
                  추가 방문 희망 장소 수
                </label>
                <span className="text-xs text-[#7A847E]">1 ~ 120곳</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="custom-radius-n"
                  type="text"
                  inputMode="numeric"
                  value={countInput}
                  disabled={!connected}
                  onChange={(e) => setCountInput(e.target.value)}
                  className="w-24 rounded-md border border-[#D8D4CA] bg-white px-3 py-2 font-mono-num text-sm font-semibold text-[#17221D] focus:border-[#1B4332] focus:outline-none disabled:bg-[#F3F1EC]"
                />

                <div className="flex items-center gap-1" role="group" aria-label="장소 수 빠른 선택">
                  {QUICK_N_OPTIONS.map((num) => {
                    const active = countInput.trim() === String(num);
                    return (
                      <button
                        key={num}
                        type="button"
                        disabled={!connected}
                        onClick={() => setCountInput(String(num))}
                        className={`rounded-md px-3 py-2 font-mono-num text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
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
          필요한 탐색 반경을 계산하는 중입니다...
        </div>
      )}

      {data && (
        <>
          {/* Heroic Natural-Language Result Banner */}
          <section className="rounded-lg border border-[#D4DDD7] bg-[#F2F6F4] p-6 sm:p-8">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,0.9fr)] lg:items-center">
              <div className="space-y-3">
                {data.summary.status === '충족' && data.summary.min_radius_km !== null ? (
                  <>
                    <p className="text-xs font-semibold text-[#0E6F68]">탐색 반경 안내</p>
                    <h2 className="font-editorial text-xl font-semibold leading-snug text-[#17221D] sm:text-2xl">
                      {formatThemeNoun(data.type)} {data.requestedCount}곳을 더 둘러보고 싶다면,{' '}
                      <span className="text-[#1B4332]">{data.summary.anchor_name}</span>에서 약{' '}
                      <span className="font-mono-num text-[#1B4332]">
                        {data.summary.min_radius_km.toFixed(2)}km
                      </span>
                      까지 탐색해 보세요.
                    </h2>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#9A5A13]">
                      <AlertCircle className="h-4 w-4" aria-hidden="true" />
                      <span>{data.summary.status}</span>
                    </div>
                    <h2 className="font-editorial text-xl font-semibold leading-snug text-[#17221D] sm:text-2xl">
                      {data.summary.status === '좌표 없음'
                        ? `${data.summary.anchor_name}의 위치 정보가 없어 반경을 계산할 수 없습니다.`
                        : `선택한 조건의 여행지가 ${data.summary.available_count}곳뿐이어서 ${data.requestedCount}곳의 최소 반경을 산출할 수 없습니다.`}
                    </h2>
                    <p className="text-sm text-[#525E58]">
                      희망 장소 수를 줄이거나 선호 관광 유형을 &lsquo;전체&rsquo;로 넓혀 보세요.
                    </p>
                  </>
                )}

                <p className="text-xs text-[#525E58]">
                  표시된 거리는 실제 이동거리가 아닌 직선거리이며, 아래 목록은 가까운 거리순입니다.
                </p>
              </div>

              {/* Exact Tabular Readout */}
              <dl className="grid grid-cols-2 gap-4 border-t border-[#D6E0DA] pt-5 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
                <div>
                  <dt className="text-xs text-[#525E58]">최소 탐색 반경</dt>
                  <dd
                    className={`mt-1 font-mono-num text-2xl font-bold ${
                      data.summary.min_radius_km !== null ? 'text-[#1B4332]' : 'text-[#9A5A13]'
                    }`}
                  >
                    {data.summary.min_radius_km !== null
                      ? `${data.summary.min_radius_km.toFixed(3)} km`
                      : '산출 불가'}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-[#525E58]">조건 일치 후보</dt>
                  <dd className="mt-1 font-mono-num text-2xl font-bold text-[#17221D]">
                    {data.summary.available_count.toLocaleString('ko-KR')}
                    <span className="ml-1 text-sm font-normal text-[#525E58]">곳</span>
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          {/* Split Map & Ranked Candidate List */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
            <div className="lg:sticky lg:top-20">
              <SpotMap
                anchor={data.anchor}
                points={data.candidates}
                radiusKm={data.summary.min_radius_km}
                selectedSpotId={selectedSpotId}
                onSelectSpot={handleSelectFromMap}
                title={
                  data.summary.min_radius_km !== null
                    ? `${data.summary.anchor_name} 기준 반경 ${data.summary.min_radius_km.toFixed(3)} km`
                    : `${data.summary.anchor_name} 주변 위치`
                }
                heightClass="h-80 lg:h-[460px]"
              />
            </div>

            <section className="rounded-lg border border-[#E4E0D8] bg-white">
              <div className="flex items-baseline justify-between gap-2 border-b border-[#ECE9E2] px-5 py-4">
                <div>
                  <h2 className="text-base font-semibold text-[#17221D]">
                    가까운 여행지 ({data.candidates.length}곳)
                  </h2>
                  <p className="mt-0.5 text-xs text-[#6B756F]">
                    장소를 누르면 지도에서 위치를 확인할 수 있습니다.
                  </p>
                </div>
              </div>

              {data.candidates.length === 0 ? (
                <div className="px-6 py-12 text-center text-sm text-[#6B756F]">
                  조건에 맞는 주변 여행지가 없습니다.
                </div>
              ) : (
                <ol className="divide-y divide-[#EFECE6] lg:max-h-[460px] lg:overflow-y-auto">
                  {data.candidates.map((item) => {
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
                            className="flex min-w-0 flex-1 items-start gap-3 text-left"
                          >
                            <span className="mt-0.5 w-6 shrink-0 font-mono-num text-xs font-semibold text-[#0E6F68]">
                              {String(item.distance_rank).padStart(2, '0')}
                            </span>
                            <div className="min-w-0 space-y-1">
                              <h3 className="text-sm font-semibold text-[#17221D]">
                                {item.spot_name}
                              </h3>
                              <p className="text-xs text-[#525E58]">
                                {item.tourism_type} · {item.region}
                              </p>
                              {item.address && (
                                <p className="text-xs text-[#7A847E]">{item.address}</p>
                              )}
                            </div>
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

                        <div className="mt-3 flex items-center justify-end gap-2 pl-9">
                          <button
                            type="button"
                            onClick={() =>
                              onAddToCourse({
                                source_id: item.source_id,
                                spot_name: item.spot_name,
                                region: item.region,
                                district: null,
                                tourism_type: item.tourism_type,
                                address: item.address,
                                latitude: item.latitude,
                                longitude: item.longitude,
                              })
                            }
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

                          <button
                            type="button"
                            onClick={() => handleSwitchAnchor(item.source_id)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#DDD8CE] bg-white px-2.5 py-1.5 text-xs font-medium text-[#45524C] transition-colors hover:bg-[#F3F0EA] whitespace-nowrap"
                          >
                            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                            여기서 다시 찾기
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
