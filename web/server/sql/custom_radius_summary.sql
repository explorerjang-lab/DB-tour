WITH ranked AS (
 SELECT d.distance_km, ROW_NUMBER() OVER(ORDER BY d.distance_km,d.spot_id) AS rn
 FROM v_tourapi_distances d WHERE d.anchor_source_id=? AND (?='전체' OR d.tourism_type=?)
)
SELECT a.spot_name AS anchor_name,COUNT(r.rn) AS available_count,
 ROUND(MAX(CASE WHEN r.rn=? THEN r.distance_km END),3) AS min_radius_km,
 CASE WHEN a.latitude IS NULL OR a.longitude IS NULL THEN '좌표 없음'
 WHEN COUNT(r.rn)<? THEN '후보 부족' ELSE '충족' END AS status
FROM tourist_spots a LEFT JOIN ranked r ON TRUE
WHERE a.source='TourAPI' AND a.source_id=?
GROUP BY a.spot_id,a.spot_name,a.latitude,a.longitude;
