// @MX:WARN 브라우저가 저장소 접근을 거부해도 예외를 바깥으로 던지지 않는다. @MX:REASON 저장 실패가 학습 진행을 막아서는 안 된다.
export class StorageAdapter {
  #storage;

  constructor(storage) {
    this.#storage = storage;
  }

  async init() {
    return this;
  }

  async read(key) {
    try {
      return { ok: true, value: this.#storage.getItem(key) };
    } catch (error) {
      return {
        ok: false,
        value: null,
        error: error instanceof Error ? error.name : 'StorageError',
      };
    }
  }

  async write(key, value) {
    try {
      this.#storage.setItem(key, value);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.name : 'StorageError' };
    }
  }

  async remove(key) {
    try {
      this.#storage.removeItem(key);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.name : 'StorageError' };
    }
  }
}
