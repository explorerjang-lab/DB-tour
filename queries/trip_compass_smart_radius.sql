-- TRIP COMPASS V1.7 | C안: 맞춤 탐색 반경 분석 | 2026-12-07
-- 전제: trip_compass_real_analysis.sql에서 v_tourapi_distances 생성 완료.
-- 기존 5개 테이블과 VIEW를 변경하지 않는 읽기 전용 분석(세션 변수만 설정).
-- MySQL 8.0+ / ROW_NUMBER 사용. 실제 사용자 MySQL 및 TiDB 실행 확인은 별도.
USE trip_compass;

-- A. 최종 적재 검증: 실제 출력값을 캡처한다.
SELECT 'tourist_spots' AS table_name, COUNT(*) AS row_count FROM tourist_spots
UNION ALL SELECT 'TourAPI', COUNT(*) FROM tourist_spots WHERE source='TourAPI'
UNION ALL SELECT 'DEMO', COUNT(*) FROM tourist_spots WHERE source='DEMO'
UNION ALL SELECT 'raw_tourapi', COUNT(*) FROM raw_tourapi
UNION ALL SELECT 'members', COUNT(*) FROM members
UNION ALL SELECT 'travel_courses', COUNT(*) FROM travel_courses
UNION ALL SELECT 'course_spots', COUNT(*) FROM course_spots;

-- B. 기존 8-3/8-4의 결과 확인(익선동 3km)
SELECT anchor_name, spot_name, tourism_type, ROUND(distance_km,3) AS distance_km
FROM v_tourapi_distances
WHERE anchor_source_id='2946228' AND distance_km<=3
ORDER BY v_tourapi_distances.distance_km, spot_id;
SELECT tourism_type, COUNT(*) AS spot_count
FROM v_tourapi_distances
WHERE anchor_source_id='2946228' AND distance_km<=3
GROUP BY tourism_type ORDER BY spot_count DESC,tourism_type;

-- C. 입력값: 같은 SQL 탭/연결에서 SET 문부터 실행한다.
SET @anchor_source_id = '2946228'; -- 익선동 한옥거리(관악산: 126480)
SET @preferred_type = '문화관광'; -- 전체 / 자연관광 / 역사관광 / 문화관광 / 레저·체험
SET @desired_count = 3; -- 기준 관광지 자신을 제외한 추가 방문지 수, 양의 정수
SET @anchor_region = '서울'; -- E의 기준점 지역만 제한, 후보는 기존 VIEW의 모든 수집 지역

-- D1. 두 기준점 비교: 전체 vs 문화관광, 추가 N개에 필요한 최소 반경.
-- 1) 취향별 필터 2) 거리 순번 3) N번째 거리 및 확보 가능 개수 4) 부족하면 NULL.
WITH preferences AS (
    SELECT '전체' AS preference UNION ALL SELECT '문화관광'
), anchors AS (
    SELECT spot_id, source_id, spot_name FROM tourist_spots
    WHERE source='TourAPI' AND source_id IN ('126480','2946228')
      AND latitude IS NOT NULL AND longitude IS NOT NULL
), ranked AS (
    SELECT d.anchor_id, p.preference, d.distance_km,
           ROW_NUMBER() OVER (PARTITION BY d.anchor_id,p.preference
                              ORDER BY d.distance_km,d.spot_id) AS rn
    FROM v_tourapi_distances d
    JOIN anchors a ON a.spot_id=d.anchor_id
    CROSS JOIN preferences p
    WHERE p.preference='전체' OR d.tourism_type=p.preference
)
SELECT a.spot_name AS anchor_name, p.preference, @desired_count AS target_count,
       COUNT(r.rn) AS available_count,
       CASE WHEN @desired_count IS NULL OR @desired_count<1 OR @desired_count<>FLOOR(@desired_count) THEN NULL
            ELSE ROUND(MAX(CASE WHEN r.rn=@desired_count THEN r.distance_km END),3) END AS min_radius_km,
       CASE WHEN @desired_count IS NULL OR @desired_count<1 OR @desired_count<>FLOOR(@desired_count) THEN '입력 오류'
            WHEN COUNT(r.rn)<@desired_count THEN '후보 부족' ELSE '충족' END AS status
FROM anchors a CROSS JOIN preferences p
LEFT JOIN ranked r ON r.anchor_id=a.spot_id AND r.preference=p.preference
GROUP BY a.spot_id,a.spot_name,p.preference
ORDER BY a.spot_name,p.preference;

