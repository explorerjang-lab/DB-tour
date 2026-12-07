WITH anchors AS (
 SELECT spot_id,source_id,spot_name,region FROM tourist_spots
 WHERE source='TourAPI' AND region=? AND latitude IS NOT NULL AND longitude IS NOT NULL
), ranked AS (
 SELECT d.anchor_id,d.distance_km,ROW_NUMBER() OVER(PARTITION BY d.anchor_id ORDER BY d.distance_km,d.spot_id) AS rn
 FROM v_tourapi_distances d JOIN anchors a ON a.spot_id=d.anchor_id
 WHERE (?='전체' OR d.tourism_type=?)
), summary AS (
 SELECT a.spot_id,a.source_id,a.spot_name,a.region,COUNT(r.rn) AS available_count,
 MAX(CASE WHEN r.rn=? THEN r.distance_km END) AS min_radius
 FROM anchors a LEFT JOIN ranked r ON r.anchor_id=a.spot_id
 GROUP BY a.spot_id,a.source_id,a.spot_name,a.region
)
SELECT source_id,spot_name,region,available_count,ROUND(min_radius,3) AS min_radius_km,
 CASE WHEN available_count<? THEN '후보 부족' ELSE '충족' END AS status
FROM summary ORDER BY min_radius IS NULL,min_radius,spot_id LIMIT 10;
