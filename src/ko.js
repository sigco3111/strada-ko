const placeNames=new Map([
  ['Lago di Sera','라고 디 세라'],
  ['Bosco Verde','보스코 베르데'],
  ['San Luca','산 루카'],
  ['Val di Rocca','발 디 로카'],
  ['Passo delle Aquile','파소 델레 아퀼레'],
  ['Costa d’Oro','코스타 도로'],
  ['Punta Stella','푼타 스텔라']
])

// Keep the names on signs and in route data unchanged. The interface uses
// Korean names without changing simulation, storage or shareable identifiers.
export const placeName=name=>placeNames.get(name)??name

export const qualityLabels=['자동','낮음','보통','높음','매우 높음','최고']
export const difficultyLabels=['클럽','프로']
export const weatherLabels=['변화','비 온 뒤','비','맑음']
export const photoViewLabels=['후방 추적','사선','전면','운전석','조수석','스티어링 휠','센터 콘솔']
export const apertureLabels=['전체 초점','ƒ/2.8','ƒ/1.4']
export const photoFocusLabels=['차량','풍경']
export const cabinFocusLabels=['핸들','풍경','계기판','변속 레버']
export const engineLabels=['트윈 터보 수평대향 6기통','자연흡기 V10','터보 V6']
export const paintLabels=['티타늄','버밀리언','지알로','알파인','포슬린','미드나이트','리비에라','바롤로']
export const exteriorLabels=[
  ['기본','두 줄 스트라이프','타르가','트리콜로레'],
  ['유광','반무광','펄'],
  ['순정','실버','브론즈','그래파이트']
]

export const drivingAssist=mode=>mode==='sport'?'스포츠':'투어'
export const trialTarget=label=>label==='PB'?'내 기록':'기준 차량'

const wheelNames=['왼쪽 앞','오른쪽 앞','왼쪽 뒤','오른쪽 뒤']
export const tyreNote=(count,index,low)=>count>1?`타이어 ${count}개 파열`:
  count===1?`${wheelNames[index]} 타이어 파열`:low>=0?`${wheelNames[low]} 타이어 공기압 저하`:''

const sectorLabels={'Best run':'최고 기록',Pace:'기준 차량','Top speed':'최고 속도'}
export const sectorLabel=name=>sectorLabels[name]??name
