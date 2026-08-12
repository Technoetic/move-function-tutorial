import { describe, expect, it } from 'vitest';
import { scenarioCatalog } from '../js/data/scenarios.js';
import { ActionJournal } from '../js/domain/ActionJournal.js';
import { BehaviorOracle } from '../js/domain/BehaviorOracle.js';
import { ConnectionGraph } from '../js/domain/ConnectionGraph.js';
import { ForwardingRouter } from '../js/domain/ForwardingRouter.js';
import { MoveBoard } from '../js/domain/MoveBoard.js';

// @MX:NOTE Domain 테스트는 DOM 없이 소속·분류·전달·동작 보존 계약을 확인한다.
describe('Move Function domain', () => {
  it('다른 집 참조 4개와 자기 집 참조 1개를 센다', () => {
    const graph = new ConnectionGraph();
    const board = new MoveBoard(graph, scenarioCatalog);
    board.reset();
    expect(board.referenceCounts()).toEqual({ order: 1, delivery: 4 });
    expect(board.getMetrics().crossings).toBe(4);
  });

  it('복사 뒤 원래 상자를 남기고 왕복선을 줄인다', () => {
    const graph = new ConnectionGraph();
    const board = new MoveBoard(graph, scenarioCatalog);
    board.reset();
    const result = board.apply({ type: 'copy' });
    expect(result.accepted).toBe(true);
    expect(board.snapshot()).toMatchObject({ copyAtTarget: true, originalMode: 'active' });
    expect(board.getMetrics().crossings).toBe(1);
  });

  it('공유 물건과 전용 도구를 다른 목적지로 판정한다', () => {
    const board = new MoveBoard(new ConnectionGraph(), scenarioCatalog);
    board.reset();
    expect(
      board.apply({ type: 'classify', itemId: 'address-book', destination: 'together' }).accepted,
    ).toBe(false);
    expect(
      board.apply({ type: 'classify', itemId: 'address-book', destination: 'stay' }).accepted,
    ).toBe(true);
  });

  it('전달판이 켜졌을 때 옛 주소 요청을 새 집으로 보낸다', () => {
    const router = new ForwardingRouter();
    expect(router.dispatch({ id: 'mail' }).accepted).toBe(false);
    router.enable('order', 'delivery');
    expect(router.dispatch({ id: 'mail' })).toMatchObject({
      accepted: true,
      processedAt: 'delivery',
    });
  });

  it('보이는 결과 세 필드가 모두 같아야 통과한다', () => {
    const oracle = new BehaviorOracle();
    expect(
      oracle.compare(
        { shape: 'a', value: 1, arrived: true },
        { shape: 'a', value: 1, arrived: true },
      ).pass,
    ).toBe(true);
    expect(
      oracle.compare(
        { shape: 'a', value: 1, arrived: true },
        { shape: 'a', value: 2, arrived: true },
      ).differences,
    ).toEqual(['value']);
  });

  it('journal은 직전 안전 snapshot을 돌려준다', () => {
    const journal = new ActionJournal();
    journal.record({ type: 'inspect' }, { state: { currentMission: 1 } });
    expect(journal.undo()).toEqual({ state: { currentMission: 1 } });
    expect(journal.undo()).toBeNull();
  });
});
