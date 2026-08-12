// @MX:NOTE App은 lifecycle과 저장·렌더 동기화만 조율하고 mission 규칙을 소유하지 않는다.
export class MoveFunctionApp {
  #store;
  #engine;
  #view;
  #controller;
  #motion;
  #storageNotice = null;
  #onStateChange;
  #onFeedback;

  constructor({ store, engine, view, controller, motion }) {
    this.#store = store;
    this.#engine = engine;
    this.#view = view;
    this.#controller = controller;
    this.#motion = motion;
    this.#onStateChange = (event) => {
      void this.#sync(event.detail).catch((error) => this.#handleFatal(error));
    };
    this.#onFeedback = (event) => this.#view.announce(event.detail.message);
  }

  async init() {
    await Promise.all([this.#store.init(), this.#view.init(), this.#motion.init()]);
    const stored = await this.#store.load();
    this.#storageNotice = stored.notice ?? null;
    await this.#engine.init(stored.snapshot);
    this.#engine.addEventListener('statechange', this.#onStateChange);
    this.#engine.addEventListener('feedback', this.#onFeedback);
    await this.#controller.init();
  }

  async start() {
    await this.#view.render(this.#engine.getSnapshot());
    if (this.#storageNotice) this.#view.announce(this.#storageNotice);
  }

  async restart() {
    await this.#store.reset();
    await this.#engine.restart();
  }

  async destroy() {
    this.#engine.removeEventListener('statechange', this.#onStateChange);
    this.#engine.removeEventListener('feedback', this.#onFeedback);
    await Promise.all([this.#controller.destroy(), this.#motion.destroy()]);
  }

  async #sync({ action, snapshot }) {
    const shouldFocus = action.type === 'next' || action.type === 'restart';
    await Promise.all([
      this.#view.render(snapshot, { focus: shouldFocus }),
      this.#store.save(snapshot),
    ]);
    this.#view.announce(snapshot.state.feedback);
    const motionType = this.#motionFor(action.type);
    if (motionType) await this.#motion.move({ type: motionType });
  }

  #motionFor(actionType) {
    if (actionType === 'copy') return 'move';
    if (actionType === 'dispatch-route' || actionType === 'enable-forwarding') return 'route';
    if (
      ['inspect', 'classify', 'test-request', 'decide', 'revisit', 'reassess'].includes(actionType)
    )
      return 'feedback';
    return null;
  }

  #handleFatal(error) {
    this.#view.announce(
      '화면을 다시 정리하는 중 문제가 생겼어요. 처음부터 버튼으로 안전하게 돌아갈 수 있습니다.',
    );
    console.error('Move Function sync failed', error);
  }
}
