# TRIP COMPASS 웹앱

공개 서비스: https://trip-compass.ai.studio

Google AI Studio에서 내보낸 소스입니다. React, Vite, Express, mysql2를 사용합니다. 실제 관광 데이터 조회에는 Gemini API 키가 필요하지 않습니다.

## 로컬 개발

호환 Node.js 환경에서 `web/` 디렉터리로 이동한 후 의존성을 설치합니다. Bun을 사용하는 경우 `bun install`, npm을 사용하는 경우 `npm install`을 실행합니다. `.env.example`을 `.env`로 복사하고 본인의 테스트용 TiDB 접속 정보를 입력하세요. 비밀번호는 공개하지 않습니다.

- `TIDB_HOST`: 서버 주소
- `TIDB_PORT`: 포트(기본 4000)
- `TIDB_USER`: 조회 전용 사용자
- `TIDB_PASSWORD`: 해당 사용자 비밀번호
- `TIDB_DATABASE`: trip_compass_expand_20261209 (확대 버전)

`npm run dev`로 개발 서버를 시작합니다(기본 포트 3000). `npm run lint`와 `npm run build`로 타입 검사 및 빌드를 실행합니다. 서버는 TLS 검증과 매개변수 바인딩을 사용합니다. 공개 서비스의 기존 자격증명을 요구하거나 공유하지 않습니다.

DB를 직접 준비하려면 상위 README의 SQL 실행 순서를 따르세요. 웹앱은 서버가 관광지와 거리 VIEW를 조회할 수 있는 권한을 필요로 합니다. 코스 저장은 브라우저 localStorage를 사용합니다.
