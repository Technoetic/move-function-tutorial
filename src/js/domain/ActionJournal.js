// @MX:NOTE journal은 DOM 조작이 아니라 검증된 의미 action과 이전 snapshot만 기록한다.
export class ActionJournal {
  #entries = [];

  async init() {
    return this;
  }

  record(action, snapshot) {
    const entry = {
      action: structuredClone(action),
      snapshot: structuredClone(snapshot),
      sequence: this.#entries.length + 1,
    };
    this.#entries.push(entry);
    return structuredClone(entry);
  }

  undo() {
    const entry = this.#entries.pop();
    return entry ? structuredClone(entry.snapshot) : null;
  }

  reset() {
    this.#entries = [];
  }

  get size() {
    return this.#entries.length;
  }

  exportSnapshot() {
    return structuredClone(this.#entries);
  }
}
