// @MX:NOTE TutorialShell은 모든 미션이 공유하는 header·intro·dock·footer 조합만 소유한다.
export class TutorialShell {
  #catalog;

  constructor(catalog) {
    this.#catalog = catalog;
  }

  async init() {
    return this;
  }

  create(snapshot, scene) {
    const state = snapshot.state;
    const mission =
      state.currentMission <= 6 ? this.#catalog.missions[state.currentMission - 1] : null;
    const complete = state.currentMission <= 6 && state.completed.includes(state.currentMission);
    return {
      complete,
      html: `
        <a class="skip-link" href="#mission-title">오늘 미션으로 바로 가기</a>
        ${this.#header(state)}
        <main>
          ${this.#intro(mission)}
          <section class="stage-shell ${state.currentMission >= 5 ? 'is-wide-scene' : ''}">
            <div class="board" aria-label="이삿짐 학습 무대">${scene.board}</div>
            ${this.#dock(snapshot, scene.controls, mission, complete)}
          </section>
          <p class="live-status" role="status" aria-live="polite">${state.feedback}</p>
        </main>
        <footer><span>모듈성은 관련된 것들이 가까이 사는 상태입니다.</span><span>코드 없이 배우는 리팩토링</span></footer>`,
    };
  }

  #header(state) {
    return `<header class="site-header">
      <a class="brand" href="#mission-title" aria-label="함수 이삿짐 센터 처음 화면">
        <span class="brand-mark" aria-hidden="true">↗</span><span class="brand-copy"><strong>함수 이삿짐 센터</strong><small>관련된 짐을 더 가까이</small></span>
      </a>
      ${this.#progress(state)}
      <div class="header-actions">
        <span class="motion-status"><span aria-hidden="true">◌</span> 환경 설정 존중</span>
        <button type="button" data-action="restart">처음부터</button>
      </div>
    </header>`;
  }

  #intro(mission) {
    return `<section class="mission-intro" aria-labelledby="mission-title">
      <div>
        <p class="eyebrow">${mission?.eyebrow ?? '정리 습관'}</p>
        <h1 id="mission-title" tabindex="-1">${mission?.title ?? '집은 계속 바뀝니다'}</h1>
      </div>
      <p class="mission-goal">${mission?.goal ?? '새 관계가 생기면 가장 알맞은 자리를 다시 살펴보세요.'}</p>
    </section>`;
  }

  #dock(snapshot, controls, mission, complete) {
    const missionNumber = snapshot.state.currentMission;
    return `<aside class="action-dock" aria-label="현재 할 일">
      <div class="dock-number">${missionNumber <= 6 ? String(missionNumber).padStart(2, '0') : '✓'}</div>
      <p class="dock-kicker">오늘의 행동</p>
      ${controls}
      ${complete ? this.#successSummary(mission) : ''}
      <div class="dock-tools">
        <button type="button" data-action="undo" ${snapshot.journalSize === 0 ? 'disabled' : ''}>한 단계 되돌리기</button>
      </div>
    </aside>`;
  }

  #progress(state) {
    const items = this.#catalog.missions
      .map((mission) => {
        const done = state.completed.includes(mission.id);
        const current = state.currentMission === mission.id;
        return `<li class="${done ? 'is-done' : ''} ${current ? 'is-current' : ''}" ${current ? 'aria-current="step"' : ''}>
          <span class="progress-dot">${done ? '✓' : mission.id}</span><small>${done ? '완료' : `미션 ${mission.id}`}</small></li>`;
      })
      .join('');
    return `<nav class="mission-progress" aria-label="미션 진행"><ol>${items}</ol></nav>`;
  }

  #successSummary(mission) {
    return `<section class="success-summary"><p><span aria-hidden="true">✓</span> 미션 완료</p><strong>${mission.success}</strong>
      <button class="next-action" type="button" data-action="next">${mission.id === 6 ? '완료 기록 보기' : '다음 미션'}</button></section>`;
  }
}
