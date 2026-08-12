# Move Function Tutorial

마틴 파울러의 **Move Function(함수 옮기기)** 리팩토링을 이사 게임으로 배우는 초보자용 인터랙티브 웹 튜토리얼입니다.

**[라이브 튜토리얼 시작하기](https://technoetic.github.io/move-function-tutorial/)**

학습 화면에는 코드가 등장하지 않습니다. 함수는 이삿짐, 모듈은 집, 기존 호출은 옛 주소로 오는 우편으로 표현됩니다. 관련된 요소를 더 알맞은 집에 모아 결합도를 낮추고 응집도를 높이는 감각을 여섯 개 미션으로 익힐 수 있습니다.

## 학습 흐름

1. 다른 집의 물건을 더 자주 쓰는 수상한 이삿짐을 찾습니다.
2. 함께 옮길 종속 요소와 남겨 둘 요소를 분류합니다.
3. 함수를 새 집에 복사하고 새 환경에 맞춥니다.
4. 옛 주소에 새 주소 전달판을 설치합니다.
5. 이전과 동작이 같은지 여러 요청으로 확인합니다.
6. 전달판을 유지할지, 호출자를 새 주소로 옮긴 뒤 제거할지 판단합니다.

마우스 드래그와 키보드 조작, 진행 상태 저장·복구, 반응형 레이아웃과 `prefers-reduced-motion`을 지원합니다.

## 로컬 실행

```bash
npm install
npm run dev
```

프로덕션 빌드와 검증:

```bash
npm test
npm run lint
npm run build
npm run preview
```

## 기술 구성

- Vanilla JavaScript ES2022
- ES modules, 클래스, 생성자 주입, 비동기 초기화
- Vite
- Vitest와 Playwright
- GitHub Actions 및 GitHub Pages

`main` 브랜치에 푸시하면 GitHub Actions가 프로젝트를 빌드하고 Pages에 자동 배포합니다.
