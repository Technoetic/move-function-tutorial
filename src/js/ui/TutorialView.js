// @MX:NOTE View는 의미 DOM과 접근 가능한 상태를 만들고 정답 판정은 MissionEngine에 맡긴다.
export class TutorialView {
  #root;
  #scenes;
  #shell;
  #selectedItem = null;
  #activeHouse = 'order';

  constructor(root, scenes, shell) {
    this.#root = root;
    this.#scenes = scenes;
    this.#shell = shell;
  }

  async init() {
    this.#root.setAttribute('aria-busy', 'false');
  }

  async render(snapshot, { focus = false } = {}) {
    if (this.#selectedItem && snapshot.board.classifications[this.#selectedItem])
      this.#selectedItem = null;
    const scene = this.#scenes.create(snapshot, this.#selectedItem);
    const shell = this.#shell.create(snapshot, scene);
    this.#root.innerHTML = shell.html;
    this.switchHouse(this.#activeHouse);
    if (focus) await this.focusMission();
    return { mission: snapshot.state.currentMission, complete: shell.complete };
  }

  announce(message) {
    const region = this.#root.querySelector('.live-status');
    if (region) region.textContent = message;
  }

  async focusMission() {
    const heading = this.#root.querySelector('#mission-title');
    heading?.focus({ preventScroll: true });
  }

  selectItem(itemId) {
    this.#selectedItem = itemId;
    for (const cargo of this.#root.querySelectorAll('[data-item]')) {
      const selected = cargo.dataset.item === itemId;
      cargo.classList.toggle('is-selected', selected);
      cargo.setAttribute('aria-pressed', String(selected));
    }
    const note = this.#root.querySelector('.selection-note');
    if (note) note.textContent = '선택한 짐을 어디에 둘까요?';
  }

  get selectedItem() {
    return this.#selectedItem;
  }

  switchHouse(houseId) {
    this.#activeHouse = houseId;
    for (const house of this.#root.querySelectorAll('[data-house]')) {
      house.dataset.active = String(house.dataset.house === houseId);
    }
    for (const tab of this.#root.querySelectorAll('[data-house-target]')) {
      const selected = tab.dataset.houseTarget === houseId;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
  }

  setDragging(active) {
    this.#root.classList.toggle('is-dragging', active);
  }

  get element() {
    return this.#root;
  }
}
