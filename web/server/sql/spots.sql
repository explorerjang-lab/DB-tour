SELECT source_id, spot_name, region, district, tourism_type, address, latitude, longitude
FROM tourist_spots
WHERE source='TourAPI'
ORDER BY region, spot_name, source_id;
