import { ArrowRight, Compass, MapPin, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { HealthResponse, NavTab, RegionCount, Spot } from '../types/compass';
import { CompassVisual } from './CompassVisual';
import { DbStatusNotice } from './DbStatusNotice';

interface HomeViewProps {
  health: HealthResponse | null;
  healthLoading: boolean;
  spots: Spot[];
  regionCounts: RegionCount[];
  tourismTypes: string[];
  onRetryHealth: () => void;
  onNavigate: (tab: NavTab) => void;
  onStartCustomRadius: (anchorId?: string, type?: string) => void;
  onStartNearby: (anchorId: string) => void;
  onStartRecommend: (region?: string, type?: string) => void;
}

const REGION_CAPTIONS: Record<string, string> = {
  서울: '도심의 고궁·전시 공간부터 산책길까지',
  부산: '바다와 해안 산책로, 개성 있는 문화 공간',
  제주: '오름과 숲, 섬 전역에 펼쳐진 자연과 체험',
};

const THEME_CAPTIONS: Record<string, string> = {
  자연관광: '산과 공원, 바다와 숲을 따라 걷는 여정',
  역사관광: '시간이 쌓인 유적과 전통 공간 탐방',
  문화관광: '미술관, 공연장, 골목 문화와 전시 공간',
  '레저·체험': '트레킹, 해양 활동과 체험 중심 여행',
};

export function HomeView({
  health,
  healthLoading,
  spots,
  regionCounts,
  tourismTypes,
  onRetryHealth,
  onNavigate,
  onStartCustomRadius,
  onStartNearby,
  onStartRecommend,
}: HomeViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [browseRegion, setBrowseRegion] = useState<string>('전체');
  const [browseTheme, setBrowseTheme] = useState<string>('전체');
  const [showAllBrowse, setShowAllBrowse] = useState(false);

  const isConnected = Boolean(health?.connected);

  const themeCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const spot of spots) {
      map.set(spot.tourism_type, (map.get(spot.tourism_type) ?? 0) + 1);
    }
    return tourismTypes.map((type) => ({
      type,
      count: map.get(type) ?? 0,
    }));
  }, [spots, tourismTypes]);

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return spots
      .filter((spot) => {
        const hay = [
          spot.spot_name,
          spot.region,
          spot.district ?? '',
          spot.tourism_type,
          spot.address ?? '',
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 8);
  }, [spots, searchQuery]);

  const browsedSpots = useMemo(() => {
    return spots.filter((spot) => {
      if (browseRegion !== '전체' && spot.region !== browseRegion) return false;
      if (browseTheme !== '전체' && spot.tourism_type !== browseTheme) return false;
      return true;
    });
  }, [spots, browseRegion, browseTheme]);

  const visibleBrowsedSpots = showAllBrowse ? browsedSpots : browsedSpots.slice(0, 9);

  const regionSummaryText = useMemo(() => {
    if (regionCounts.length === 0) return '';
    return regionCounts.map((r) => `${r.region} ${r.count}`).join(' · ');
  }, [regionCounts]);

  return (
    <div className="space-y-16">
      {/* Editorial Hero + Immediate Spot Search */}
      <section className="grid grid-cols-1 gap-10 pt-2 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.95fr)] lg:items-stretch">
        <div className="flex flex-col justify-between space-y-8">
          <div className="space-y-5">
            <h1 className="font-editorial text-3xl font-semibold leading-tight tracking-tight text-[#17221D] sm:text-4xl lg:text-[42px] lg:leading-[1.22]">
              한 곳에서 시작하는 새로운 여행.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[#525E58] sm:text-lg">
              가고 싶은 장소를 정해 보세요. 취향에 맞는 다음 여행지를 찾아드립니다.
            </p>
          </div>

          {/* Live Tourist Spot Search */}
          <div className="space-y-2.5">
            <label htmlFor="home-spot-search" className="block text-xs font-medium text-[#525E58]">
              여행지 이름으로 바로 시작하기
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A847E]"
                aria-hidden="true"
              />
              <input
                id="home-spot-search"
                type="text"
                value={searchQuery}
                disabled={!isConnected}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isConnected
                    ? '예: 익선동 한옥거리, 관악산, 해운대, 성산...'
                    : '여행지 목록을 불러오는 중입니다...'
                }
                className="w-full rounded-lg border border-[#D4CFC5] bg-white py-3.5 pl-10 pr-4 text-sm text-[#17221D] placeholder:text-[#8C948F] focus:border-[#1B4332] focus:outline-none disabled:bg-[#F2EFE8]"
              />

              {/* Instant search results dropdown */}
              {searchQuery.trim() !== '' && isConnected && (
                <div className="absolute left-0 right-0 top-full z-20 mt-1.5 max-h-80 overflow-y-auto rounded-lg border border-[#DCD7CC] bg-white shadow-sm">
                  {searchMatches.length === 0 ? (
                    <p className="px-4 py-4 text-sm text-[#6B756F]">
                      &lsquo;{searchQuery.trim()}&rsquo;와 일치하는 여행지를 찾지 못했습니다.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#EFECE6]">
                      {searchMatches.map((spot) => (
                        <li
                          key={spot.source_id}
                          className="flex flex-col gap-2 px-4 py-3 hover:bg-[#FAF8F4] sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#17221D]">
                              {spot.spot_name}
                            </p>
                            <p className="truncate text-xs text-[#6B756F]">
                              {spot.region}
                              {spot.district ? ` ${spot.district}` : ''} · {spot.tourism_type}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onStartCustomRadius(spot.source_id, '전체')}
                              className="rounded-md bg-[#1B4332] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#143326] whitespace-nowrap"
                            >
                              맞춤 반경
                            </button>
                            <button
                              type="button"
                              onClick={() => onStartNearby(spot.source_id)}
                              className="rounded-md border border-[#D4CFC5] bg-white px-3 py-1.5 text-xs font-medium text-[#17221D] transition-colors hover:bg-[#F3F0EA] whitespace-nowrap"
                            >
                              주변 탐색
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onStartCustomRadius()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1B4332] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#143326] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332] whitespace-nowrap shrink-0"
            >
              맞춤 탐색 반경 시작하기
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onStartRecommend()}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1B4332] underline-offset-4 hover:underline whitespace-nowrap shrink-0"
            >
              여행 시작점 추천 보기
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Right visual slot — bespoke minimalist cartographic SVG */}
        <CompassVisual
          totalCount={isConnected ? health?.count : null}
          regionSummary={regionSummaryText}
        />
      </section>

      {/* Connection error notice only if disconnected */}
      <DbStatusNotice health={health} loading={healthLoading} onRetry={onRetryHealth} />

      {/* Featured Core Journeys (2-Column Editorial Split) */}
      <section className="border-t border-[#E4E0D8] pt-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <div className="flex flex-col justify-between space-y-5 rounded-lg border border-[#D4DDD7] bg-[#F2F6F4] p-7">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#0E6F68]">대표 기능 · 맞춤 탐색 반경</p>
              <h2 className="font-editorial text-2xl font-semibold text-[#17221D]">
                원하는 여행지 수에 맞춰
                <br />
                탐색 반경을 역으로 찾아드립니다
              </h2>
              <p className="text-sm leading-relaxed text-[#45544D]">
                기준 여행지와 선호 테마, 추가로 가고 싶은 장소 수를 고르면 그 조건을 채우기 위해
                어디까지 넓혀서 둘러봐야 하는지 최소 탐색 반경을 바로 계산해 드립니다.
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onStartCustomRadius()}
                className="inline-flex items-center gap-2 rounded-md bg-[#1B4332] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#143326]"
              >
                맞춤 탐색 반경 열기
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between space-y-5 rounded-lg border border-[#E4E0D8] bg-white p-7">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#525E58]">출발지 선택 · 여행 시작점 추천</p>
              <h2 className="font-editorial text-2xl font-semibold text-[#17221D]">
                어디서 출발할지 고민된다면
                <br />
                가장 알찬 시작점을 추천받으세요
              </h2>
              <p className="text-sm leading-relaxed text-[#525E58]">
                서울·부산·제주 가운데 여행할 지역과 취향을 고르면, 가장 좁은 범위 안에서 원하는
                여행지를 모을 수 있는 출발 후보지 10곳을 정리해 드립니다.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onStartRecommend()}
                className="inline-flex items-center gap-2 rounded-md border border-[#1B4332] bg-white px-4 py-2.5 text-sm font-medium text-[#1B4332] transition-colors hover:bg-[#1B4332] hover:text-white"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                여행 시작점 추천
              </button>
              <button
                type="button"
                onClick={() => onNavigate('compare')}
                className="text-sm font-medium text-[#525E58] underline-offset-4 hover:text-[#17221D] hover:underline"
              >
                두 기준점 비교하기
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Regional Exploration: Seoul · Busan · Jeju */}
      {regionCounts.length > 0 && (
        <section className="space-y-6 border-t border-[#E4E0D8] pt-12">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-[#17221D]">지역별 탐색</h2>
              <p className="mt-1 text-sm text-[#525E58]">
                여행하고 싶은 지역을 선택해 추천 시작점을 확인하거나 아래 목록에서 장소를 골라보세요.
              </p>
            </div>
            {typeof health?.count === 'number' && (
              <p className="font-mono-num text-xs text-[#6B756F]">
                수집 표본 총 {health.count.toLocaleString('ko-KR')}곳
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {regionCounts.map((item) => (
              <div
                key={item.region}
                className="flex flex-col justify-between rounded-lg border border-[#E4E0D8] bg-white p-6"
              >
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-editorial text-xl font-semibold text-[#17221D]">
                      {item.region}
                    </h3>
                    <span className="font-mono-num text-sm font-semibold text-[#1B4332]">
                      {item.count}곳
                    </span>
                  </div>
                  <p className="text-sm text-[#525E58]">
                    {REGION_CAPTIONS[item.region] || `${item.region} 지역의 주요 여행지`}
                  </p>
                </div>

                <div className="mt-5 flex items-center gap-4 border-t border-[#EFECE6] pt-4 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => onStartRecommend(item.region, '전체')}
                    className="inline-flex items-center gap-1 text-[#1B4332] hover:underline"
                  >
                    시작점 추천
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBrowseRegion(item.region);
                      setBrowseTheme('전체');
                      setShowAllBrowse(false);
                      document.getElementById('home-destination-browser')?.scrollIntoView({
                        behavior: 'smooth',
                      });
                    }}
                    className="text-[#525E58] hover:text-[#17221D] hover:underline"
                  >
                    장소 목록 보기
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Theme Exploration */}
      {themeCounts.length > 0 && (
        <section className="space-y-6 border-t border-[#E4E0D8] pt-12">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#17221D]">테마별 탐색</h2>
            <p className="mt-1 text-sm text-[#525E58]">
              관심 있는 여행 테마를 선택하면 해당 테마에 맞춘 탐색 반경을 바로 계산할 수 있습니다.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {themeCounts.map((item) => (
              <button
                key={item.type}
                type="button"
                onClick={() => onStartCustomRadius(undefined, item.type)}
                className="group flex flex-col justify-between rounded-lg border border-[#E4E0D8] bg-white p-5 text-left transition-colors hover:border-[#1B4332]"
              >
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-base font-semibold text-[#17221D]">{item.type}</h3>
                    <span className="font-mono-num text-xs font-semibold text-[#0E6F68]">
                      {item.count}곳
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#525E58]">
                    {THEME_CAPTIONS[item.type] || `${item.type} 중심의 여행지 탐색`}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#1B4332] group-hover:underline">
                  이 테마로 반경 찾기
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Interactive Destination Quick Browser */}
      {spots.length > 0 && (
        <section id="home-destination-browser" className="space-y-5 border-t border-[#E4E0D8] pt-12">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-[#17221D]">
                여행지 둘러보기
              </h2>
              <p className="mt-1 text-sm text-[#525E58]">
                마음에 드는 장소를 고르면 주변 여행지와 맞춤 탐색 반경을 바로 확인할 수 있습니다.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1" role="group" aria-label="목록 지역 선택">
                {['전체', ...regionCounts.map((r) => r.region)].map((region) => (
                  <button
                    key={region}
                    type="button"
                    onClick={() => {
                      setBrowseRegion(region);
                      setShowAllBrowse(false);
                    }}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      browseRegion === region
                        ? 'bg-[#1B4332] text-white'
                        : 'bg-[#EFECE6] text-[#525E58] hover:text-[#17221D]'
                    }`}
                  >
                    {region}
                  </button>
                ))}
              </div>

              <select
                aria-label="목록 테마 선택"
                value={browseTheme}
                onChange={(e) => {
                  setBrowseTheme(e.target.value);
                  setShowAllBrowse(false);
                }}
                className="rounded-md border border-[#D8D4CA] bg-white px-3 py-1.5 text-xs text-[#17221D] focus:border-[#1B4332] focus:outline-none"
              >
                <option value="전체">전체 테마</option>
                {tourismTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {browsedSpots.length === 0 ? (
            <p className="rounded-lg border border-[#E4E0D8] bg-white px-6 py-8 text-center text-sm text-[#6B756F]">
              선택한 지역과 테마에 해당하는 여행지가 없습니다.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 divide-y divide-[#E9E5DD] rounded-lg border border-[#E4E0D8] bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-3">
                {visibleBrowsedSpots.map((spot) => (
                  <div
                    key={spot.source_id}
                    className="flex flex-col justify-between gap-3 border-b border-[#EFECE6] p-5 sm:border-r"
                  >
                    <div className="space-y-1">
                      <p className="text-xs text-[#6B756F]">
                        {spot.region}
                        {spot.district ? ` ${spot.district}` : ''} · {spot.tourism_type}
                      </p>
                      <h3 className="text-base font-semibold text-[#17221D]">{spot.spot_name}</h3>
                      {spot.address && (
                        <p className="line-clamp-1 text-xs text-[#6B756F]">{spot.address}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-3 pt-1 text-xs font-medium">
                      <button
                        type="button"
                        onClick={() => onStartCustomRadius(spot.source_id, '전체')}
                        className="text-[#1B4332] hover:underline"
                      >
                        맞춤 반경
                      </button>
                      <span className="text-[#D4CFC5]" aria-hidden="true">
                        |
                      </span>
                      <button
                        type="button"
                        onClick={() => onStartNearby(spot.source_id)}
                        className="inline-flex items-center gap-1 text-[#525E58] hover:text-[#17221D] hover:underline"
                      >
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        주변 탐색
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {browsedSpots.length > 9 && (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowAllBrowse((prev) => !prev)}
                    className="rounded-md border border-[#D4CFC5] bg-white px-4 py-2 text-xs font-medium text-[#17221D] transition-colors hover:bg-[#F3F0EA]"
                  >
                    {showAllBrowse
                      ? '접기'
                      : `여행지 전체 보기 (${browsedSpots.length.toLocaleString('ko-KR')}곳)`}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
