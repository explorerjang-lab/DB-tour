SELECT source_id, spot_name, region, district, tourism_type, address, latitude, longitude,
       ROUND(distance_km,3) AS distance_km
FROM v_tourapi_distances
WHERE anchor_source_id=? AND distance_km<=? AND (?='전체' OR tourism_type=?)
ORDER BY v_tourapi_distances.distance_km, spot_id;
