# 온다 출석부 독립판 3.1

다른 학원용 독립 출석부입니다. 이 소스에 실제 학생 기록, 타 학원 계정, 운영용 서버 비밀 값은 포함하지 않습니다.

## 휴대폰 설치
공개 GitHub 저장소의 GitHub Pages 출처에서 `docs/index.html`을 엽니다. 해당 저장소를 대상으로 Cloudflare 공식 배포 화면이 열립니다.
1. Cloudflare 회원 가입·이메일 인증·Workers Free 활성 확인, GitHub 회원 가입.
2. 설치 도우미에서 학원 이름과 원장님 비밀번호를 적습니다. 복구 코드와 학원 코드를 안전하게 보관하고 설치 코드를 복사합니다.
3. Cloudflare 공식 배포 버튼으로 본인 계정에 새 Worker를 생성합니다. Cloudflare가 요청하는 `ONDA_BOOT` 비밀 입력란에만 설치 코드를 붙여넣습니다. 기존 Worker와 다른 이름을 사용하세요.
4. 배포한 workers.dev 주소를 모바일 브라우저로 열어 director와 비밀번호로 로그인하고, 상단 앱 설치를 누릅니다. 선생님은 그 주소에서 선생님 계정으로 로그인합니다.

## 요금
이 템플릿은 Workers Free와 SQLite 기반 Durable Object 및 정적 파일만 사용합니다. 유료 기능·AI API·SMS·유료 도메인·공동 데이터 서버는 연결하지 않습니다. 설치 화면에서 결제/유료 업그레이드를 요구하면 중단하세요. Cloudflare 무료 사용량 제한 및 장래 정책은 제공업체에 따릅니다. GitHub Pages는 공개 repo에서 사용 가능한 무료 정적 안내이며, 다른 학원의 학생 데이터는 올리지 않습니다.

공식 배포 버튼: https://developers.cloudflare.com/workers/platform/deploy-buttons/
공식 요청 한도: https://developers.cloudflare.com/workers/platform/limits/
저장소 무료 정책: https://developers.cloudflare.com/durable-objects/platform/pricing/
