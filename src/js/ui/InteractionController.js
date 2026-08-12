// @MX:ANCHOR click·keyboard·pointer 분류는 같은 engine action을 만든다. @MX:REASON 입력 방식에 따라 학습 결과가 달라지지 않게 한다.
export class InteractionController {
  #engine;
  #view;
  #pointer;
  #busy = false;
  #dragItem = null;
  #onClick;
  #onPointerDown;
  #onPointerMove;
  #onPointerUp;
  #onPointerCancel;
  #onKeyDown;

  constructor({ engine, view, pointerSession }) {
    this.#engine = engine;
    this.#view = view;
    this.#pointer = pointerSession;
    this.#onClick = (event) => void this.#handleClick(event);
    this.#onPointerDown = (event) => this.#handlePointerDown(event);
    this.#onPointerMove = (event) => this.#handlePointerMove(event);
    this.#onPointerUp = (event) => void this.#handlePointerUp(event);
    this.#onPointerCancel = () => this.#cancelPointer();
    this.#onKeyDown = (event) => {
      if (event.key === 'Tab') this.#view.element.classList.add('is-keyboard-navigation');
      this.#handleTabArrow(event);
    };
  }

  async init() {
    const root = this.#view.element;
    root.addEventListener('click', this.#onClick);
    root.addEventListener('pointerdown', this.#onPointerDown);
    root.addEventListener('pointermove', this.#onPointerMove);
    root.addEventListener('pointerup', this.#onPointerUp);
    root.addEventListener('pointercancel', this.#onPointerCancel);
    root.ownerDocument.addEventListener('keydown', this.#onKeyDown);
  }

  setEnabled(enabled) {
    this.#busy = !enabled;
  }

  async destroy() {
    const root = this.#view.element;
    root.removeEventListener('click', this.#onClick);
    root.removeEventListener('pointerdown', this.#onPointerDown);
    root.removeEventListener('pointermove', this.#onPointerMove);
    root.removeEventListener('pointerup', this.#onPointerUp);
    root.removeEventListener('pointercancel', this.#onPointerCancel);
    root.ownerDocument.removeEventListener('keydown', this.#onKeyDown);
    this.#cancelPointer();
  }

  async #handleClick(event) {
    const control = event.target.closest('[data-action]');
    if (!control || this.#busy || control.disabled) return;
    const { action } = control.dataset;

    if (action === 'select-item') {
      this.#view.selectItem(control.dataset.item);
      return;
    }
    if (action === 'switch-house') {
      this.#view.switchHouse(control.dataset.houseTarget);
      return;
    }

    this.#busy = true;
    try {
      if (action === 'next') await this.#engine.next();
      else if (action === 'restart') await this.#engine.restart();
      else if (action === 'classify') {
        await this.#engine.dispatch({
          type: 'classify',
          itemId: this.#view.selectedItem,
          destination: control.dataset.destination,
          input: 'button',
        });
      } else if (action === 'test-request') {
        await this.#engine.dispatch({
          type: 'test-request',
          requestId: control.dataset.request,
          input: 'button',
        });
      } else if (action === 'decide') {
        await this.#engine.dispatch({
          type: 'decide',
          scene: control.dataset.scene,
          choice: control.dataset.choice,
          input: 'button',
        });
      } else {
        await this.#engine.dispatch({ type: action, input: 'button' });
      }
    } finally {
      this.#busy = false;
    }
  }

  #handlePointerDown(event) {
    this.#view.element.classList.remove('is-keyboard-navigation');
    const cargo = event.target.closest('[data-draggable]');
    if (!cargo || this.#busy) return;
    this.#dragItem = cargo.dataset.item;
    this.#view.selectItem(this.#dragItem);
    this.#pointer.begin(event, cargo);
  }

  #handlePointerMove(event) {
    const state = this.#pointer.update(event);
    if (!state.active) return;
    const moved = Math.hypot(state.x - state.startX, state.y - state.startY) > 8;
    this.#view.setDragging(moved);
  }

  async #handlePointerUp(event) {
    const state = this.#pointer.end(event);
    const document = this.#view.element.ownerDocument;
    const drop = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-drop]');
    const itemId = this.#dragItem;
    this.#view.setDragging(false);
    this.#dragItem = null;
    if (!state.finished || !drop || !itemId || this.#busy) return;
    this.#busy = true;
    try {
      await this.#engine.dispatch({
        type: 'classify',
        itemId,
        destination: drop.dataset.drop,
        input: 'pointer',
      });
    } finally {
      this.#busy = false;
    }
  }

  #cancelPointer() {
    this.#pointer.cancel();
    this.#dragItem = null;
    this.#view.setDragging(false);
  }

  #handleTabArrow(event) {
    const tab = event.target.closest?.('[role="tab"][data-house-target]');
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
    if (!tab || !keys.includes(event.key)) return;
    const tabs = [...this.#view.element.querySelectorAll('[role="tab"][data-house-target]')];
    const current = tabs.indexOf(tab);
    const nextIndex =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? tabs.length - 1
          : (current + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    const next = tabs[nextIndex];
    event.preventDefault();
    next.focus();
    this.#view.switchHouse(next.dataset.houseTarget);
  }
}
