import { ArrowRight, ExternalLink } from 'lucide-react';
import type { HealthResponse, NavTab, RegionCount } from '../types/compass';

interface AboutViewProps {
  health: HealthResponse | null;
  regionCounts: RegionCount[];
  tourismTypes: string[];
  onNavigate: (tab: NavTab) => void;
}

export function AboutView({
  health,
  regionCounts,
  tourismTypes,
  onNavigate,
}: AboutViewProps) {
  const isConnected = Boolean(health?.connected);

  return (
    <article className="mx-auto max-w-3xl space-y-12 py-2">
      <header className="space-y-4 border-b border-[#E4E0D8] pb-8">
        <p className="text-xs font-semibold text-[#0E6F68]">서비스 소개 · 데이터 및 기술 정보</p>
        <h1 className="font-editorial text-3xl font-semibold tracking-tight text-[#17221D] sm:text-4xl">
          한 곳에서 시작해 나만의 탐색 범위를 찾다
        </h1>
        <p className="text-base leading-relaxed text-[#525E58]">
          TRIP COMPASS는 여행자가 가고 싶은 기준 장소에서 출발해 취향과 일정 규모에 맞는 다음
          여행지를 발견할 수 있도록 설계된 데이터베이스 기반 여행 탐색 서비스입니다.
        </p>
      </header>

      {/* 1. Why TRIP COMPASS */}
      <section className="space-y-3">
        <h2 className="font-editorial text-xl font-semibold text-[#17221D]">
          01. TRIP COMPASS를 제작하게 된 이유
        </h2>
        <p className="text-sm leading-7 text-[#3C4842]">
          여행 계획을 세울 때 많은 사람은 먼저 가고 싶은 대표 장소 한 곳을 정한 뒤 그 주변에서 함께
          들를 곳을 찾습니다. 하지만 서울 도심처럼 관광지가 밀집된 지역과 외곽·자연 중심 지역은
          같은 거리 안에 포함된 여행지 수가 크게 다릅니다.
        </p>
        <p className="text-sm leading-7 text-[#3C4842]">
          일률적으로 &ldquo;반경 3km 이내&rdquo;만 검색하면 어떤 곳에서는 후보가 넘쳐나고, 다른
          곳에서는 결과가 비어 여러 번 조건을 바꿔야 합니다. TRIP COMPASS는 이 불편함에서 출발하여,
          여행자가 원하는 조건으로부터 필요한 탐색 범위를 먼저 계산해 주는 경험을 제안합니다.
        </p>
      </section>

      {/* 2. Difference between Nearby Search & Custom Radius */}
      <section className="space-y-4 border-t border-[#E4E0D8] pt-10">
        <h2 className="font-editorial text-xl font-semibold text-[#17221D]">
          02. 기존 주변 탐색과 맞춤 탐색 반경의 차이
        </h2>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="space-y-2 rounded-lg border border-[#E4E0D8] bg-white p-5">
            <h3 className="text-sm font-semibold text-[#17221D]">기존 고정 반경 탐색</h3>
            <p className="text-sm leading-relaxed text-[#525E58]">
              반경(예: 1km, 3km, 5km)을 먼저 입력하고 그 안에 들어오는 장소를 확인합니다. 반경이
              좁으면 결과가 0건이거나 부족할 수 있어 사용자가 직접 범위를 시행착오하며 넓혀야 합니다.
            </p>
          </div>
          <div className="space-y-2 rounded-lg border border-[#D4DDD7] bg-[#F2F6F4] p-5">
            <h3 className="text-sm font-semibold text-[#1B4332]">맞춤 탐색 반경 역산</h3>
            <p className="text-sm leading-relaxed text-[#3E4F47]">
              선호하는 관광 유형과 추가로 둘러보고 싶은 장소 수(N)를 먼저 입력하면, N번째 가까운
              후보까지의 거리를 역산하여 조건을 충족하는 최소 탐색 반경을 즉시 알려줍니다.
            </p>
          </div>
        </div>
      </section>

      {/* 3 & 4. Data Source, Collection Date, Service Scope */}
      <section id="data-source" className="space-y-4 border-t border-[#E4E0D8] pt-10">
        <h2 className="font-editorial text-xl font-semibold text-[#17221D]">
          03. 데이터 출처와 제공 범위
        </h2>
        <dl className="divide-y divide-[#E9E5DD] rounded-lg border border-[#E4E0D8] bg-white text-sm">
          <div className="grid grid-cols-1 gap-1 px-5 py-4 sm:grid-cols-[160px_1fr]">
            <dt className="font-semibold text-[#17221D]">데이터 출처</dt>
            <dd className="text-[#45524C]">
              한국관광공사 국문 관광정보 서비스_GW (공공데이터포털){' '}
              <a
                href="https://www.data.go.kr/data/15101578/openapi.do"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#0E6F68] underline underline-offset-2 hover:text-[#1B4332]"
              >
                데이터셋 바로가기
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </dd>
          </div>

          <div className="grid grid-cols-1 gap-1 px-5 py-4 sm:grid-cols-[160px_1fr]">
            <dt className="font-semibold text-[#17221D]">수집 기준일</dt>
            <dd className="font-mono-num text-[#45524C]">2026-12-07</dd>
          </div>

          <div className="grid grid-cols-1 gap-1 px-5 py-4 sm:grid-cols-[160px_1fr]">
            <dt className="font-semibold text-[#17221D]">서비스 제공 범위</dt>
            <dd className="leading-relaxed text-[#45524C]">
              {isConnected && typeof health?.count === 'number' ? (
                <>
                  현재 <span className="font-mono-num font-semibold text-[#17221D]">{health.count}건</span>의
                  수집 표본
                  {regionCounts.length > 0
                    ? ` (${regionCounts.map((r) => `${r.region} ${r.count}건`).join(', ')})`
                    : ''}
                  을 기준으로 서비스를 제공합니다. 지역 전체 관광지 목록이 아닌 프로젝트 수집 표본입니다.
                </>
              ) : (
                '서울·부산·제주 지역의 TourAPI 수집 표본을 기준으로 서비스를 제공합니다. 지역 전체 관광지 목록이 아닌 수집 표본입니다.'
              )}
            </dd>
          </div>

          <div className="grid grid-cols-1 gap-1 px-5 py-4 sm:grid-cols-[160px_1fr]">
            <dt className="font-semibold text-[#17221D]">관광 유형 분류</dt>
            <dd className="text-[#45524C]">
              TourAPI 원본 분류를 여행자 탐색 목적에 맞게 자체 재분류했습니다
              {tourismTypes.length > 0 ? ` (${tourismTypes.join(', ')})` : ''}.
            </dd>
          </div>
        </dl>
      </section>

      {/* 5. MySQL, TiDB Cloud & SQL Analysis Method */}
      <section className="space-y-4 border-t border-[#E4E0D8] pt-10">
        <h2 className="font-editorial text-xl font-semibold text-[#17221D]">
          04. MySQL · TiDB Cloud 및 SQL 분석 방식
        </h2>
        <p className="text-sm leading-7 text-[#3C4842]">
          중앙대학교 데이터베이스 설계 프로젝트의 일환으로, MySQL 호환 분산 데이터베이스인 TiDB
          Cloud에 관광지 좌표와 거리 분석 VIEW를 구성하고 Node.js 서버에서 실시간 SQL 조회를
          수행합니다.
        </p>
        <ul className="space-y-2.5 text-sm leading-relaxed text-[#45524C]">
          <li>
            <strong className="font-semibold text-[#17221D]">거리 계산 VIEW:</strong>{' '}
            관광지 간 쌍을 자기 조인하고 Haversine 공식으로 구면 직선거리를 계산하는{' '}
            <span className="font-mono-num">v_tourapi_distances</span> VIEW를 활용합니다.
          </li>
          <li>
            <strong className="font-semibold text-[#17221D]">맞춤 반경 및 시작점 추천:</strong>{' '}
            SQL 윈도우 함수(<span className="font-mono-num">ROW_NUMBER()</span>)와 공통 테이블
            식(CTE)으로 기준점별 거리 순위를 매겨 N번째 후보까지의 최소 반경을 계산합니다. 반경
            비교와 정렬은 반올림 전 값으로 수행하며 표시 시 소수 셋째 자리로 반올림합니다.
          </li>
          <li>
            <strong className="font-semibold text-[#17221D]">기준점 비교:</strong>{' '}
            1·3·5km 반경 테이블과 <span className="font-mono-num">LEFT JOIN</span>을 결합하여 주변
            후보가 0건인 구간도 누락 없이 비교합니다.
          </li>
          <li>
            <strong className="font-semibold text-[#17221D]">보안 및 데이터 보호:</strong>{' '}
            모든 조회는 읽기 전용 고정 쿼리와 매개변수 바인딩으로 실행되며, TLS 인증서 검증을 거쳐
            통신합니다. 여행 코스 초안은 별도 계정 체계 도입 전까지 이용자 기기(브라우저)에만
            저장됩니다.
          </li>
        </ul>
      </section>

      {/* 6. Limitations */}
      <section className="space-y-4 border-t border-[#E4E0D8] pt-10">
        <h2 className="font-editorial text-xl font-semibold text-[#17221D]">
          05. 직선거리 분석의 특성과 한계
        </h2>
        <ul className="space-y-2.5 text-sm leading-relaxed text-[#45524C]">
          <li>
            모든 거리와 반경은 위·경도 좌표 기반의 <strong className="font-semibold text-[#17221D]">직선거리(km)</strong>이며,
            실제 도로 이동거리, 대중교통 소요시간, 최적 방문 동선을 의미하지 않습니다.
          </li>
          <li>
            산악 지형, 강, 해안선 등으로 인해 직선거리가 가까워도 실제 이동 시간은 길어질 수
            있습니다.
          </li>
          <li>
            여행 시작점 추천 시 기준점은 선택한 지역 내로 제한되지만, 주변 후보는 수집된 전체 지역
            표본에서 탐색하므로 조건에 따라 큰 반경이 산출될 수 있습니다.
          </li>
          <li>
            저작권 및 데이터 수집 범위상 원본 사진과 상세 소개·영업시간은 제공하지 않으며,
            확인되지 않은 정보나 이미지를 임의로 생성하지 않습니다.
          </li>
        </ul>
      </section>

      <div className="border-t border-[#E4E0D8] pt-8">
        <button
          type="button"
          onClick={() => onNavigate('custom-radius')}
          className="inline-flex items-center gap-2 rounded-md bg-[#1B4332] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#143326]"
        >
          맞춤 탐색 반경 사용해 보기
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
