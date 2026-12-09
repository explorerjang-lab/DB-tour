"""TRIP COMPASS - isolated TourAPI expansion experiment (Python 3.8+).
No third-party packages, database access, or SQL writes. Enter key locally.
"""
import csv, json, sys, time, zipfile
from collections import Counter
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
from getpass import getpass
from pathlib import Path
from urllib.parse import urlencode, unquote
from urllib.request import urlopen
from urllib.error import HTTPError, URLError

URL = 'https://apis.data.go.kr/B551011/KorService2/areaBasedList2'
AREAS = {'1':'서울','6':'부산','39':'제주'}
LDONG = {'1':'11','6':'26','39':'50'}
TYPES = ('12','14','28')
MODES = [('old_A','areaCode','A'),('new_A','lDongRegnCd','A'),('old_O','areaCode','O'),('new_O','lDongRegnCd','O')]
PAGE_SIZE = 100
CAP = 1000 # maximum per selected region/type query; not a census
MAX_PAGES = 20
BASELINE = set(['1037020', '1037031', '1196871', '1197225', '126440', '126467', '126469', '126470', '126480', '126505', '127052', '127055', '128795', '128796', '129148', '129699', '129760', '130200', '130961', '130978', '130999', '131322', '131534', '131623', '1351196', '1604580', '1620883', '1621059', '1812994', '1887866', '1918417', '1926601', '1942314', '1945293', '1945578', '2029564', '231897', '2433925', '2553390', '2557807', '2592885', '2606611', '2614727', '2661452', '2674964', '2692866', '2704645', '2708164', '2713585', '2715648', '2726843', '2729335', '2730822', '2730830', '2734175', '2734243', '2738671', '2738675', '2738709', '2738730', '2738761', '2739395', '2739407', '2740067', '2740133', '2741526', '2741535', '2742357', '2747514', '2749611', '2751339', '2752772', '2755467', '2757822', '2765240', '2766752', '2767627', '2767790', '2773417', '2778905', '2781386', '2783331', '2783339', '2783363', '2792588', '2792599', '2833824', '2944033', '2946228', '2946242', '2946508', '2946527', '2946635', '3009659', '3012716', '3017347', '3023734', '3026604', '3074766', '3076152', '3080721', '3080775', '3080852', '3085292', '3093625', '3106658', '3335951', '3414171', '3429640', '3450146', '3510987', '3511018', '3511057', '3511071', '576732', '584698', '736766', '775883', '988238', '988441', '989663'])
FIELDS = ['spot_name','region','district','tourism_type','address','latitude','longitude','description','image_url','source','source_id']
ALLOWED_TYPES = {'자연관광','역사관광','문화관광','레저·체험'}

def fetch(key, area, ct, mode, page):
    label,field,arrange = mode
    params = dict(serviceKey=unquote(key), MobileOS='ETC', MobileApp='TripCompass', _type='json', contentTypeId=ct, numOfRows=PAGE_SIZE, pageNo=page, arrange=arrange)
    params[field] = area if field=='areaCode' else LDONG[area]
    try:
        with urlopen(URL+'?'+urlencode(params),timeout=25) as response:
            data=json.load(response)
    except HTTPError as e:
        raise RuntimeError(f'HTTP {e.code}') from None
    except (URLError, ValueError, TimeoutError, OSError):
        raise RuntimeError('연결 실패 또는 JSON 아닌 응답') from None
    try:
        obj=data['response']; header=obj['header']
        if str(header.get('resultCode')) not in ('0000','00','0'):
            raise RuntimeError('API 오류 (인증키/호출한도/요청 조건 확인)')
        body=obj['body']; items=body.get('items') or {}; rows=items.get('item',[]) if isinstance(items,dict) else []
        if isinstance(rows,dict): rows=[rows]
        total=int(body['totalCount'])
        if not isinstance(rows,list) or any(not isinstance(r,dict) for r in rows) or total<0:
            raise ValueError()
        if body.get('pageNo') is not None and int(body['pageNo'])!=page:
            raise RuntimeError('응답 페이지 번호 불일치')
        return rows,total
    except (KeyError,TypeError,ValueError):
        raise RuntimeError('응답 구조 오류') from None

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

