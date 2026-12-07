-- TRIP COMPASS | MySQL 8 / TiDB compatible candidate
-- 기존 tourism_db와 충돌하지 않도록 별도 스키마 사용. DROP 없음.
CREATE DATABASE IF NOT EXISTS trip_compass DEFAULT CHARACTER SET utf8mb4;
USE trip_compass;
CREATE TABLE IF NOT EXISTS tourist_spots (
  spot_id INT AUTO_INCREMENT PRIMARY KEY,
  spot_name VARCHAR(150) NOT NULL,
  region VARCHAR(30) NOT NULL,
  district VARCHAR(50),
  tourism_type VARCHAR(50) NOT NULL,
  address VARCHAR(255),
  latitude DECIMAL(10,7),
  longitude DECIMAL(10,7),
  description TEXT,
  image_url VARCHAR(1000),
  source VARCHAR(30) NOT NULL,
  source_id VARCHAR(100) NOT NULL,
  UNIQUE KEY uq_source_content (source, source_id),
  KEY ix_region_type (region, tourism_type),
  CHECK (latitude BETWEEN -90 AND 90),
  CHECK (longitude BETWEEN -180 AND 180)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS members (
  member_id INT AUTO_INCREMENT PRIMARY KEY,
  nickname VARCHAR(50) NOT NULL UNIQUE,
  preferred_region VARCHAR(30),
  preferred_type VARCHAR(50)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS travel_courses (
  course_id INT AUTO_INCREMENT PRIMARY KEY,
  member_id INT NOT NULL,
  course_name VARCHAR(100) NOT NULL,
  travel_date DATE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_member_course (member_id, course_name),
  CONSTRAINT fk_course_member FOREIGN KEY (member_id) REFERENCES members(member_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS course_spots (
  course_spot_id INT AUTO_INCREMENT PRIMARY KEY,
  course_id INT NOT NULL,
  spot_id INT NOT NULL,
  visit_order INT NOT NULL,
  UNIQUE KEY uq_course_order (course_id, visit_order),
  UNIQUE KEY uq_course_spot (course_id, spot_id),
  CHECK (visit_order > 0),
  CONSTRAINT fk_cs_course FOREIGN KEY (course_id) REFERENCES travel_courses(course_id) ON DELETE CASCADE,
  CONSTRAINT fk_cs_spot FOREIGN KEY (spot_id) REFERENCES tourist_spots(spot_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
-- 실습용 예시 데이터: 실제 관광지명, 근사 좌표 및 자체 분류. TourAPI 미수집.
USE trip_compass;
INSERT INTO tourist_spots (source_id,spot_name,region,district,tourism_type,latitude,longitude,source) VALUES
('S01','경복궁','서울','종로구','역사관광',37.5796,126.977,'DEMO'),
('S02','국립민속박물관','서울','종로구','문화관광',37.5815,126.979,'DEMO'),
('S03','북촌한옥마을','서울','종로구','문화관광',37.5826,126.9831,'DEMO'),
('S04','인사동','서울','종로구','문화관광',37.5741,126.9855,'DEMO'),
('S05','창덕궁','서울','종로구','역사관광',37.582,126.991,'DEMO'),
('S06','종묘','서울','종로구','역사관광',37.5746,126.9941,'DEMO'),
('S07','광화문광장','서울','종로구','문화관광',37.5725,126.9769,'DEMO'),
('S08','청계천','서울','종로구','자연관광',37.569,126.9787,'DEMO'),
('S09','덕수궁','서울','중구','역사관광',37.5658,126.9751,'DEMO'),
('S10','남산공원','서울','중구','자연관광',37.5512,126.9882,'DEMO'),
('S11','서울숲','서울','성동구','자연관광',37.5444,127.0374,'DEMO'),
('S12','국립중앙박물관','서울','용산구','문화관광',37.5239,126.9804,'DEMO'),
('S13','여의도한강공원','서울','영등포구','자연관광',37.527,126.933,'DEMO'),
('S14','낙산공원','서울','종로구','자연관광',37.58,127.007,'DEMO'),
('B01','해운대해수욕장','부산','해운대구','자연관광',35.1587,129.1604,'DEMO'),
('B02','동백섬','부산','해운대구','자연관광',35.1527,129.1519,'DEMO'),
('B03','부산시립미술관','부산','해운대구','문화관광',35.1665,129.1372,'DEMO'),
('B04','광안리해수욕장','부산','수영구','자연관광',35.1532,129.1187,'DEMO'),
('B05','감천문화마을','부산','사하구','문화관광',35.097,129.0105,'DEMO'),
('B06','태종대','부산','영도구','자연관광',35.0528,129.0877,'DEMO'),
('J01','성산일출봉','제주','서귀포시','자연관광',33.458,126.9426,'DEMO'),
('J02','광치기해변','제주','서귀포시','자연관광',33.4509,126.9257,'DEMO'),
('J03','섭지코지','제주','서귀포시','자연관광',33.4239,126.9306,'DEMO'),
('J04','제주민속촌','제주','서귀포시','문화관광',33.3214,126.8429,'DEMO'),
('J05','천지연폭포','제주','서귀포시','자연관광',33.2467,126.5545,'DEMO'),
('J06','제주목 관아','제주','제주시','역사관광',33.5145,126.5212,'DEMO')
ON DUPLICATE KEY UPDATE spot_name=VALUES(spot_name),region=VALUES(region),district=VALUES(district),tourism_type=VALUES(tourism_type),latitude=VALUES(latitude),longitude=VALUES(longitude);
INSERT INTO members(nickname,preferred_region,preferred_type) VALUES
 ('역사여행자','서울','역사관광'),('문화여행자','서울','문화관광'),('자연여행자','부산','자연관광')
ON DUPLICATE KEY UPDATE preferred_region=VALUES(preferred_region),preferred_type=VALUES(preferred_type);
INSERT INTO travel_courses(member_id,course_name,travel_date)
 SELECT member_id,'서울 궁궐 탐방','2026-12-09' FROM members WHERE nickname='역사여행자'
 ON DUPLICATE KEY UPDATE course_name=VALUES(course_name);
INSERT INTO travel_courses(member_id,course_name,travel_date)
 SELECT member_id,'부산 해변 탐방','2026-12-09' FROM members WHERE nickname='자연여행자'
 ON DUPLICATE KEY UPDATE course_name=VALUES(course_name);
INSERT INTO course_spots(course_id,spot_id,visit_order)
 SELECT c.course_id,t.spot_id,1 FROM travel_courses c JOIN members m ON m.member_id=c.member_id
 CROSS JOIN tourist_spots t WHERE m.nickname='역사여행자' AND c.course_name='서울 궁궐 탐방' AND t.source='DEMO' AND t.source_id='S01'
 ON DUPLICATE KEY UPDATE visit_order=VALUES(visit_order);
INSERT INTO course_spots(course_id,spot_id,visit_order)
 SELECT c.course_id,t.spot_id,2 FROM travel_courses c JOIN members m ON m.member_id=c.member_id
 CROSS JOIN tourist_spots t WHERE m.nickname='역사여행자' AND c.course_name='서울 궁궐 탐방' AND t.source='DEMO' AND t.source_id='S05'
 ON DUPLICATE KEY UPDATE visit_order=VALUES(visit_order);
INSERT INTO course_spots(course_id,spot_id,visit_order)
 SELECT c.course_id,t.spot_id,3 FROM travel_courses c JOIN members m ON m.member_id=c.member_id
 CROSS JOIN tourist_spots t WHERE m.nickname='역사여행자' AND c.course_name='서울 궁궐 탐방' AND t.source='DEMO' AND t.source_id='S06'
 ON DUPLICATE KEY UPDATE visit_order=VALUES(visit_order);
INSERT INTO course_spots(course_id,spot_id,visit_order)
 SELECT c.course_id,t.spot_id,1 FROM travel_courses c JOIN members m ON m.member_id=c.member_id
 CROSS JOIN tourist_spots t WHERE m.nickname='자연여행자' AND c.course_name='부산 해변 탐방' AND t.source='DEMO' AND t.source_id='B01'
 ON DUPLICATE KEY UPDATE visit_order=VALUES(visit_order);
INSERT INTO course_spots(course_id,spot_id,visit_order)
 SELECT c.course_id,t.spot_id,2 FROM travel_courses c JOIN members m ON m.member_id=c.member_id
 CROSS JOIN tourist_spots t WHERE m.nickname='자연여행자' AND c.course_name='부산 해변 탐방' AND t.source='DEMO' AND t.source_id='B02'
 ON DUPLICATE KEY UPDATE visit_order=VALUES(visit_order);
INSERT INTO course_spots(course_id,spot_id,visit_order)
 SELECT c.course_id,t.spot_id,3 FROM travel_courses c JOIN members m ON m.member_id=c.member_id
 CROSS JOIN tourist_spots t WHERE m.nickname='자연여행자' AND c.course_name='부산 해변 탐방' AND t.source='DEMO' AND t.source_id='B04'
 ON DUPLICATE KEY UPDATE visit_order=VALUES(visit_order);
