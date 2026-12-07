-- TRIP COMPASS | 2026-12-07 | 실제 TourAPI 데이터 분석
-- 1. trip_compass_start.sql 실행 후, 수집 폴더의 04_import_tourapi.sql을 1회 실행한다.
-- 2. 이 파일은 원본/관광지/회원/코스 데이터를 변경하지 않는다. 분석용 VIEW 하나를 생성한다.
-- 3. 아래 SET 문에서 기준 관광지 ID(원본 contentid), 반경, 선호 유형을 바꿀 수 있다.
USE trip_compass;

-- A. 적재 검증: 처음 구축한 경우 DEMO 26 / TourAPI 121, raw 121행 예상
SELECT source, COUNT(*) AS row_count FROM tourist_spots GROUP BY source ORDER BY source;
SELECT COUNT(*) AS raw_rows FROM raw_tourapi;
SELECT region, COUNT(*) AS spot_count FROM tourist_spots WHERE source='TourAPI'
GROUP BY region ORDER BY region;
SELECT request_area, request_type, COUNT(*) AS raw_count FROM raw_tourapi
GROUP BY request_area, request_type ORDER BY request_area, request_type;
-- ID 중복 및 좌표 이상 확인: 각각 0행 기대
SELECT source_id, COUNT(*) AS duplicate_count FROM tourist_spots WHERE source='TourAPI'
GROUP BY source_id HAVING COUNT(*) > 1;
SELECT spot_id, spot_name, latitude, longitude FROM tourist_spots WHERE source='TourAPI'
AND (latitude IS NULL OR longitude IS NULL OR latitude NOT BETWEEN 32 AND 39.5 OR longitude NOT BETWEEN 124 AND 133);

-- B. 기준 관광지 후보: source_id를 확인하고 아래 변수에 입력한다.
SELECT source_id, spot_name, region, district, tourism_type FROM tourist_spots
WHERE source='TourAPI' ORDER BY region, spot_name, source_id;
SET @anchor_source_id = '126480'; -- 관악산: 앞서 API 응답에서 확인한 contentid
SET @radius_km = 3;
SET @preferred_type = '전체'; -- 자연관광 / 역사관광 / 문화관광 / 레저·체험 / 기타 관광지
SELECT spot_id, source_id, spot_name, region FROM tourist_spots
WHERE source='TourAPI' AND source_id=@anchor_source_id;

-- C. 거리 계산 VIEW: 관광지 표를 a(기준), b(후보)로 두 번 사용(SELF JOIN).
-- 위경도 차이를 라디안으로 변환하고 Haversine 공식으로 직선거리(km)를 계산한다.
-- 동일 관광지는 제외한다. 직선거리이므로 실제 도보/차량 거리와 다를 수 있다.
-- 지역 경계에 가까운 관광지도 찾을 수 있도록 지역 일치 조건은 적용하지 않는다.
CREATE OR REPLACE VIEW v_tourapi_distances AS
SELECT a.spot_id AS anchor_id, a.source_id AS anchor_source_id,
       a.spot_name AS anchor_name, b.spot_id, b.source_id, b.spot_name,
       b.region, b.district, b.tourism_type, b.address, b.latitude, b.longitude,
       6371.0088 * 2 * ASIN(SQRT(LEAST(1.0, GREATEST(0.0,
         POWER(SIN(RADIANS(b.latitude-a.latitude)/2),2) +
         COS(RADIANS(a.latitude))*COS(RADIANS(b.latitude))*
         POWER(SIN(RADIANS(b.longitude-a.longitude)/2),2)
       )))) AS distance_km
FROM tourist_spots a
JOIN tourist_spots b ON a.spot_id <> b.spot_id AND a.source=b.source
WHERE a.source='TourAPI'
  AND a.latitude IS NOT NULL AND a.longitude IS NOT NULL
  AND b.latitude IS NOT NULL AND b.longitude IS NOT NULL;

-- Q1. 기준 관광지 주변 반경 안에 어떤 관광지가 있는가?
SELECT anchor_name, spot_name, tourism_type, region, ROUND(distance_km,3) AS distance_km
FROM v_tourapi_distances
WHERE anchor_source_id=@anchor_source_id AND distance_km<=@radius_km
ORDER BY v_tourapi_distances.distance_km, spot_id;

-- Q2. 탐색 반경 1/3/5km에 따라 후보 수가 얼마나 달라지는가? (누적 수, 기준 제외)
-- 기준 관광지가 유효하면 후보가 0건이어도 0으로 출력한다.
SELECT a.spot_name AS anchor_name, r.radius_km, COUNT(d.spot_id) AS spot_count
FROM tourist_spots a
CROSS JOIN (SELECT 1 AS radius_km UNION ALL SELECT 3 UNION ALL SELECT 5) r
LEFT JOIN v_tourapi_distances d ON d.anchor_id=a.spot_id AND d.distance_km<=r.radius_km
WHERE a.source='TourAPI' AND a.source_id=@anchor_source_id
AND a.latitude IS NOT NULL AND a.longitude IS NOT NULL
GROUP BY a.spot_id,a.spot_name,r.radius_km ORDER BY r.radius_km;

-- Q3. 주변 관광지 중 내가 선호하는 유형은 무엇인가?
-- 예: 아래 SET 값을 '자연관광'으로 변경하고 실행한다.
SELECT anchor_name, spot_name, tourism_type, ROUND(distance_km,3) AS distance_km
FROM v_tourapi_distances
WHERE anchor_source_id=@anchor_source_id AND distance_km<=@radius_km
AND (@preferred_type='전체' OR tourism_type=@preferred_type)
ORDER BY v_tourapi_distances.distance_km,spot_id;

-- Q4. 기준 관광지 주변의 관광 유형 분포는? (존재하는 유형만 집계)
SELECT tourism_type, COUNT(*) AS spot_count
FROM v_tourapi_distances
WHERE anchor_source_id=@anchor_source_id AND distance_km<=@radius_km
GROUP BY tourism_type ORDER BY spot_count DESC,tourism_type;

-- Q5. 저장된 여행 코스의 방문 순서는? (4개 테이블 JOIN)
-- 초기 데이터는 DEMO 코스이므로 source 열을 표시하여 실제 수집 자료와 구분한다.
SELECT m.nickname,c.course_name,cs.visit_order,t.spot_name,t.source
FROM members m JOIN travel_courses c ON m.member_id=c.member_id
JOIN course_spots cs ON c.course_id=cs.course_id
JOIN tourist_spots t ON cs.spot_id=t.spot_id
ORDER BY c.course_id,cs.visit_order;

-- 추가: 실제 수집 자료 중 3km 내 주변 후보가 많은 기준 관광지 (시연 후보 선택 참고)
SELECT a.source_id,a.spot_name,a.region,COUNT(d.spot_id) AS nearby_count
FROM tourist_spots a LEFT JOIN v_tourapi_distances d ON d.anchor_id=a.spot_id AND d.distance_km<=3
WHERE a.source='TourAPI' AND a.latitude IS NOT NULL AND a.longitude IS NOT NULL
GROUP BY a.spot_id,a.source_id,a.spot_name,a.region
ORDER BY nearby_count DESC,a.source_id LIMIT 10;
