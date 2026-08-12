import { beforeEach, describe, expect, it } from 'vitest';
import { scenarioCatalog } from '../js/data/scenarios.js';
import { ActionJournal } from '../js/domain/ActionJournal.js';
import { BehaviorOracle } from '../js/domain/BehaviorOracle.js';
import { ConnectionGraph } from '../js/domain/ConnectionGraph.js';
import { ForwardingRouter } from '../js/domain/ForwardingRouter.js';
import { MissionEngine } from '../js/domain/MissionEngine.js';
import { MoveBoard } from '../js/domain/MoveBoard.js';

// @MX:NOTE Mission 테스트는 입력 UI와 무관하게 여섯 checkpoint의 순서와 gate를 고정한다.
function createEngine() {
  const board = new MoveBoard(new ConnectionGraph(), scenarioCatalog);
  return new MissionEngine({
    catalog: scenarioCatalog,
    board,
    router: new ForwardingRouter(),
    oracle: new BehaviorOracle(),
    journal: new ActionJournal(),
  });
}

describe('MissionEngine', () => {
  let engine;

  beforeEach(async () => {
    engine = createEngine();
    await engine.init();
  });

  it('현재 checkpoint와 다른 행동을 거부한다', async () => {
    expect((await engine.dispatch({ type: 'copy' })).accepted).toBe(false);
    expect(engine.getSnapshot().state.currentMission).toBe(1);
  });

  it('조사 완료 전 다음 미션을 열지 않는다', async () => {
    expect((await engine.next()).accepted).toBe(false);
    await engine.dispatch({ type: 'inspect' });
    expect((await engine.next()).accepted).toBe(true);
    expect(engine.getSnapshot().state.currentMission).toBe(2);
  });

  it('세 짐이 모두 맞아야 분류 미션을 완료한다', async () => {
    await engine.dispatch({ type: 'inspect' });
    await engine.next();
    await engine.dispatch({ type: 'classify', itemId: 'distance-ruler', destination: 'together' });
    await engine.dispatch({ type: 'classify', itemId: 'fee-stamp', destination: 'together' });
    expect(engine.getSnapshot().state.completed).not.toContain(2);
    await engine.dispatch({ type: 'classify', itemId: 'address-book', destination: 'stay' });
    expect(engine.getSnapshot().state.completed).toContain(2);
  });

  it('동작 확인 전에는 위임 판단으로 건너뛸 수 없다', async () => {
    expect((await engine.dispatch({ type: 'decide', scene: 'B', choice: 'remove' })).accepted).toBe(
      false,
    );
  });

  it('accepted action을 한 단계 되돌린다', async () => {
    await engine.dispatch({ type: 'inspect' });
    expect(engine.getSnapshot().state.completed).toContain(1);
    await engine.dispatch({ type: 'undo' });
    expect(engine.getSnapshot().state.completed).not.toContain(1);
  });

  it('저장 snapshot에서 현재 미션을 복원한다', async () => {
    await engine.dispatch({ type: 'inspect' });
    await engine.next();
    const restored = createEngine();
    await restored.init(engine.getSnapshot());
    expect(restored.getSnapshot().state.currentMission).toBe(2);
    expect(restored.getSnapshot().references).toEqual({ order: 1, delivery: 4 });
  });
});
