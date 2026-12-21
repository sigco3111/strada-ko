import {stageAt,sections} from './route.js'

// Each station gives the driver a short approach to the subject. World
// distance is always metres, including when the HUD displays miles.
export const lookouts=[
  [2226,'호숫가 마을','종탑과 석조 가옥을 지나 물가를 따라 달려 보세요.'],
  [2984,'섬 요새','고가교에서 왼쪽 물 건너편의 로카 델라이로네 요새를 찾아보세요.'],
  [4068,'숲속 폭포','오른쪽 나무 난간 너머로 폭포가 개울에 떨어집니다.'],
  [8180,'산 루카 광장','산 루카 구시가지의 교회와 분수 옆을 지납니다.'],
  [8708,'옛 항구','왼쪽의 배와 아치형 지붕이 있는 조선소를 바라보세요.'],
  [14068,'산악 고가교','숲을 벗어나 발 디 로카 계곡을 가로지르는 긴 다리로 나섭니다.'],
  [17168,'케이블카','눈 덮인 고개 위로 지나가는 케이블카를 볼 수 있습니다.'],
  [18160,'천문대','왼쪽 아연 돔 안에서 움직이는 망원경을 찾아보세요.'],
  [20813,'노을빛 고가도로','코스타 도로를 따라 높게 굽은 도로를 지나 해안으로 향합니다.'],
  [23910,'푼타 스텔라','불빛이 회전하는 등대 곁으로 마지막 커브를 돌아보세요.']
].map(([d,name,description])=>({d,name,description,section:sections[stageAt(d)].name}))
