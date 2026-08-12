// @MX:ANCHOR 비활성 frame ID는 null이다. @MX:REASON 완료·취소 뒤 오래된 callback이 새 모션을 덮지 못하게 한다.
export class AnimationClock {
  #requestFrame;
  #cancelFrame;
  #requestId = null;

  constructor(requestFrame, cancelFrame) {
    this.#requestFrame = requestFrame;
    this.#cancelFrame = cancelFrame;
  }

  async init() {
    return this;
  }

  nextFrame(signal) {
    if (signal?.aborted) return Promise.reject(new DOMException('Aborted', 'AbortError'));
    return new Promise((resolve, reject) => {
      const onAbort = () => {
        this.cancel();
        reject(new DOMException('Aborted', 'AbortError'));
      };
      signal?.addEventListener('abort', onAbort, { once: true });
      this.#requestId = this.#requestFrame((timestamp) => {
        this.#requestId = null;
        signal?.removeEventListener('abort', onAbort);
        resolve(timestamp);
      });
    });
  }

  cancel() {
    if (this.#requestId !== null) this.#cancelFrame(this.#requestId);
    this.#requestId = null;
  }
}
