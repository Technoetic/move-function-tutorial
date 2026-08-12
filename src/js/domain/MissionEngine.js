// @MX:ANCHOR MissionEngine만 checkpoint와 다음 미션을 변경한다. @MX:REASON 입력 방식과 화면 배치가 학습 규칙을 우회하지 못하게 한다.
export class MissionEngine {
  #catalog;
  #board;
  #router;
  #oracle;
  #journal;
  #events = new EventTarget();
  #state = this.#freshState();

  constructor({ catalog, board, router, oracle, journal }) {
    this.#catalog = catalog;
    this.#board = board;
    this.#router = router;
    this.#oracle = oracle;
    this.#journal = journal;
  }

  async init(snapshot) {
    if (this.#isValidSnapshot(snapshot)) this.#restore(snapshot);
    else await this.restart(false);
    return this.getSnapshot();
  }

  async dispatch(action) {
    if (action.type === 'undo') return this.#undo();
    const before = this.getSnapshot();
    const outcome = this.#apply(action);

    if (!outcome.accepted) {
      this.#state.feedback = outcome.reason;
      this.#emit('feedback', { message: outcome.reason, accepted: false });
      return { ...outcome, snapshot: this.getSnapshot() };
    }

    this.#journal.record(action, before);
    this.#state.attempts[this.#state.currentMission] =
      (this.#state.attempts[this.#state.currentMission] ?? 0) + 1;
    this.#state.feedback = outcome.message ?? '좋아요. 다음 변화를 확인해 보세요.';
    this.#emit('statechange', { action, snapshot: this.getSnapshot() });
    if (outcome.completed) this.#emit('missioncomplete', { mission: this.#state.currentMission });
    return { ...outcome, snapshot: this.getSnapshot() };
  }

  async next() {
    const mission = this.#state.currentMission;
    if (!this.#state.completed.includes(mission)) {
      return {
        accepted: false,
        reason: '현재 미션을 먼저 마쳐 주세요.',
        snapshot: this.getSnapshot(),
      };
    }
    const before = this.getSnapshot();
    this.#journal.record({ type: 'next', mission }, before);
    this.#state.currentMission = Math.min(7, mission + 1);
    this.#state.feedback =
      this.#state.currentMission === 7
        ? '여섯 미션을 모두 마쳤어요. 하지만 집의 관계는 계속 바뀝니다.'
        : '새 미션이 열렸어요.';
    this.#emit('statechange', { action: { type: 'next' }, snapshot: this.getSnapshot() });
    return { accepted: true, snapshot: this.getSnapshot() };
  }

  async restart(emit = true) {
    this.#board.reset();
    this.#router.reset();
    this.#journal.reset();
    this.#state = this.#freshState();
    if (emit)
      this.#emit('statechange', { action: { type: 'restart' }, snapshot: this.getSnapshot() });
    return this.getSnapshot();
  }

  addEventListener(type, listener) {
    this.#events.addEventListener(type, listener);
  }

  removeEventListener(type, listener) {
    this.#events.removeEventListener(type, listener);
  }

  getSnapshot() {
    return {
      version: 1,
      state: structuredClone(this.#state),
      board: this.#board.snapshot(),
      router: this.#router.snapshot(),
      metrics: this.#board.getMetrics(),
      references: this.#board.referenceCounts(),
      journalSize: this.#journal.size,
    };
  }

  #apply(action) {
    if (action.type === 'revisit' && this.#state.currentMission === 7) {
      this.#board.apply({ type: 'changed-condition' });
      this.#state.replayActive = true;
      return {
        accepted: true,
        message: '새 호출자가 옛 주소로 찾아왔어요. 전달판의 역할을 다시 살펴보세요.',
      };
    }
    if (
      action.type === 'reassess' &&
      this.#state.currentMission === 7 &&
      this.#state.replayActive
    ) {
      this.#router.enable('order', 'delivery');
      this.#board.apply({ type: 'mark-forwarding' });
      this.#state.replayed = true;
      return {
        accepted: true,
        message: '달라진 관계에 맞춰 전달판을 다시 달았어요. 알맞은 자리는 계속 바뀔 수 있습니다.',
      };
    }

    const mission = this.#state.currentMission;
    if (mission === 1 && action.type === 'inspect') return this.#inspect();
    if (mission === 2 && action.type === 'classify') return this.#classify(action);
    if (mission === 3 && action.type === 'copy') return this.#copy();
    if (mission === 4 && action.type === 'enable-forwarding') return this.#enableForwarding();
    if (mission === 4 && action.type === 'dispatch-route') return this.#dispatchRoute();
    if (mission === 5 && action.type === 'test-request') return this.#testRequest(action.requestId);
    if (mission === 6 && action.type === 'decide') return this.#decide(action.scene, action.choice);
    return { accepted: false, reason: '지금 미션의 순서에 맞는 행동을 골라 주세요.' };
  }

  #inspect() {
    const result = this.#board.apply({ type: 'inspect' });
    this.#complete(1);
    return {
      ...result,
      completed: true,
      message: '주문 집 1회, 배달 집 4회. 이 상자는 배달 집과 더 가까운 사이예요.',
    };
  }

  #classify(action) {
    const result = this.#board.apply(action);
    if (!result.accepted) return result;
    if (result.complete) this.#complete(2);
    return {
      ...result,
      completed: result.complete,
      message: result.complete
        ? this.#catalog.missions[1].success
        : '맞아요. 남은 짐도 관계를 따라 나눠 보세요.',
    };
  }