def write_csv(path, rows, fields):
    with path.open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.DictWriter(f,fieldnames=fields,extrasaction='ignore'); w.writeheader(); w.writerows(rows)

def check_row(row, area, ct):
    old=str(row.get('areacode') or '').strip()
    new=str(row.get('lDongRegnCd') or '').strip()
    addr=str(row.get('addr1') or '').strip()
    prefix=AREAS[area]
    if ((old and old!=area) or (new and new!=LDONG[area]) or
        (addr and addr.startswith(('서울','부산','제주')) and not addr.startswith(prefix))):
        return None,'지역 불일치'
    if not (old==area or new==LDONG[area] or addr.startswith(prefix)):
        return None,'지역 확인 불가'
    if str(row.get('contenttypeid') or '')!=ct:
        return None,'유형 불일치'
    rec=normalize(row,area)
    if rec is None: return None,'ID/이름/좌표 누락 또는 오류'
    if rec['tourism_type'] not in ALLOWED_TYPES: return None,'기존 4개 관광유형 외 (별도 검토)'
    return rec,''

def collect(key, folder, request=fetch):
    folder.mkdir(parents=True,exist_ok=False)
    raw={}; clean={}; rejects=[]; diagnostics=[]; log=[]; issues=[]
    def note(s):
        log.append(s); print(s,flush=True)
    def ingest(rows,area,ct,mode,page):
        valid=set()
        for row in rows:
            rec,reason=check_row(row,area,ct)
            entry=dict(row,_request_area=area,_request_type=ct,_request_mode=mode[0],_request_page=page,_fetched_at=datetime.now(timezone.utc).isoformat())
            if rec is None:
                rejects.append(dict(entry,_rejection_reason=reason)); continue
            sid=rec['source_id']; valid.add(sid)
            if sid not in clean:
                clean[sid]=rec; raw[sid]=entry
        return valid
    def call(area,ct,mode,page):
        try:
            rows,total=request(key,area,ct,mode,page)
        finally:
            time.sleep(.15)
        return rows,total
    note('기존 121건 비교 / 서울·부산·제주 / 관광지·문화시설·레포츠')
    note('old/new=구/신 지역코드, A/O=정렬조건. DB는 변경하지 않습니다.')
    for area in AREAS:
        for ct in TYPES:
            probes=[]
            for mode in MODES:
                try:
                    rows,total=call(area,ct,mode,1)
                    valid=ingest(rows,area,ct,mode,1)
                    rec=dict(region=AREAS[area],content_type=ct,mode=mode[0],total_count=total,first_page=len(rows),valid_first=len(valid),new_first=len(valid-BASELINE),status='OK',selected='')
                    diagnostics.append(rec)
                    note(f'{AREAS[area]} / {ct} / {mode[0]} : API 전체 {total}, 첫 페이지 {len(rows)}, 유효 {len(valid)}')
                    if valid: probes.append((total,len(valid),mode[0].startswith('new'),mode,rows,valid,rec))
                    elif total>0: issues.append(f'{AREAS[area]}/{ct}/{mode[0]} 첫 페이지 유효 0')
                except RuntimeError as e:
                    diagnostics.append(dict(region=AREAS[area],content_type=ct,mode=mode[0],total_count='',first_page='',valid_first='',new_first='',status=str(e),selected=''))
                    issues.append(f'{AREAS[area]}/{ct}/{mode[0]}: {e}'); note(issues[-1])
            if not probes: continue
            # Select largest reported count among queries with valid first-page records.
            # All four first pages are preserved and deduplicated, even non-selected ones.
            total,_,_,mode,rows,valid,record=max(probes,key=lambda t:t[:3]); record['selected']='yes'
            received=len(rows); seen=set(valid); page=1; page_signatures={tuple(str(r.get('contentid','')) for r in rows)}
            while received<min(total,CAP) and page<MAX_PAGES:
                page+=1
                try: rows,new_total=call(area,ct,mode,page)
                except RuntimeError as e:
                    issues.append(f'{AREAS[area]}/{ct}/{mode[0]}/p{page}: {e}'); break
                sig=tuple(str(r.get('contentid','')) for r in rows)
                if not rows or sig in page_signatures:
                    issues.append(f'{AREAS[area]}/{ct}/{mode[0]}/p{page}: 빈/반복 페이지'); break
                if new_total!=total:
                    issues.append(f'{AREAS[area]}/{ct}/{mode[0]} totalCount 변경 {total}->{new_total}')
                page_signatures.add(sig)
                rows=rows[:CAP-received]; received+=len(rows)
                seen.update(ingest(rows,area,ct,mode,page))
            if received<total: issues.append(f'{AREAS[area]}/{ct}/{mode[0]}: {received}/{total} 수신 (상한 또는 중단)')
            note(f'  선택 {mode[0]} / 수신 {received}, 유효 고유 {len(seen)}')
    new_ids=set(clean)-BASELINE
    observed=set(clean)&BASELINE
    note('--- 최종 결과 ---')
    for region in AREAS.values():
        n=sum(clean[s]['region']==region for s in new_ids)
        a=sum(r['region']==region for r in clean.values())
        note(f'{region}: 이번 유효 고유 {a}건 / 기존에 없던 {n}건')
    note(f'기존: {len(BASELINE)} / 이번 유효 고유: {len(clean)} / 기존 재확인: {len(observed)} / 신규: {len(new_ids)} / 기존 보존 시 예상 합계: {len(BASELINE)+len(new_ids)}')
    note(f'제외 응답: {len(rejects)} / 수집 주의사항: {len(issues)}')
    note('예상 합계는 기존 121건을 유지하고 신규 ID만 더한 값입니다. 아직 DB 적재 전입니다.')
    write_csv(folder/'api_comparison.csv',diagnostics,['region','content_type','mode','total_count','first_page','valid_first','new_first','status','selected'])
    write_csv(folder/'tourapi_collected_clean.csv',list(clean.values()),FIELDS)
    write_csv(folder/'tourapi_new_only.csv',[clean[s] for s in sorted(new_ids)],FIELDS)
    for name,rows in [('tourapi_collected_raw.json',list(raw.values())),('tourapi_new_raw.json',[raw[s] for s in sorted(new_ids)]),('excluded_review.json',rejects)]:
        (folder/name).write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8')
    (folder/'collection_log.txt').write_text('\n'.join(log+['--- 주의사항 ---']+issues)+'\n',encoding='utf-8')
    # Protect against an unexpected reflected secret in API result fields.
    if key:
        for path in folder.iterdir():
            val=path.read_text(encoding='utf-8-sig')
            if key in val or unquote(key) in val:
                raise RuntimeError('응답 파일에서 인증키 문자열 감지: 공유하지 마세요.')
    out=folder.with_suffix('.zip')
    with zipfile.ZipFile(out,'w',compression=zipfile.ZIP_DEFLATED) as z:
        for path in sorted(folder.iterdir()): z.write(path,path.name)
    note(f'보낼 ZIP: {out}')
    return len(new_ids)

def main():
    key=getpass('TourAPI 일반 인증키 (입력 시 화면에 안 보임): ').strip()
    if not key: print('인증키가 비어 있습니다.'); return 1
    folder=Path(__file__).resolve().parent/('tourapi_expand_'+datetime.now().strftime('%Y%m%d_%H%M%S_%f'))
    try: collect(key,folder)
    except (RuntimeError,OSError) as e:
        print('수집 또는 저장 중단. 출력 폴더를 확인하세요. 인증키는 공유하지 마세요.')
        return 1
    return 0

if __name__=='__main__': sys.exit(main())
