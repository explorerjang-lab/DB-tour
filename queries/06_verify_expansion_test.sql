-- Local expansion test only. All SELECTs are read-only.
USE trip_compass_expand_20261209;
SELECT DATABASE() AS test_database;
SELECT source,COUNT(*) AS row_count FROM tourist_spots GROUP BY source;
SELECT region,COUNT(*) AS spot_count FROM tourist_spots WHERE source='TourAPI' GROUP BY region;
SELECT tourism_type,COUNT(*) AS spot_count FROM tourist_spots WHERE source='TourAPI' GROUP BY tourism_type;
SELECT 'raw_tourapi' AS table_name,COUNT(*) AS row_count FROM raw_tourapi
UNION ALL SELECT 'members',COUNT(*) FROM members
UNION ALL SELECT 'travel_courses',COUNT(*) FROM travel_courses
UNION ALL SELECT 'course_spots',COUNT(*) FROM course_spots;
SELECT COUNT(*) AS invalid_coords FROM tourist_spots WHERE source='TourAPI' AND (latitude IS NULL OR longitude IS NULL OR latitude NOT BETWEEN 32 AND 39.5 OR longitude NOT BETWEEN 124 AND 133);
SELECT source_id,COUNT(*) AS duplicate_count FROM tourist_spots WHERE source='TourAPI' GROUP BY source_id HAVING COUNT(*)>1;
SELECT a.spot_name AS anchor_name,r.radius_km,COUNT(d.spot_id) AS nearby_count
FROM tourist_spots a CROSS JOIN (SELECT 1 AS radius_km UNION ALL SELECT 3 UNION ALL SELECT 5) r
LEFT JOIN v_tourapi_distances d ON d.anchor_id=a.spot_id AND d.distance_km<=r.radius_km
WHERE a.source='TourAPI' AND a.source_id IN ('126480','2946228')
GROUP BY a.spot_id,a.spot_name,r.radius_km ORDER BY a.spot_name,r.radius_km;
WITH ranked AS (
 SELECT anchor_id,anchor_name,tourism_type,spot_name,distance_km,spot_id,
 ROW_NUMBER() OVER(PARTITION BY anchor_id ORDER BY distance_km,spot_id) AS rn
 FROM v_tourapi_distances WHERE anchor_source_id IN ('126480','2946228') AND tourism_type='문화관광'
)
SELECT anchor_name,rn,spot_name,ROUND(distance_km,3) AS distance_km FROM ranked WHERE rn<=3 ORDER BY anchor_name,rn;
-- Last query tests the expensive anchor recommendation; check duration in Action Output.
WITH anchors AS (SELECT spot_id,source_id,spot_name,region FROM tourist_spots WHERE source='TourAPI' AND region='서울' AND latitude IS NOT NULL AND longitude IS NOT NULL), ranked AS (
 SELECT d.anchor_id,d.distance_km,ROW_NUMBER() OVER(PARTITION BY d.anchor_id ORDER BY d.distance_km,d.spot_id) AS rn
 FROM v_tourapi_distances d JOIN anchors a ON a.spot_id=d.anchor_id WHERE d.tourism_type='문화관광'
), summary AS (
 SELECT a.spot_id,a.source_id,a.spot_name,a.region,COUNT(r.rn) AS available_count,MAX(CASE WHEN r.rn=3 THEN r.distance_km END) AS min_radius
 FROM anchors a LEFT JOIN ranked r ON r.anchor_id=a.spot_id GROUP BY a.spot_id,a.source_id,a.spot_name,a.region
)
SELECT source_id,spot_name,region,available_count,ROUND(min_radius,3) AS min_radius_km FROM summary ORDER BY min_radius IS NULL,min_radius,spot_id LIMIT 10;
