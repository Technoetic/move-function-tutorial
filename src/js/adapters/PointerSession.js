// @MX:WARN pointerup과 pointercancel은 같은 cleanup 경로를 탄다. @MX:REASON capture와 임시 drag 상태가 남는 입력 고착을 막는다.
export class PointerSession {
  #active = null;

  async init() {
    return this;
  }

  begin(event, target) {
    if (!event.isPrimary || this.#active) return { active: false };
    this.#active = {
      pointerId: event.pointerId,
      target,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
    };
    target.setPointerCapture?.(event.pointerId);
    return this.snapshot();
  }

  update(event) {
    if (!this.#matches(event)) return { active: false };
    this.#active.x = event.clientX;
    this.#active.y = event.clientY;
    return this.snapshot();
  }

  end(event) {
    if (!this.#matches(event)) return { active: false };
    const finished = this.snapshot();
    this.#active.target.releasePointerCapture?.(event.pointerId);
    this.#active = null;
    return { ...finished, active: false, finished: true };
  }

  cancel() {
    if (this.#active) this.#active.target.releasePointerCapture?.(this.#active.pointerId);
    this.#active = null;
    return { active: false, cancelled: true };
  }

  snapshot() {
    if (!this.#active) return { active: false };
    const { target: _target, ...state } = this.#active;
    return { active: true, ...state };
  }

  #matches(event) {
    return Boolean(this.#active && event.pointerId === this.#active.pointerId);
  }
}
