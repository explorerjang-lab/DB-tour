# TRIP COMPASS

**한 곳에서 시작하는 새로운 여행.**

[서비스 바로가기](https://trip-compass.ai.studio)

## 프로젝트 소개

가고 싶은 관광지를 정한 뒤 주변에 함께 방문할 만한 장소를 찾는 과정에서 출발한 관광정보 탐색 서비스입니다. 탐색 반경을 먼저 정하는 일반적인 방식뿐 아니라, 선호 관광 유형과 희망 추가 방문지 수를 입력하면 필요한 최소 탐색 반경을 역으로 계산할 수 있도록 설계했습니다.

## 주요 기능

- 주변 탐색: 기준 관광지와 탐색 반경, 관광 유형을 선택하여 주변 관광지를 조회
- 맞춤 탐색: 희망 방문지 수와 관광 유형에 필요한 최소 직선 탐색 반경 계산
- 여행지 비교: 두 기준점의 1·3·5km 내 관광지 수 비교
- 시작점 추천: 필요한 탐색 반경이 작은 기준점 순위 조회
- 나의 여행: 선택한 여행지 추가·삭제·순서 변경 및 브라우저 내 저장

## 데이터 및 설계

2026년 12월 7일 한국관광공사 TourAPI에서 최초 121건을 수집했습니다. 12월 9일 기존 지역 코드와 법정동 지역 코드의 조회 결과를 비교하고 신규 2,128건을 추가하여 서울 1,141건, 부산 400건, 제주 708건(총 2,249건)을 확보했습니다. 기존 121건은 보존했습니다. 익선동 한옥거리는 추가 수집에서 재확인되지 않아 12월 7일 값을 유지했습니다. 최초 검토했던 서울관광 API는 최종 적재에 사용하지 않았습니다.

| 테이블 | 역할 | 확대 DB 행 수 |
|---|---|---:|
| tourist_spots | 관광지 정보 | 2,275 (실제 2,249 + 실습 26) |
| members | 실습용 회원 및 선호 | 3 |
| travel_courses | 실습용 여행 코스 | 2 |
| course_spots | 코스별 관광지 및 순서 | 6 |
| raw_tourapi | 수집 원본 보관 | 2,249 |

총 4,535개 물리 행이며, 원본과 정제 데이터의 중복 보관 및 실습 데이터를 포함합니다. 공개 서비스는 실제 TourAPI 2,249건을 분석합니다. `v_tourapi_distances`는 관광지 간 직선거리 분석용 VIEW입니다. 회원 및 코스 테이블은 DB 설계·JOIN 실습용이며 현재 공개 웹앱의 코스는 브라우저에 저장됩니다.

![MySQL Workbench ERD](docs/TRIP_COMPASS_ERD.png)

## 분석 결과

확대 DB 연동 웹 API 검증에서 확인한 대표 결과입니다.

| 기준 관광지 | 추가 방문지 수 | 선호 유형 | 최소 탐색 반경 |
|---|---:|---|---:|
| 익선동 한옥거리 | 3 | 문화관광 | 0.172 km |
| 관악산 | 3 | 문화관광 | 2.053 km |

| 기준 관광지 | 1km | 3km | 5km |
|---|---:|---:|---:|
| 익선동 한옥거리 | 96 | 358 | 488 |
| 관악산 | 1 | 24 | 38 |

SELF JOIN과 거리 계산 VIEW, WHERE, GROUP BY, COUNT, ROW_NUMBER 등으로 분석합니다. 최소 반경은 조건에 맞는 N번째 가까운 관광지까지의 거리입니다. 후보가 부족하면 NULL과 부족 안내를 반환합니다. 결과는 수집 표본 내 직선거리이며 실제 교통 경로 또는 이동시간은 아닙니다. 동일 좌표를 공유하는 서로 다른 콘텐츠 ID도 포함됩니다.

## 저장소 구성

| 경로 | 내용 |
|---|---|
| `database/` | DB 생성·실습 데이터 및 실제 데이터 적재 SQL |
| `queries/` | 거리 계산 VIEW, 주변 탐색·비교·맞춤 반경 분석 SQL |
| `data/` | 수집 Python 스크립트, 원본 JSON, 정제 CSV |
| `docs/` | 실제 ERD, 테이블 정의서, 최종 요구사항 |
| `web/` | React + Node.js/Express + mysql2 웹앱 소스 및 API SQL |
| `report/` | [최종 보고서](report/TRIP_COMPASS_Report.pdf) · [발표 자료](report/TRIP_COMPASS_Presentation.pptx) |

## 재현 방법

확대 버전은 새로운 테스트용 MySQL/TiDB 환경에서 다음 파일을 순서대로 실행합니다. 기존 운영 DB에 다시 실행하지 마세요. `05`는 별도 스키마 `trip_compass_expand_20261209`를 만들고 데이터를 적재하며 VIEW까지 생성합니다. 같은 스키마에 반복 실행하면 원본 중복이 발생할 수 있습니다. TiDB의 FK 및 CHECK 적용 설정은 해당 환경에서 확인하세요.

1. `database/05_build_expansion_test.sql` (새 스키마에 최초 1회)
2. `queries/06_verify_expansion_test.sql` (조회 및 검증)
3. 웹앱 서버 환경변수 `TIDB_DATABASE=trip_compass_expand_20261209` 설정 및 조회 권한 부여

최초 121건 버전의 `trip_compass_start.sql`, `04_import_tourapi.sql`, `trip_compass_real_analysis.sql`, `trip_compass_smart_radius.sql`과 `data/tourapi_clean.csv`, `data/tourapi_raw.json`은 초기 구축 과정의 기록으로 보존합니다. 확대 버전은 `data/tourapi_expanded_2249.csv`, `data/tourapi_expanded_raw_2249.json`을 사용합니다. 두 버전의 SQL을 같은 재현 절차로 혼용하지 않습니다. 테이블 구조는 동일합니다.

웹앱 실행은 [web/README.md](web/README.md)를 참고하세요. 공개 배포본은 Google AI Studio에서 제작·배포되었으며 TiDB Cloud에 실제 SQL 질의를 수행합니다.

## 출처 및 이용 범위

- 한국관광공사, [국문 관광정보 서비스_GW](https://www.data.go.kr/data/15101578/openapi.do), 수집일 2026-12-07 및 2026-12-09.
- 데이터 제공기관의 이용조건을 따릅니다. 원본 데이터에는 이미지 URL 및 공공누리 유형 정보가 포함되지만 이미지 파일 자체는 이 저장소에 수록하지 않습니다. 사진은 개별 이용조건(출처표시, 해당 시 변경금지 등)을 준수해야 합니다.
- 지도: OpenStreetMap contributors / Leaflet.

본 프로젝트는 데이터베이스 설계 수업의 개인 프로젝트이며, 웹앱 구현과 검증에 생성형 AI 도구를 활용했습니다.
