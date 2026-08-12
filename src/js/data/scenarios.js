// @MX:NOTE 학습 화면은 아래 한국어 레이블만 사용하며 내부 action ID는 노출하지 않는다.
const catalog = {
  id: 'delivery-move',
  version: 1,
  houses: [
    { id: 'order', name: '주문 집', symbol: '⌂' },
    { id: 'delivery', name: '배달 집', symbol: '⌂' },
  ],
  functionParcel: {
    id: 'delivery-calculator',
    name: '배달 계산 상자',
    origin: 'order',
    target: 'delivery',
  },
  references: [
    { id: 'order-slip', name: '주문표', house: 'order', symbol: '▤' },
    { id: 'route-map', name: '배달 지도', house: 'delivery', symbol: '⌁' },
    { id: 'distance-ruler', name: '거리 자', house: 'delivery', symbol: '↔' },
    { id: 'rider-status', name: '기사 위치', house: 'delivery', symbol: '●' },
    { id: 'fee-stamp', name: '요금 도장', house: 'delivery', symbol: '◆' },
  ],
  dependencies: [
    {
      id: 'distance-ruler',
      name: '거리 자',
      symbol: '↔',
      shared: false,
      expected: 'together',
      hint: '이 상자만 매번 쓰는 전용 도구예요.',
    },
    {
      id: 'fee-stamp',
      name: '요금 도장',
      symbol: '◆',
      shared: false,
      expected: 'together',
      hint: '새 집에서도 상자 곁에 있어야 왕복이 줄어요.',
    },
    {
      id: 'address-book',
      name: '모두의 주소록',
      symbol: '▥',
      shared: true,
      expected: 'stay',
      hint: '다른 상자도 함께 쓰니 원래 자리에 두고 빌려 써요.',
    },
  ],
  requests: [
    {
      id: 'meal',
      name: '저녁 주문',
      symbol: '♨',
      result: { shape: 'round', value: 12, arrived: true },
    },
    {
      id: 'parcel',
      name: '소포 요청',
      symbol: '▣',
      result: { shape: 'square', value: 8, arrived: true },
    },
    {
      id: 'scheduled',
      name: '예약 배달',
      symbol: '◷',
      result: { shape: 'clock', value: 18, arrived: true },
    },
  ],
  missions: [
    {
      id: 1,
      eyebrow: '살펴보기',
      title: '수상한 이삿짐 찾기',
      goal: '상자를 눌러 어느 집 물건을 더 자주 쓰는지 확인해 보세요.',
      success: '옆집 연결이 네 배나 많아요. 이 상자는 새 집 후보입니다.',
    },
    {
      id: 2,
      eyebrow: '짐 가르기',
      title: '같이 갈 짐을 가려내기',
      goal: '전용 도구는 함께 옮기고, 모두가 쓰는 물건은 남겨 두세요.',
      success: '늘 붙어 쓰는 도구만 함께 묶었어요. 공유 물건은 모두가 계속 빌릴 수 있습니다.',
    },
    {
      id: 3,
      eyebrow: '먼저 복사',
      title: '새 집에 먼저 자리 만들기',
      goal: '원래 상자를 없애지 말고, 배달 집에 안전한 복사본을 놓으세요.',
      success: '새 집에 관련 물건이 모였고 원래 주소도 아직 안전하게 남아 있어요.',
    },
    {
      id: 4,
      eyebrow: '주소 전달',
      title: '옛 주소에 전달판 달기',
      goal: '옛 주소를 전달 전용으로 바꾸고 시험 우편을 보내 보세요.',
      success: '옛 주소로 온 우편이 새 집에 도착했어요. 아무 호출자도 길을 잃지 않았습니다.',
    },
    {
      id: 5,
      eyebrow: '동작 확인',
      title: '겉보기 결과 지키기',
      goal: '세 요청을 이사 전과 후에 보내 결과가 모두 같은지 확인하세요.',
      success: '세 요청의 모양, 수치, 도착 상태가 모두 같습니다.',
    },
    {
      id: 6,
      eyebrow: '상황 판단',
      title: '전달판을 남길까?',
      goal: '호출자가 아는 주소에 따라 전달판의 역할을 결정하세요.',
      success: '옛 주소를 아는 사람이 있으면 남기고, 모두 이사했다면 걷어낼 수 있어요.',
    },
  ],
};

function deepFreeze(value) {
  Object.freeze(value);
  for (const child of Object.values(value)) {
    if (child && typeof child === 'object' && !Object.isFrozen(child)) deepFreeze(child);
  }
  return value;
}

export const scenarioCatalog = deepFreeze(catalog);
