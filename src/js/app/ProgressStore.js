// @MX:NOTE 저장 snapshot은 학습 상태만 포함하며 pointer·focus·motion 같은 일시 상태는 제외한다.
export class ProgressStore {
  #adapter;
  #key;
  #available = true;

  constructor(adapter, key = 'move-function-progress-v1') {
    this.#adapter = adapter;
    this.#key = key;
  }

  async init() {
    const probe = await this.#adapter.read(this.#key);
    this.#available = probe.ok;
    return { available: this.#available };
  }

  async load() {
    const result = await this.#adapter.read(this.#key);
    if (!result.ok) {
      this.#available = false;
      return { ok: false, snapshot: null, notice: '이 기기에서는 진행 저장 없이 계속합니다.' };
    }
    if (!result.value) return { ok: true, snapshot: null };
    try {
      const snapshot = JSON.parse(result.value);
      if (!this.#isValid(snapshot)) {
        return {
          ok: false,
          snapshot: null,
          notice: '이전 진행을 읽을 수 없어 안전하게 처음부터 시작합니다.',
        };
      }
      return { ok: true, snapshot };
    } catch {
      return {
        ok: false,
        snapshot: null,
        notice: '이전 진행을 읽을 수 없어 안전하게 처음부터 시작합니다.',
      };
    }
  }

  async save(snapshot, signal) {
    if (signal?.aborted) return { ok: false, aborted: true };
    if (!this.#available) return { ok: false, unavailable: true };
    const result = await this.#adapter.write(this.#key, JSON.stringify(snapshot));
    if (!result.ok) this.#available = false;
    return result;
  }

  async reset() {
    const result = await this.#adapter.remove(this.#key);
    this.#available = result.ok;
    return result;
  }

  #isValid(snapshot) {
    return Boolean(
      snapshot &&
        snapshot.version === 1 &&
        snapshot.state &&
        snapshot.board &&
        snapshot.router &&
        Array.isArray(snapshot.state.completed),
    );
  }
}
