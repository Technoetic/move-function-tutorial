// @MX:NOTE 전달판은 옛 주소의 호환 경로이며 실제 처리 위치와 분리된다.
export class ForwardingRouter {
  #state = { active: false, source: null, target: null, dispatched: 0 };

  async init() {
    return this;
  }

  enable(source, target) {
    this.#state = { active: true, source, target, dispatched: this.#state.dispatched };
    return this.snapshot();
  }

  dispatch(request) {
    if (!this.#state.active) {
      return { accepted: false, reason: '먼저 옛 주소에 전달판을 달아 주세요.' };
    }
    this.#state.dispatched += 1;
    return {
      accepted: true,
      request,
      route: [this.#state.source, this.#state.target],
      processedAt: this.#state.target,
    };
  }

  remove(canRemove = false) {
    if (!canRemove)
      return { accepted: false, reason: '모든 호출자가 새 주소를 아는지 먼저 확인해요.' };
    this.#state.active = false;
    return { accepted: true, ...this.snapshot() };
  }

  reset() {
    this.#state = { active: false, source: null, target: null, dispatched: 0 };
    return this.snapshot();
  }

  snapshot() {
    return { ...this.#state };
  }

  restore(snapshot) {
    this.#state = { ...snapshot };
  }
}
