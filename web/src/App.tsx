import { Menu, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AboutView } from './components/AboutView';
import { CompareView } from './components/CompareView';
import { CourseView } from './components/CourseView';
import { CustomRadiusView } from './components/CustomRadiusView';
import { DbStatusNotice } from './components/DbStatusNotice';
import { HomeView } from './components/HomeView';
import { NearbyView } from './components/NearbyView';
import { RecommendAnchorsView } from './components/RecommendAnchorsView';
import { ApiError, fetchHealth, fetchSpots } from './lib/api';
import type {
  HealthResponse,
  LocalCourseDraft,
  NavTab,
  RegionCount,
  Spot,
} from './types/compass';

const LOCAL_COURSE_STORAGE_KEY = 'trip_compass_local_course_v1';

const NAV_ITEMS: Array<{ id: NavTab; label: string }> = [
  { id: 'nearby', label: '주변 탐색' },
  { id: 'custom-radius', label: '맞춤 탐색 반경' },
  { id: 'compare', label: '기준점 비교' },
  { id: 'recommend', label: '여행 시작점 추천' },
  { id: 'course', label: '나의 여행 코스' },
];

function loadLocalCourseDraft(): LocalCourseDraft {
  try {
    const raw = window.localStorage.getItem(LOCAL_COURSE_STORAGE_KEY);
    if (!raw) {
      return { courseName: '', travelDate: '', items: [] };
    }
    const parsed = JSON.parse(raw) as Partial<LocalCourseDraft>;
    const items = Array.isArray(parsed.items)
      ? parsed.items.filter(
          (item) =>
            item &&
            typeof item.source_id === 'string' &&
            typeof item.spot_name === 'string' &&
            typeof item.region === 'string',
        )
      : [];
    return {
      courseName: typeof parsed.courseName === 'string' ? parsed.courseName : '',
      travelDate: typeof parsed.travelDate === 'string' ? parsed.travelDate : '',
      items,
    };
  } catch {
    return { courseName: '', travelDate: '', items: [] };
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Live API state
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState<boolean>(true);
  const [spots, setSpots] = useState<Spot[]>([]);
  const [regions, setRegions] = useState<string[]>([]);
  const [regionCounts, setRegionCounts] = useState<RegionCount[]>([]);
  const [tourismTypes, setTourismTypes] = useState<string[]>([]);
  const [spotsError, setSpotsError] = useState<string | null>(null);

  // Shared cross-view navigation selections
  const [selectedCustomAnchor, setSelectedCustomAnchor] = useState<string>('');
  const [selectedCustomType, setSelectedCustomType] = useState<string>('전체');
  const [selectedCustomN, setSelectedCustomN] = useState<number>(3);
  const [selectedNearbyAnchor, setSelectedNearbyAnchor] = useState<string>('');
  const [selectedRecommendRegion, setSelectedRecommendRegion] = useState<string>('서울');
  const [selectedRecommendType, setSelectedRecommendType] = useState<string>('전체');

  // Device-local travel course draft
  const [courseDraft, setCourseDraft] = useState<LocalCourseDraft>(() => loadLocalCourseDraft());
  const [noticeText, setNoticeText] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_COURSE_STORAGE_KEY, JSON.stringify(courseDraft));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [courseDraft]);

  useEffect(() => {
    if (!noticeText) return;
    const timer = window.setTimeout(() => setNoticeText(null), 2600);
    return () => window.clearTimeout(timer);
  }, [noticeText]);

  const loadConnectionAndSpots = useCallback(async () => {
    setHealthLoading(true);
    setSpotsError(null);
    const healthRes = await fetchHealth();
    setHealth(healthRes);

    if (healthRes.connected) {
      try {
        const spotsRes = await fetchSpots();
        setSpots(spotsRes.spots);
        setRegions(spotsRes.regions);
        setRegionCounts(spotsRes.regionCounts);
        setTourismTypes(spotsRes.tourismTypes);
      } catch (err) {
        setSpots([]);
        setRegions([]);
        setRegionCounts([]);
        setTourismTypes([]);
        setSpotsError(
          err instanceof ApiError
            ? err.message
            : '관광정보를 불러오지 못했습니다. 다시 시도해 주세요.',
        );
      }
    } else {
      setSpots([]);
      setRegions([]);
      setRegionCounts([]);
      setTourismTypes([]);
    }
    setHealthLoading(false);
  }, []);

  useEffect(() => {
    void loadConnectionAndSpots();
  }, [loadConnectionAndSpots]);

  const courseIds = useMemo(
    () => new Set(courseDraft.items.map((item) => item.source_id)),
    [courseDraft.items],
  );

  const handleNavigate = (tab: NavTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCourse = (spot: Spot) => {
    setCourseDraft((prev) => {
      if (prev.items.some((i) => i.source_id === spot.source_id)) {
        return prev;
      }
      return {
        ...prev,
        items: [
          ...prev.items,
          {
            source_id: spot.source_id,
            spot_name: spot.spot_name,
            region: spot.region,
            district: spot.district,
            tourism_type: spot.tourism_type,
            address: spot.address,
            latitude: spot.latitude,
            longitude: spot.longitude,
            addedAt: new Date().toISOString(),
          },
        ],
      };
    });
    setNoticeText(`'${spot.spot_name}'을(를) 나의 여행 코스에 담았습니다.`);
  };

  const handleMoveCourseSpot = (index: number, direction: 'up' | 'down') => {
    setCourseDraft((prev) => {
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= prev.items.length) {
        return prev;
      }
      const nextItems = [...prev.items];
      const [moved] = nextItems.splice(index, 1);
      nextItems.splice(targetIndex, 0, moved);
      return { ...prev, items: nextItems };
    });
  };

  const handleRemoveCourseSpot = (sourceId: string) => {
    setCourseDraft((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.source_id !== sourceId),
    }));
  };

  const handleClearCourse = () => {
    setCourseDraft((prev) => ({ ...prev, items: [] }));
  };

  const handleUpdateCourseMeta = (courseName: string, travelDate: string) => {
    setCourseDraft((prev) => ({ ...prev, courseName, travelDate }));
  };

  const handleStartCustomRadius = (anchorId?: string, type?: string, n?: number) => {
    if (anchorId) setSelectedCustomAnchor(anchorId);
    if (type) setSelectedCustomType(type);
    if (typeof n === 'number' && n >= 1 && n <= 120) setSelectedCustomN(n);
    handleNavigate('custom-radius');
  };

  const handleStartNearby = (anchorId: string) => {
    setSelectedNearbyAnchor(anchorId);
    handleNavigate('nearby');
  };

  const handleStartRecommend = (region?: string, type?: string) => {
    if (region) setSelectedRecommendRegion(region);
    if (type) setSelectedRecommendType(type);
    handleNavigate('recommend');
  };

  const connected = Boolean(health?.connected);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F6F1] text-[#17221D]">
      {/* Strict 3-zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E4E0D8] bg-[#F8F6F1]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="font-editorial text-lg font-bold tracking-tight text-[#1B4332] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]"
          >
            TRIP COMPASS
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav aria-label="주요 메뉴" className="hidden items-center gap-6 lg:flex">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`border-b-2 py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332] ${
                    active
                      ? 'border-[#1B4332] text-[#17221D]'
                      : 'border-transparent text-[#525E58] hover:border-[#C7C2B6] hover:text-[#17221D]'
                  }`}
                >
                  {item.label}
                  {item.id === 'course' && courseDraft.items.length > 0
                    ? ` (${courseDraft.items.length})`
                    : ''}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action + mobile drawer button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleStartCustomRadius()}
              className="hidden rounded-md bg-[#1B4332] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#143326] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332] whitespace-nowrap shrink-0 sm:inline-flex"
            >
              맞춤 반경 찾기
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-expanded={mobileMenuOpen}
              aria-label="메뉴 열기"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#D8D4CA] bg-white text-[#17221D] lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="모바일 메뉴"
            className="border-t border-[#E4E0D8] bg-white px-4 py-3 lg:hidden"
          >
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => handleNavigate('home')}
                className={`rounded-md px-3 py-2.5 text-left text-sm font-medium ${
                  activeTab === 'home'
                    ? 'bg-[#F0EDE7] text-[#1B4332]'
                    : 'text-[#45524C] hover:bg-[#F8F6F1]'
                }`}
              >
                홈
              </button>
              {NAV_ITEMS.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`rounded-md px-3 py-2.5 text-left text-sm font-medium ${
                      active
                        ? 'bg-[#F0EDE7] text-[#1B4332]'
                        : 'text-[#45524C] hover:bg-[#F8F6F1]'
                    }`}
                  >
                    {item.label}
                    {item.id === 'course' && courseDraft.items.length > 0
                      ? ` (${courseDraft.items.length})`
                      : ''}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => handleNavigate('about')}
                className={`rounded-md px-3 py-2.5 text-left text-sm font-medium ${
                  activeTab === 'about'
                    ? 'bg-[#F0EDE7] text-[#1B4332]'
                    : 'text-[#45524C] hover:bg-[#F8F6F1]'
                }`}
              >
                서비스 소개
              </button>
            </div>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {noticeText && (
          <div
            role="status"
            aria-live="polite"
            className="mb-6 rounded-md border border-[#C6D8CE] bg-[#F1F6F3] px-4 py-3 text-sm font-medium text-[#1B4332]"
          >
            {noticeText}
          </div>
        )}

        {spotsError && activeTab !== 'home' && activeTab !== 'about' && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-[#E5CECE] bg-[#FDF8F8] px-5 py-4 text-sm text-[#7F2323]"
          >
            {spotsError}
          </div>
        )}

        {activeTab !== 'home' && activeTab !== 'course' && activeTab !== 'about' && !connected && (
          <div className="mb-6">
            <DbStatusNotice
              health={health}
              loading={healthLoading}
              onRetry={() => void loadConnectionAndSpots()}
            />
          </div>
        )}

        {activeTab === 'home' && (
          <HomeView
            health={health}
            healthLoading={healthLoading}
            spots={spots}
            regionCounts={regionCounts}
            tourismTypes={tourismTypes}
            onRetryHealth={() => void loadConnectionAndSpots()}
            onNavigate={handleNavigate}
            onStartCustomRadius={(anchorId, type) => handleStartCustomRadius(anchorId, type)}
            onStartNearby={handleStartNearby}
            onStartRecommend={handleStartRecommend}
          />
        )}

        {activeTab === 'custom-radius' && (
          <CustomRadiusView
            spots={spots}
            regions={regions}
            tourismTypes={tourismTypes}
            connected={connected}
            initialAnchorId={selectedCustomAnchor}
            initialType={selectedCustomType}
            initialN={selectedCustomN}
            courseIds={courseIds}
            onAddToCourse={handleAddToCourse}
            onSyncSelection={(anchorId, type, n) => {
              setSelectedCustomAnchor(anchorId);
              setSelectedCustomType(type);
              setSelectedCustomN(n);
            }}
          />
        )}

        {activeTab === 'nearby' && (
          <NearbyView
            spots={spots}
            regions={regions}
            tourismTypes={tourismTypes}
            connected={connected}
            initialAnchorId={selectedNearbyAnchor}
            courseIds={courseIds}
            onAddToCourse={handleAddToCourse}
            onOpenCustomRadius={(anchorId, type) =>
              handleStartCustomRadius(anchorId, type, selectedCustomN)
            }
          />
        )}

        {activeTab === 'compare' && (
          <CompareView
            spots={spots}
            regions={regions}
            tourismTypes={tourismTypes}
            connected={connected}
            onOpenNearby={handleStartNearby}
            onOpenCustomRadius={(anchorId, type) =>
              handleStartCustomRadius(anchorId, type, selectedCustomN)
            }
          />
        )}

        {activeTab === 'recommend' && (
          <RecommendAnchorsView
            regions={regions}
            tourismTypes={tourismTypes}
            connected={connected}
            initialRegion={selectedRecommendRegion}
            initialType={selectedRecommendType}
            onSelectForCustomRadius={(anchorId, type, n) =>
              handleStartCustomRadius(anchorId, type, n)
            }
            onSelectForNearby={handleStartNearby}
          />
        )}

        {activeTab === 'course' && (
          <CourseView
            draft={courseDraft}
            spots={spots}
            regions={regions}
            connected={connected}
            onUpdateMeta={handleUpdateCourseMeta}
            onAddSpot={handleAddToCourse}
            onMoveSpot={handleMoveCourseSpot}
            onRemoveSpot={handleRemoveCourseSpot}
            onClearAll={handleClearCourse}
            onNavigate={handleNavigate}
          />
        )}

        {activeTab === 'about' && (
          <AboutView
            health={health}
            regionCounts={regionCounts}
            tourismTypes={tourismTypes}
            onNavigate={handleNavigate}
          />
        )}
      </main>

      {/* Clean, Quiet Consumer Footer */}
      <footer className="mt-16 border-t border-[#E4E0D8] bg-[#F4F1EA]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-xs text-[#525E58] sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <p className="font-editorial text-sm font-semibold text-[#17221D]">TRIP COMPASS</p>
            <p className="text-[#6B756F]">
              {connected && typeof health?.count === 'number'
                ? `서울·부산·제주 수집 표본 ${health.count.toLocaleString('ko-KR')}곳 기준 · 모든 거리는 직선거리입니다.`
                : '서울·부산·제주 수집 표본 기준 · 모든 거리는 직선거리입니다.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 font-medium text-[#45524C]">
            <button
              type="button"
              onClick={() => handleNavigate('about')}
              className="hover:text-[#1B4332] hover:underline underline-offset-4"
            >
              서비스 소개
            </button>
            <a
              href="https://www.data.go.kr/data/15101578/openapi.do"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#1B4332] hover:underline underline-offset-4"
            >
              데이터 출처 (한국관광공사 TourAPI)
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
