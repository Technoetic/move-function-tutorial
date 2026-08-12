// @MX:NOTE OS의 모션 환경 설정 변화는 저장하지 않고 실행 중 즉시 구독한다.
export class MediaPreference {
  #media;
  #listeners = new Set();
  #onChange;

  constructor(mediaQueryList) {
    this.#media = mediaQueryList;
    this.#onChange = (event) => {
      for (const listener of this.#listeners) listener(event.matches);
    };
  }

  async init() {
    this.#media.addEventListener('change', this.#onChange);
    return this.#media.matches;
  }

  subscribe(listener) {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  get reduced() {
    return this.#media.matches;
  }

  async destroy() {
    this.#media.removeEventListener('change', this.#onChange);
    this.#listeners.clear();
  }
}