-- D2. 선택한 기준점의 희망 방문지 수에 대응하는 가까운 후보 목록.
-- 이 순서는 기준점으로부터 거리순이며 실제 여행 코스의 방문 순서가 아니다.
WITH ranked AS (
    SELECT d.*, ROW_NUMBER() OVER (ORDER BY d.distance_km,d.spot_id) AS rn
    FROM v_tourapi_distances d
    WHERE d.anchor_source_id=@anchor_source_id
      AND (@preferred_type='전체' OR d.tourism_type=@preferred_type)
)
SELECT rn AS distance_rank, anchor_name, spot_name, tourism_type, region,
       ROUND(distance_km,3) AS distance_km
FROM ranked
WHERE @desired_count>=1 AND @desired_count=FLOOR(@desired_count) AND rn<=@desired_count
ORDER BY rn;

-- E. 기준점 추천: 선택한 지역의 기준점들을 동일한 취향/N으로 비교.
-- 충족 기준점을 우선 정렬하고 부족한 기준점은 뒤로 보낸다(상위 10건만 출력). 기준점 자신은 VIEW에서 제외.
-- 거리의 표시용 반올림은 순위 결정 후 수행한다.
WITH anchors AS (
    SELECT spot_id, source_id, spot_name, region FROM tourist_spots
    WHERE source='TourAPI' AND region=@anchor_region
      AND latitude IS NOT NULL AND longitude IS NOT NULL
), ranked AS (
    SELECT d.anchor_id, d.distance_km,
           ROW_NUMBER() OVER (PARTITION BY d.anchor_id ORDER BY d.distance_km,d.spot_id) AS rn
    FROM v_tourapi_distances d JOIN anchors a ON a.spot_id=d.anchor_id
    WHERE @preferred_type='전체' OR d.tourism_type=@preferred_type
), summary AS (
    SELECT a.spot_id,a.source_id,a.spot_name,a.region, COUNT(r.rn) AS available_count,
           MAX(CASE WHEN r.rn=@desired_count THEN r.distance_km END) AS min_radius
    FROM anchors a LEFT JOIN ranked r ON r.anchor_id=a.spot_id
    GROUP BY a.spot_id,a.source_id,a.spot_name,a.region
)
SELECT source_id,spot_name,region,@preferred_type AS preference,@desired_count AS target_count,
       available_count,
       CASE WHEN @desired_count>=1 AND @desired_count=FLOOR(@desired_count) THEN ROUND(min_radius,3) END AS min_radius_km,
       CASE WHEN @desired_count IS NULL OR @desired_count<1 OR @desired_count<>FLOOR(@desired_count) THEN '입력 오류'
            WHEN available_count<@desired_count THEN '후보 부족' ELSE '충족' END AS status
FROM summary
ORDER BY min_radius IS NULL,min_radius,spot_id LIMIT 10;

-- F. 선택한 기준점의 최소 반경과 충족 여부(임의의 기준점/취향/N 입력값 적용).
WITH ranked AS (
    SELECT d.distance_km, ROW_NUMBER() OVER (ORDER BY d.distance_km,d.spot_id) AS rn
    FROM v_tourapi_distances d
    WHERE d.anchor_source_id=@anchor_source_id
      AND (@preferred_type='전체' OR d.tourism_type=@preferred_type)
)
SELECT a.spot_name AS anchor_name,@preferred_type AS preference,@desired_count AS target_count,
       COUNT(r.rn) AS available_count,
       CASE WHEN @desired_count>=1 AND @desired_count=FLOOR(@desired_count)
            THEN ROUND(MAX(CASE WHEN r.rn=@desired_count THEN r.distance_km END),3) END AS min_radius_km,
       CASE WHEN a.latitude IS NULL OR a.longitude IS NULL THEN '좌표 없음'
            WHEN @desired_count IS NULL OR @desired_count<1 OR @desired_count<>FLOOR(@desired_count) THEN '입력 오류'
            WHEN COUNT(r.rn)<@desired_count THEN '후보 부족' ELSE '충족' END AS status
FROM tourist_spots a LEFT JOIN ranked r ON TRUE
WHERE a.source='TourAPI' AND a.source_id=@anchor_source_id
GROUP BY a.spot_id,a.spot_name,a.latitude,a.longitude;

-- 참고: 최소 탐색 반경 = N번째 후보까지의 직선거리(km), 실제 보행/차량 거리나 코스 총 길이 아님.
-- 표시값은 소수 3자리 반올림. 실제 경계 필터에는 반올림 전 값을 사용.
-- 전체 121건 표본에 한정. 지역 간 후보도 포함 가능하므로 큰 반경은 실제 여행에 부적합할 수 있음.