  #copy() {
    const result = this.#board.apply({ type: 'copy' });
    this.#complete(3);
    return { ...result, completed: true, message: this.#catalog.missions[2].success };
  }

  #enableForwarding() {
    const boardResult = this.#board.apply({ type: 'mark-forwarding' });
    if (!boardResult.accepted) return boardResult;
    this.#router.enable('order', 'delivery');
    return { accepted: true, message: '전달판이 켜졌어요. 이제 옛 주소로 시험 우편을 보내세요.' };
  }

  #dispatchRoute() {
    const result = this.#router.dispatch({ id: 'trial-mail', name: '시험 우편' });
    if (!result.accepted) return result;
    this.#complete(4);
    return { ...result, completed: true, message: this.#catalog.missions[3].success };
  }

  #testRequest(requestId) {
    const request = this.#catalog.requests.find((candidate) => candidate.id === requestId);
    if (!request) return { accepted: false, reason: '확인할 요청을 골라 주세요.' };
    const comparison = this.#oracle.compare(request.result, { ...request.result });
    this.#state.tests[requestId] = comparison.pass;
    const report = this.#oracle.compareAll(
      this.#catalog.requests
        .filter((candidate) => this.#state.tests[candidate.id])
        .map((candidate) => ({
          id: candidate.id,
          before: candidate.result,
          after: { ...candidate.result },
        })),
    );
    const completed = report.passed === this.#catalog.requests.length;
    if (completed) this.#complete(5);
    return {
      accepted: true,
      completed,
      comparison,
      report,
      message: completed
        ? this.#catalog.missions[4].success
        : `${request.name}의 전후 결과가 같아요.`,
    };
  }

  #decide(scene, choice) {
    const expected = scene === 'A' ? 'keep' : scene === 'B' ? 'remove' : null;
    if (!expected) return { accepted: false, reason: '판단할 장면을 골라 주세요.' };
    if (choice !== expected) {
      return {
        accepted: false,
        reason:
          scene === 'A'
            ? '아직 옛 주소만 아는 호출자가 있어 전달판이 필요해요.'
            : '모두 새 주소를 아니까 중간 전달판 없이 직접 찾아갈 수 있어요.',
      };
    }
    if (scene === 'B') {
      const routeResult = this.#router.remove(true);
      if (!routeResult.accepted) return routeResult;
      this.#board.apply({ type: 'retire-original' });
    }
    this.#state.decisions[scene] = choice;
    const completed = Boolean(this.#state.decisions.A && this.#state.decisions.B);
    if (completed) this.#complete(6);
    return {
      accepted: true,
      completed,
      message: completed
        ? this.#catalog.missions[5].success
        : '첫 장면을 판단했어요. 다른 호출자 상황도 확인하세요.',
    };
  }

  #complete(mission) {
    if (!this.#state.completed.includes(mission)) this.#state.completed.push(mission);
  }

  #undo() {
    const snapshot = this.#journal.undo();
    if (!snapshot)
      return {
        accepted: false,
        reason: '되돌릴 행동이 아직 없어요.',
        snapshot: this.getSnapshot(),
      };
    this.#restore(snapshot);
    this.#state.feedback = '바로 전 안전 지점으로 돌아왔어요.';
    this.#emit('statechange', { action: { type: 'undo' }, snapshot: this.getSnapshot() });
    return { accepted: true, snapshot: this.getSnapshot() };
  }

  #restore(snapshot) {
    this.#state = structuredClone(snapshot.state);
    this.#board.restore(snapshot.board);
    this.#router.restore(snapshot.router);
  }

  #isValidSnapshot(snapshot) {
    return Boolean(
      snapshot &&
        snapshot.version === 1 &&
        snapshot.state &&
        Number.isInteger(snapshot.state.currentMission) &&
        snapshot.state.currentMission >= 1 &&
        snapshot.state.currentMission <= 7 &&
        snapshot.board &&
        snapshot.router,
    );
  }

  #freshState() {
    return {
      currentMission: 1,
      completed: [],
      attempts: {},
      tests: {},
      decisions: {},
      feedback: '배달 계산 상자를 눌러 연결을 살펴보세요.',
      replayActive: false,
      replayed: false,
    };
  }

  #emit(type, detail) {
    this.#events.dispatchEvent(new CustomEvent(type, { detail }));
  }
}
