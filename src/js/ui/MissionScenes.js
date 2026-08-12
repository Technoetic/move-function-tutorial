// @MX:NOTE 각 장면은 동일한 domain snapshot을 다른 학습 checkpoint로 투영하며 규칙을 재판정하지 않는다.
export class MissionScenes {
  #catalog;

  constructor(catalog) {
    this.#catalog = catalog;
  }

  async init() {
    return this;
  }

  create(snapshot, selectedItem) {
    const mission = snapshot.state.currentMission;
    if (mission === 1) return this.#inspectScene(snapshot);
    if (mission === 2) return this.#classifyScene(snapshot, selectedItem);
    if (mission === 3) return this.#copyScene(snapshot);
    if (mission === 4) return this.#forwardScene(snapshot);
    if (mission === 5) return this.#testScene(snapshot);
    if (mission === 6) return this.#decisionScene(snapshot);
    return this.#completeScene(snapshot);
  }

  #inspectScene(snapshot) {
    const inspected = snapshot.board.inspected;
    const orderCount = inspected ? snapshot.references.order : '?';
    const deliveryCount = inspected ? snapshot.references.delivery : '?';
    return {
      board: this.#houses(
        this.#functionBox({ action: 'inspect', label: '배달 계산 상자 살펴보기' }) +
          this.#object('▤', '주문표', '내 물건'),
        this.#catalog.references
          .filter((item) => item.house === 'delivery')
          .map((item) => this.#object(item.symbol, item.name, '자주 빌림'))
          .join(''),
        orderCount,
        deliveryCount,
        '네 갈래 연결 실',
      ),
      controls: `
        <p class="selection-note">상자의 연결 실을 따라가면 어느 집과 가까운지 보입니다.</p>
        <button class="primary-action" type="button" data-action="inspect">연결 수 세어 보기</button>`,
    };
  }

  #classifyScene(snapshot, selectedItem) {
    const items = this.#catalog.dependencies
      .map((item) => {
        const destination = snapshot.board.classifications[item.id];
        const stateLabel =
          destination === 'together'
            ? '함께 이사'
            : destination === 'stay'
              ? '남겨 빌림'
              : '미분류';
        return `
          <button class="cargo ${selectedItem === item.id ? 'is-selected' : ''}" type="button"
            data-action="select-item" data-item="${item.id}" data-draggable="true"
            aria-pressed="${selectedItem === item.id}">
            <span class="cargo-symbol" aria-hidden="true">${item.symbol}</span>
            <span>${item.name}</span><small>${stateLabel}</small>
          </button>`;
      })
      .join('');
    return {
      board: `
        <div class="sorting-board" aria-label="이삿짐 분류 무대">
          <section class="cargo-pool"><h3>살펴볼 짐</h3><div class="cargo-grid">${items}</div></section>
          <div class="sorting-zones">
            ${this.#dropZone('together', '▣', '함께 이사', '상자만 쓰는 전용 도구')}
            ${this.#dropZone('stay', '⌂', '남겨 빌림', '여러 상자가 함께 쓰는 물건')}
          </div>
        </div>`,
      controls: `
        <p class="selection-note">${selectedItem ? '선택한 짐을 어디에 둘까요?' : '짐을 하나 고른 뒤 목적지를 선택하세요.'}</p>
        <div class="action-pair">
          <button type="button" data-action="classify" data-destination="together">함께 이사</button>
          <button type="button" data-action="classify" data-destination="stay">남겨 빌림</button>
        </div>`,
    };
  }

  #copyScene(snapshot) {
    return {
      board: this.#houses(
        this.#functionBox({ muted: snapshot.board.copyAtTarget, label: '원래 배달 계산 상자' }) +
          '<p class="address-label">옛 주소는 아직 그대로</p>',
        snapshot.board.copyAtTarget
          ? this.#functionBox({ arrived: true, label: '새 집의 배달 계산 상자' })
          : '<div class="empty-slot"><span class="slot-symbol" aria-hidden="true">＋</span><strong>새 자리</strong><small>복사본을 먼저 놓아요</small></div>',
        1,
        4,
        snapshot.board.copyAtTarget ? '왕복 실이 줄었어요' : '관련 물건 곁에 빈 자리가 있어요',
      ),
      controls: `
        <p class="selection-note">원래 상자를 지우지 않아야 옛 주소로 오는 우편이 안전해요.</p>
        <button class="primary-action" type="button" data-action="copy" ${snapshot.board.copyAtTarget ? 'disabled' : ''}>복사본 새 집에 놓기</button>`,
    };
  }

  #forwardScene(snapshot) {
    const enabled = snapshot.router.active;
    return {
      board:
        this.#houses(
          this.#functionBox({
            forwarding: enabled,
            label: enabled ? '옛 주소, 전달만 함' : '옛 주소',
          }),
          this.#functionBox({ arrived: true, label: '실제 처리 상자' }),
          '옛 주소',
          '새 주소',
          enabled ? '옛 주소에서 새 주소로 전달 중' : '전달 경로를 준비하세요',
          enabled,
        ) + (enabled ? '<div class="mail-token" aria-hidden="true">✉</div>' : ''),
      controls: enabled
        ? `<p class="selection-note">전달판이 새 집을 가리켜요. 시험 우편으로 확인하세요.</p>
           <button class="primary-action" type="button" data-action="dispatch-route">옛 주소로 시험 우편 보내기</button>`
        : `<p class="selection-note">옛 상자는 일을 하지 않고 새 상자에게 주소만 알려 줍니다.</p>
           <button class="primary-action" type="button" data-action="enable-forwarding">새 주소 전달판 달기</button>`,
    };
  }

  #testScene(snapshot) {
    const rows = this.#catalog.requests
      .map((request) => {
        const passed = snapshot.state.tests[request.id];
        return `
          <article class="test-row ${passed ? 'is-passed' : ''}">
            <div class="request-name"><span aria-hidden="true">${request.symbol}</span><strong>${request.name}</strong></div>
            <div class="result-cell"><span>이사 전</span><strong>${request.result.value} · 도착</strong></div>
            <div class="result-cell"><span>이사 후</span><strong>${passed ? `${request.result.value} · 도착` : '확인 전'}</strong></div>
            <button type="button" data-action="test-request" data-request="${request.id}" ${passed ? 'disabled' : ''}>${passed ? '같음 확인' : '두 경로 보내기'}</button>
          </article>`;
      })
      .join('');
    const passedCount = Object.values(snapshot.state.tests).filter(Boolean).length;
    return {
      board: `<section class="test-board" aria-label="이사 전후 동작 비교"><div class="test-score">동작 동일 <strong>${passedCount} / 3</strong></div>${rows}</section>`,
      controls: `<p class="selection-note">안쪽 길이 달라도 밖에서 받은 결과는 같아야 안전한 이사예요.</p>`,
    };
  }

  #decisionScene(snapshot) {
    const decisions = snapshot.state.decisions;
    return {
      board: `
        <section class="decision-board" aria-label="전달판 유지 또는 제거 판단">
          <div class="safety-ribbon"><span aria-hidden="true">✓</span> 동작 동일 확인 완료</div>
          ${this.#decisionCard('A', '옛 주소만 아는 호출자가 남아 있어요', '✉', decisions.A)}
          ${this.#decisionCard('B', '모두 새 주소로 연락처를 바꿨어요', '➜', decisions.B)}
        </section>`,
      controls: `<p class="selection-note">전달판은 무조건 없애는 쓰레기가 아니라, 호출자가 길을 찾게 돕는 선택지예요.</p>`,
    };
  }

  #completeScene(snapshot) {
    const replay = snapshot.state.replayActive;
    const replayed = snapshot.state.replayed;
    return {
      board: `
        <section class="completion-board">
          <div class="completion-mark" aria-hidden="true">✓</div>
          <p class="completion-kicker">이사 완료</p>
          <h2>관련된 짐은 가까워지고,<br>찾아오는 길은 그대로입니다.</h2>
          <div class="score-strip">
            <span>동작 동일 <strong>3 / 3</strong></span>
            <span>집 사이 왕복 <strong>4 → 1</strong></span>
            <span>판단 <strong>유지 · 제거</strong></span>
          </div>
          ${replay ? this.#changedCondition(replayed) : ''}
        </section>`,
      controls: replay
        ? `<p class="selection-note">${replayed ? '관계가 달라지면 가장 알맞은 자리도 다시 판단합니다.' : '새 호출자는 아직 옛 주소만 알고 있어요.'}</p>
           <button class="primary-action" type="button" data-action="reassess" ${replayed ? 'disabled' : ''}>${replayed ? '새 판단 완료' : '전달판 다시 달기'}</button>`
        : `<p class="selection-note">소프트웨어의 집도 사람이 사는 동네처럼 계속 변합니다.</p>
           <button class="primary-action" type="button" data-action="revisit">바뀐 집 다시 살펴보기</button>`,
    };
  }

  #houses(orderContent, deliveryContent, orderCount, deliveryCount, laneLabel, forwarding = false) {
    return `
      <div class="mobile-house-tabs" role="tablist" aria-label="집 전환">
        <button type="button" role="tab" aria-selected="true" data-action="switch-house" data-house-target="order">주문 집</button>
        <button type="button" role="tab" aria-selected="false" data-action="switch-house" data-house-target="delivery">배달 집</button>
      </div>
      <div class="mini-map" aria-label="주문 집과 배달 집 연결"><span>주문 집</span><b>${forwarding ? '→' : '—'}</b><span>배달 집</span></div>
      <div class="houses">
        ${this.#house('order', '주문 집', orderCount, orderContent)}
        <div class="connection-lane ${forwarding ? 'is-forwarding' : ''}" aria-label="${laneLabel}">
          <span class="thread"></span><span class="thread"></span><span class="thread"></span><span class="thread"></span>
          <strong>${laneLabel}</strong>
        </div>
        ${this.#house('delivery', '배달 집', deliveryCount, deliveryContent)}
      </div>`;
  }

  #house(id, name, count, content) {
    return `
      <section class="house" data-house="${id}" data-active="${id === 'order'}" aria-label="${name}">
        <div class="house-roof" aria-hidden="true"></div>
        <header><span class="house-icon" aria-hidden="true">⌂</span><h3>${name}</h3><span class="count-chip">연결 ${count}</span></header>
        <div class="house-room">${content}</div>
      </section>`;
  }

  #functionBox({ action = null, muted = false, arrived = false, forwarding = false, label }) {
    const tag = action ? 'button' : 'div';
    const attributes = action ? `type="button" data-action="${action}"` : '';
    return `<${tag} class="function-box ${muted ? 'is-muted' : ''} ${arrived ? 'is-arrived' : ''} ${forwarding ? 'is-forwarding' : ''}" ${attributes}>
      <span class="box-mark" aria-hidden="true">▣</span><strong>${label}</strong><small>${forwarding ? '전달만 함' : arrived ? '실제 처리' : '이삿짐 후보'}</small>
    </${tag}>`;
  }

  #object(symbol, name, note) {
    return `<div class="reference-object"><span class="object-symbol" aria-hidden="true">${symbol}</span><strong>${name}</strong><small>${note}</small></div>`;
  }

  #dropZone(destination, symbol, title, note) {
    return `<button class="drop-zone" type="button" data-action="classify" data-destination="${destination}" data-drop="${destination}">
      <span class="zone-symbol" aria-hidden="true">${symbol}</span><strong>${title}</strong><small>${note}</small>
    </button>`;
  }

  #decisionCard(scene, text, symbol, choice) {
    return `<article class="decision-card ${choice ? 'is-decided' : ''}">
      <span class="scene-label">장면 ${scene}</span><span class="decision-symbol" aria-hidden="true">${symbol}</span>
      <h3>${text}</h3>
      <div class="action-pair">
        <button type="button" data-action="decide" data-scene="${scene}" data-choice="keep" ${choice ? 'disabled' : ''}>전달판 유지</button>
        <button type="button" data-action="decide" data-scene="${scene}" data-choice="remove" ${choice ? 'disabled' : ''}>직접 연결 후 제거</button>
      </div>
      ${choice ? `<p class="decision-result">${choice === 'keep' ? '옛 주소를 지켜 길을 이어 줍니다.' : '새 주소로 직접 가니 전달판을 걷습니다.'}</p>` : ''}
    </article>`;
  }

  #changedCondition(replayed) {
    return `<aside class="changed-condition"><span class="new-badge">새 관계</span><h3>옛 주소만 아는 새 호출자가 왔어요.</h3>
      <div class="changed-route"><span aria-hidden="true">✉</span><b>옛 주소</b><span aria-hidden="true">${replayed ? '→' : '?'}</span><b>새 집</b></div>
      <p>${replayed ? '전달판을 다시 달아 아무도 길을 잃지 않아요.' : '어제의 정답을 오늘 다시 살펴볼 때예요.'}</p></aside>`;
  }
}
