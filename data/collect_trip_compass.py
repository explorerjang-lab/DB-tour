"""TRIP COMPASS: TourAPI -> raw JSON/CSV -> cleaned CSV -> MySQL SQL.
Python 3.8+, no external packages. Run in a terminal; enter key privately.
"""
import csv, json, re, sys, time
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
from getpass import getpass
from pathlib import Path
from urllib.parse import urlencode, unquote
from urllib.request import urlopen
from urllib.error import HTTPError, URLError

URL = 'https://apis.data.go.kr/B551011/KorService2/areaBasedList2'
AREAS = {'1':'서울', '6':'부산', '39':'제주'}
TYPES = ('12','14','28')
CAP = 100  # maximum fetched records per region/type, not a complete census
FIELDS = ['spot_name','region','district','tourism_type','address','latitude','longitude','description','image_url','source','source_id']

def fetch(key, area, ct, page):
    params = dict(serviceKey=unquote(key), MobileOS='ETC', MobileApp='TripCompass', _type='json', areaCode=area, contentTypeId=ct, numOfRows=100, pageNo=page, arrange='A')
    try:
        with urlopen(URL+'?'+urlencode(params), timeout=40) as response:
            data=json.load(response)
    except HTTPError as e:
        raise RuntimeError(f'HTTP {e.code}') from None
    except (URLError, ValueError, TimeoutError, OSError):
        raise RuntimeError('연결 실패 또는 JSON 아닌 응답. 인증키·네트워크 확인') from None
    obj=data.get('response',{}); header=obj.get('header',{})
    if str(header.get('resultCode')) not in ('0000','00','0'):
        raise RuntimeError('API 결과 코드: '+str(header.get('resultCode','없음')))
    body=obj.get('body',{}); items=body.get('items') or {}
    rows=items.get('item',[]) if isinstance(items,dict) else []
    if isinstance(rows,dict): rows=[rows]
    return rows, int(body.get('totalCount',len(rows)))

def classify(r):
    # Project's simplified classification, NOT the official label of every code.
    code=str(r.get('lclsSystm1','')); ct=str(r.get('contenttypeid',''))
    if code=='NA': return '자연관광'
    if code=='HS': return '역사관광'
    if code=='EX' or ct=='28': return '레저·체험'
    if ct=='14': return '문화관광'
    if r.get('cat1')=='A01': return '자연관광'
    if r.get('cat2') in ('A0201','A0205'): return '역사관광'
    if r.get('cat2') in ('A0202','A0203','A0204'): return '문화관광'
    return '기타 관광지'

def coord(s, lo, hi):
    try:
        n=Decimal(str(s))
        if n.is_finite() and lo<=n<=hi: return str(n.quantize(Decimal('0.0000001')))
    except (InvalidOperation, ValueError): pass
    return None

def normalize(r, area):
    sid=str(r.get('contentid') or '').strip(); name=str(r.get('title') or '').strip()
    if not sid or not name: return None
    lat=coord(r.get('mapy'),32,39.5); lon=coord(r.get('mapx'),124,133)
    if lat is None or lon is None: return None
    addr=' '.join(str(r.get(k) or '').strip() for k in ('addr1','addr2')).strip()
    parts=addr.split(); district=parts[1] if len(parts)>1 and parts[1].endswith(('시','군','구')) else None
    return dict(spot_name=name[:150],region=AREAS[area],district=district,address=addr[:255] or None,tourism_type=classify(r),latitude=lat,longitude=lon,description=None,image_url=None,source='TourAPI',source_id=sid[:100])

def literal(s):
    if s is None or s=='': return 'NULL'
    # Hex literal protects apostrophes/backslashes regardless of SQL mode.
    return "CONVERT(X'"+str(s).encode('utf-8').hex()+"' USING utf8mb4)"

def write_csv(path, rows, fields):
    with path.open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.DictWriter(f,fieldnames=fields,extrasaction='ignore'); w.writeheader(); w.writerows(rows)

