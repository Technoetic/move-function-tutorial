// @MX:ANCHOR 내부 경로가 아니라 보이는 결과의 세 필드만 비교한다. @MX:REASON 리팩토링 뒤 외부 동작 보존을 검증하기 위함이다.
export class BehaviorOracle {
  async init() {
    return this;
  }

  compare(before, after) {
    const fields = ['shape', 'value', 'arrived'];
    const differences = fields.filter((field) => before[field] !== after[field]);
    return { pass: differences.length === 0, differences };
  }

  compareAll(pairs) {
    const results = pairs.map(({ id, before, after }) => ({
      id,
      ...this.compare(before, after),
    }));
    return {
      pass: results.length > 0 && results.every((result) => result.pass),
      passed: results.filter((result) => result.pass).length,
      total: results.length,
      results,
    };
  }
}
