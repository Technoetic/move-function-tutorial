// @MX:WARN reduce 전환은 실행 중 큰 이동을 취소하고 최종 DOM 상태를 유지한다. @MX:REASON 모션 선호 변경이 정보 손실을 만들지 않게 한다.
export class MotionDirector {
  #root;
  #media;
  #clock;
  #reduced = false;
  #controller = null;
  #unsubscribe = null;

  constructor({ root, mediaPreference, clock }) {
    this.#root = root;
    this.#media = mediaPreference;
    this.#clock = clock;
  }

  async init() {
    this.#reduced = await this.#media.init();
    this.#root.dataset.reducedMotion = String(this.#reduced);
    this.#unsubscribe = this.#media.subscribe((reduced) => {
      this.#reduced = reduced;
      this.#root.dataset.reducedMotion = String(reduced);
      if (reduced) this.cancel();
    });
  }

  async move(effect) {
    this.cancel();
    if (this.#reduced || !effect) return { completed: true, reduced: this.#reduced };
    const controller = new AbortController();
    this.#controller = controller;
    const duration = effect.type === 'route' ? 720 : effect.type === 'move' ? 520 : 160;
    this.#root.dataset.motion = effect.type;
    try {
      const started = await this.#clock.nextFrame(controller.signal);
      let elapsed = 0;
      while (elapsed < duration) {
        const timestamp = await this.#clock.nextFrame(controller.signal);
        elapsed = timestamp - started;
      }
      return { completed: true, reduced: false };
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError')
        return { completed: false, aborted: true };
      throw error;
    } finally {
      delete this.#root.dataset.motion;
      if (this.#controller === controller) this.#controller = null;
    }
  }

  cancel() {
    this.#controller?.abort();
    this.#clock.cancel();
    delete this.#root.dataset.motion;
  }

  async destroy() {
    this.cancel();
    this.#unsubscribe?.();
    await this.#media.destroy();
  }
}