def outputs(folder, raw, clean, log):
    folder.mkdir(parents=True,exist_ok=True)
    (folder/'tourapi_raw.json').write_text(json.dumps(raw,ensure_ascii=False,indent=2),encoding='utf-8')
    fields=sorted({k for r in raw for k in r})
    write_csv(folder/'tourapi_raw.csv',raw,fields)
    write_csv(folder/'tourapi_clean.csv',clean,FIELDS)
    (folder/'collection_log.txt').write_text('\n'.join(log)+'\n',encoding='utf-8')
    with (folder/'04_import_tourapi.sql').open('w',encoding='utf-8') as f:
        f.write('-- 실제 TourAPI 수집 자료. 01 schema 또는 trip_compass_start.sql 먼저 실행.\nUSE trip_compass;\n')
        f.write('CREATE TABLE IF NOT EXISTS raw_tourapi (raw_id BIGINT AUTO_INCREMENT PRIMARY KEY, request_area VARCHAR(10), request_type VARCHAR(10), fetched_at VARCHAR(40), raw_json LONGTEXT NOT NULL) DEFAULT CHARSET=utf8mb4;\n')
        f.write('START TRANSACTION;\n')
        # Raw table is intentionally an append-only ingestion history.
        for r in raw:
            f.write('INSERT INTO raw_tourapi(request_area,request_type,fetched_at,raw_json) VALUES ('+','.join(literal(v) for v in (r['_request_area'],r['_request_type'],r['_fetched_at'],json.dumps(r,ensure_ascii=False)))+');\n')
        update=','.join(f'{k}=VALUES({k})' for k in FIELDS if k not in ('source','source_id'))
        for r in clean:
            vals=[r[k] if k in ('latitude','longitude') else literal(r[k]) for k in FIELDS]
            f.write('INSERT INTO tourist_spots ('+','.join(FIELDS)+') VALUES ('+','.join(vals)+') ON DUPLICATE KEY UPDATE '+update+';\n')
        f.write('COMMIT;\nSELECT source, COUNT(*) AS row_count FROM tourist_spots GROUP BY source;\n')

def main():
    key=getpass('TourAPI 일반 인증키 (입력할 때 화면에 안 보임): ').strip()
    if not key: print('인증키가 비어 있습니다.'); return 1
    raw=[]; clean={}; log=['수집 시각(UTC): '+datetime.now(timezone.utc).isoformat(),'출처: '+URL,'정렬: arrange=A, 지역·유형별 최대 '+str(CAP)+'건','자체 분류, 빈 좌표·국내 범위 밖 제외, 이미지 공개용 미사용']
    skipped=dupes=0
    for area in AREAS:
        for ct in TYPES:
            page=1; seen=0; accepted=0
            try:
                while seen<CAP:
                    rows,total=fetch(key,area,ct,page)
                    if not rows: break
                    for row in rows[:CAP-seen]:
                        seen+=1
                        raw.append(dict(row,_request_area=area,_request_type=ct,_fetched_at=datetime.now(timezone.utc).isoformat()))
                        rec=normalize(row,area)
                        if not rec: skipped+=1; continue
                        if rec['source_id'] in clean: dupes+=1
                        else: accepted+=1
                        clean[rec['source_id']]=rec
                    if seen>=total: break
                    page+=1; time.sleep(.2)
                msg=f'{AREAS[area]} / {ct}: 수신 {seen}건, 새 유효 {accepted}건'
            except RuntimeError as e:
                msg=f'{AREAS[area]} / {ct}: 중단 ({e}), 수신 {seen}건'
            print(msg); log.append(msg)
    log.append(f'원본 {len(raw)} / 제외 {skipped} / 중복 {dupes} / 최종 {len(clean)}')
    folder=Path(__file__).resolve().parent/('tourapi_output_'+datetime.now().strftime('%Y%m%d_%H%M%S'))
    outputs(folder,raw,list(clean.values()),log)
    print(log[-1]); print('저장 폴더:',folder)
    return 0 if clean else 1

if __name__=='__main__': sys.exit(main())
