// @MX:NOTE 집 사이를 건너는 참조 수가 결합의 시각적 대리 지표다.
export class ConnectionGraph {
  #edges = [];

  constructor(edges = []) {
    this.reset(edges);
  }

  async init() {
    return this;
  }

  reset(edges) {
    this.#edges = edges.map((edge) => ({ ...edge }));
    return this.getMetrics();
  }

  countReferences(nodeId) {
    const edges = this.#edges.filter((edge) => edge.from === nodeId);
    return edges.reduce(
      (counts, edge) => {
        counts[edge.house] = (counts[edge.house] ?? 0) + 1;
        return counts;
      },
      { order: 0, delivery: 0 },
    );
  }

  countCrossings() {
    return this.#edges.filter((edge) => edge.crossHouse).length;
  }

  moveNode(nodeId, destination) {
    this.#edges = this.#edges.map((edge) =>
      edge.from === nodeId ? { ...edge, crossHouse: edge.house !== destination } : edge,
    );
    return this.getMetrics();
  }

  getMetrics() {
    return {
      crossings: this.countCrossings(),
      total: this.#edges.length,
      cohesion: this.#edges.length - this.countCrossings(),
    };
  }
}
