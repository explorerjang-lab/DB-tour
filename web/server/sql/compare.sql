SELECT a.source_id,a.spot_name,r.radius_km,COUNT(d.spot_id) AS nearby_count
FROM tourist_spots a
CROSS JOIN (SELECT 1 AS radius_km UNION ALL SELECT 3 UNION ALL SELECT 5) r
LEFT JOIN v_tourapi_distances d ON d.anchor_id=a.spot_id AND d.distance_km<=r.radius_km
AND (?='전체' OR d.tourism_type=?)
WHERE a.source='TourAPI' AND a.source_id IN (?,?)
GROUP BY a.spot_id,a.source_id,a.spot_name,r.radius_km
ORDER BY a.spot_name,r.radius_km;
