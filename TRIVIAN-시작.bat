@echo off
cd /d "%~dp0"

rem ── 실행 위치 확인: 압축을 풀지 않고 실행하면 여기서 멈춥니다 ──
if not exist package.json (
  echo.
  echo [!] package.json 파일을 찾을 수 없습니다.
  echo     zip 파일을 마우스 오른쪽 클릭 - "모두 풀기"로 압축을 해제한 뒤,
  echo     풀린 trivian 폴더 안에서 이 파일을 다시 더블클릭하세요.
  echo     ^(압축 파일 안에서 바로 실행하면 안 됩니다^)
  echo.
  pause
  exit /b
)

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo [!] Node.js가 설치되어 있지 않습니다.
  echo     https://nodejs.org 에서 LTS 버전을 설치한 뒤 다시 실행하세요.
  echo.
  pause
  exit /b
)

if not exist node_modules (
  echo.
  echo 최초 1회 설치를 진행합니다. 몇 분 정도 걸릴 수 있습니다...
  echo.
  call npm install
  if errorlevel 1 (
    echo.
    echo [!] 설치 중 오류가 발생했습니다. 위 메시지를 캡처해서 보내주세요.
    pause
    exit /b
  )
)

echo.
echo TRIVIAN을 시작합니다. 아래에 Ready 문구가 나오면
echo 브라우저에서 http://localhost:3000 을 여세요.
echo 종료: 이 창에서 Ctrl+C 또는 창 닫기
echo.
start "" http://localhost:3000
call npm run dev
pause
