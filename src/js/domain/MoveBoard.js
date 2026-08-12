// @MX:ANCHOR 원래 상자는 복사 완료 전 사라질 수 없다. @MX:REASON 기존 호출을 잃지 않는 Move Function의 안전 계약이다.
export class MoveBoard {
  #graph;
  #scenario;
  #state;

  constructor(graph, scenario) {
    this.#graph = graph;
    this.#scenario = scenario;
    this.#state = this.#freshState();
  }

  async init() {
    return this;
  }

  reset() {
    this.#state = this.#freshState();
    this.#resetGraph();
    return this.snapshot();
  }

  apply(action) {
    switch (action.type) {
      case 'inspect':
        this.#state.inspected = true;
        return { accepted: true, counts: this.referenceCounts() };
      case 'classify':
        return this.#classify(action.itemId, action.destination);
      case 'copy':
        this.#state.copyAtTarget = true;
        this.#state.functionLocation = 'delivery';
        this.#graph.moveNode(this.#scenario.functionParcel.id, 'delivery');
        return { accepted: true, metrics: this.#graph.getMetrics() };
      case 'mark-forwarding':
        if (!this.#state.copyAtTarget)
          return { accepted: false, reason: '새 집 복사본이 먼저 필요해요.' };
        this.#state.originalMode = 'forwarding';
        return { accepted: true };
      case 'retire-original':
        if (this.#state.originalMode !== 'forwarding') {
          return { accepted: false, reason: '전달판이 준비되지 않았어요.' };
        }
        this.#state.originalMode = 'retired';
        this.#state.callersAtOldAddress = 0;
        return { accepted: true };
      case 'changed-condition':
        this.#state.changedCondition = true;
        this.#state.callersAtOldAddress = 1;
        return { accepted: true };
      default:
        return { accepted: false, reason: '지금은 할 수 없는 행동이에요.' };
    }
  }

  referenceCounts() {
    return this.#graph.countReferences(this.#scenario.functionParcel.id);
  }

  getMetrics() {
    return this.#graph.getMetrics();
  }

  snapshot() {
    return structuredClone(this.#state);
  }

  restore(snapshot) {
    this.#state = structuredClone(snapshot);
    this.#resetGraph();
    if (this.#state.copyAtTarget)
      this.#graph.moveNode(this.#scenario.functionParcel.id, 'delivery');
  }

  #freshState() {
    return {
      inspected: false,
      classifications: {},
      copyAtTarget: false,
      functionLocation: 'order',
      originalMode: 'active',
      callersAtOldAddress: 2,
      changedCondition: false,
    };
  }

  #resetGraph() {
    const edges = this.#scenario.references.map((reference) => ({
      from: this.#scenario.functionParcel.id,
      to: reference.id,
      house: reference.house,
      crossHouse: reference.house !== 'order',
    }));
    this.#graph.reset(edges);
  }

  #classify(itemId, destination) {
    const item = this.#scenario.dependencies.find((candidate) => candidate.id === itemId);
    if (!item) return { accepted: false, reason: '먼저 짐을 하나 골라 주세요.' };
    if (item.expected !== destination) return { accepted: false, reason: item.hint };
    this.#state.classifications[itemId] = destination;
    return {
      accepted: true,
      itemId,
      destination,
      complete:
        Object.keys(this.#state.classifications).length === this.#scenario.dependencies.length,
    };
  }
}
