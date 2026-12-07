WITH ranked AS (
 SELECT d.*, ROW_NUMBER() OVER(ORDER BY d.distance_km,d.spot_id) AS rn
 FROM v_tourapi_distances d WHERE d.anchor_source_id=? AND (?='전체' OR d.tourism_type=?)
)
SELECT rn AS distance_rank,source_id,spot_name,tourism_type,region,address,latitude,longitude,
 ROUND(distance_km,3) AS distance_km FROM ranked WHERE rn<=? ORDER BY rn;
