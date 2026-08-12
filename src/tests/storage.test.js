import { describe, expect, it } from 'vitest';
import { StorageAdapter } from '../js/adapters/StorageAdapter.js';
import { ProgressStore } from '../js/app/ProgressStore.js';

// @MX:NOTE 저장 실패·깨진 데이터에서도 현재 학습을 계속할 결과 객체를 반환한다.
class MemoryStorage {
  values = new Map();
  blocked = false;

  getItem(key) {
    if (this.blocked) throw new DOMException('blocked', 'SecurityError');
    return this.values.get(key) ?? null;
  }

  setItem(key, value) {
    if (this.blocked) throw new DOMException('blocked', 'SecurityError');
    this.values.set(key, value);
  }

  removeItem(key) {
    this.values.delete(key);
  }
}

const validSnapshot = {
  version: 1,
  state: { currentMission: 2, completed: [1] },
  board: {},
  router: {},
};

describe('ProgressStore', () => {
  it('유효 snapshot을 저장하고 복원한다', async () => {
    const memory = new MemoryStorage();
    const store = new ProgressStore(new StorageAdapter(memory));
    await store.init();
    expect((await store.save(validSnapshot)).ok).toBe(true);
    expect((await store.load()).snapshot).toEqual(validSnapshot);
  });

  it('깨진 JSON은 fresh state 안내로 바꾼다', async () => {
    const memory = new MemoryStorage();
    memory.values.set('move-function-progress-v1', '{');
    const store = new ProgressStore(new StorageAdapter(memory));
    const result = await store.load();
    expect(result.ok).toBe(false);
    expect(result.snapshot).toBeNull();
    expect(result.notice).toContain('처음부터');
  });

  it('SecurityError를 던지지 않고 저장 불가로 반환한다', async () => {
    const memory = new MemoryStorage();
    memory.blocked = true;
    const store = new ProgressStore(new StorageAdapter(memory));
    expect((await store.init()).available).toBe(false);
    expect((await store.load()).notice).toContain('저장 없이');
  });
});
