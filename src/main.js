import { AnimationClock } from './js/adapters/AnimationClock.js';
import { MediaPreference } from './js/adapters/MediaPreference.js';
import { PointerSession } from './js/adapters/PointerSession.js';
import { StorageAdapter } from './js/adapters/StorageAdapter.js';
import { MoveFunctionApp } from './js/app/MoveFunctionApp.js';
import { ProgressStore } from './js/app/ProgressStore.js';
import { scenarioCatalog } from './js/data/scenarios.js';
import { ActionJournal } from './js/domain/ActionJournal.js';
import { BehaviorOracle } from './js/domain/BehaviorOracle.js';
import { ConnectionGraph } from './js/domain/ConnectionGraph.js';
import { ForwardingRouter } from './js/domain/ForwardingRouter.js';
import { MissionEngine } from './js/domain/MissionEngine.js';
import { MoveBoard } from './js/domain/MoveBoard.js';
import { InteractionController } from './js/ui/InteractionController.js';
import { MissionScenes } from './js/ui/MissionScenes.js';
import { MotionDirector } from './js/ui/MotionDirector.js';
import { TutorialShell } from './js/ui/TutorialShell.js';
import { TutorialView } from './js/ui/TutorialView.js';

// @MX:ANCHOR 모든 주요 Class의 생성은 이 composition root에서만 수행한다. @MX:REASON 생성자 주입 경계를 한곳에서 검증하기 위함이다.
async function bootstrap() {
  const root = document.querySelector('#app');
  if (!root) throw new Error('App mount not found');

  const graph = new ConnectionGraph();
  const board = new MoveBoard(graph, scenarioCatalog);
  const router = new ForwardingRouter();
  const oracle = new BehaviorOracle();
  const journal = new ActionJournal();
  const engine = new MissionEngine({ catalog: scenarioCatalog, board, router, oracle, journal });

  const storage = new StorageAdapter(window.localStorage);
  const store = new ProgressStore(storage);
  const media = new MediaPreference(window.matchMedia('(prefers-reduced-motion: reduce)'));
  const clock = new AnimationClock(
    window.requestAnimationFrame.bind(window),
    window.cancelAnimationFrame.bind(window),
  );
  const pointer = new PointerSession();
  const scenes = new MissionScenes(scenarioCatalog);
  const shell = new TutorialShell(scenarioCatalog);
  const view = new TutorialView(root, scenes, shell);
  const motion = new MotionDirector({ root, mediaPreference: media, clock });
  const controller = new InteractionController({ engine, view, pointerSession: pointer });
  const app = new MoveFunctionApp({ store, engine, view, controller, motion });

  // @MX:NOTE 서로 독립적인 무상태 기반 모듈은 병렬 초기화하고, 상태 의존 lifecycle은 App이 순서대로 잇는다.
  await Promise.all([
    graph.init(),
    board.init(),
    router.init(),
    oracle.init(),
    journal.init(),
    storage.init(),
    clock.init(),
    pointer.init(),
    scenes.init(),
    shell.init(),
  ]);
  await app.init();
  await app.start();
  window.addEventListener('pagehide', () => void app.destroy(), { once: true });
}

bootstrap().catch((error) => {
  const root = document.querySelector('#app');
  if (root) root.textContent = '이삿짐 센터를 여는 중 문제가 생겼어요. 페이지를 새로고침해 주세요.';
  console.error('Move Function failed to start', error);
});
