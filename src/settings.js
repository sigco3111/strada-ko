import {icon} from './icons.js'
import {clamp} from './route.js'

export const touchLabels={
  steering:['슬라이드','방향 버튼'],
  reach:['짧게','보통','길게'],
  controlSize:['작게','보통','크게'],
  contrast:['낮게','보통','높게']
}
export const groups=[
  ['화면',[
    ['quality','그래픽 품질','품질을 높이면 더 멀리 있는 나무, 바위, 도로 시설도 표시합니다.'],
    ['dynamic','가변 해상도','주행 중 화면이 부드럽게 움직이도록 해상도를 자동으로 조절합니다.'],
    ['frameLimit','최대 프레임','화면 주사율을 선택하면 모니터의 주사율에 맞춥니다.'],
    ['motion','모션 블러','빠른 속도에서 도로와 풍경에 흐림 효과를 넣습니다.'],
    ['fps','FPS 표시','화면 모서리에 평균 프레임을 표시합니다.'],
    ['fullscreen','전체 화면','브라우저에서 지원하면 화면을 가득 채웁니다.']
  ]],
  ['주행',[
    ['assist','조향 보조','투어는 주행 라인 유지를 돕습니다. 스포츠에서는 뒷바퀴가 더 쉽게 미끄러집니다.'],
    ['gearbox','변속기','패들로 직접 변속하거나 자동 변속을 사용합니다.'],
    ['traffic','일반 차량','자유 주행에서 같은 방향과 반대 방향의 일반 차량을 표시합니다.'],
    ['rival','타임 트라이얼 비교 차량','내 최고 기록 고스트나 기준 차량을 따라 달립니다.'],
    ['cinematic','충돌 연출','큰 충돌이 일어나면 짧게 느린 화면으로 보여 줍니다.'],
    ['vibration','게임패드 진동','지원하는 게임패드에서 조향 부하와 충돌을 진동으로 느낄 수 있습니다.']
  ]],
  ['시점·표시',[
    ['camera','시점','카메라 위치를 고릅니다. 주행 중 C 키로도 바꿀 수 있습니다.'],
    ['hands','운전자 손','운전석 시점에서 장갑을 낀 운전자의 손을 표시합니다.'],
    ['sky','조명','경로에 따라 변화를 선택하면 진행 구간에 맞춰 태양의 위치가 바뀝니다.'],
    ['weather','날씨','비는 시야와 도로 온도, 타이어 접지력에 영향을 줍니다.'],
    ['layout','계기 표시','간결하게를 선택하면 경로 지도와 회전계가 사라집니다.'],
    ['imperial','속도·거리 단위','마일·mph 또는 킬로미터·km/h를 사용합니다.']
  ]],
  ['오디오',[
    ['muted','소리','모든 소리를 끄거나 켭니다.'],
    ['sfx','엔진·주행음','엔진, 주변 차량, 날씨, 충돌 소리의 크기를 조절합니다.'],
    ['music','음악','차량에서 재생하는 음악의 크기를 조절합니다.'],
    ['track','곡','주행 중 N 키를 누르면 곡이 바뀝니다.']
  ]],
  ['터치',[
    ['steering','조향 방식','핸들을 밀어 세밀하게 조절하거나 좌우 버튼을 누릅니다.'],
    ['reach','핸들 이동 범위','짧게를 선택하면 손가락을 조금만 움직여도 핸들이 끝까지 돌아갑니다.'],
    ['leftPedals','페달 위치','조향 버튼과 페달을 좌우로 바꿉니다.'],
    ['controlSize','버튼 크기','누르기 편한 터치 버튼 크기를 선택합니다.'],
    ['contrast','버튼 대비','도로 화면 위에 표시되는 조작 버튼의 대비를 조절합니다.']
  ]]
]
export function lockReason(app,key){
  const s=app.state,event=s.racing||s.competing
  if(s.pair&&['weather','sky'].includes(key))return '호스트가 설정'
  if(s.pair&&['traffic','rival','cinematic'].includes(key))return '비공개 주행'
  if(event&&['traffic','cinematic'].includes(key)||s.competing&&key==='rival')return s.racing?'기록 도전 중 꺼짐':'경주 중 꺼짐'
  if(key==='cinematic'&&app.reducedMotion.matches)return '동작 줄이기 적용 중'
  if(key==='reach'&&app.prefs.steering===1)return '슬라이드 방식 전용'
  if(key==='fullscreen'&&document.fullscreenEnabled===false)return '사용할 수 없음'
  return ''
}
export function preferenceRows(app,labels,group){
  const p=app.prefs
  const tabs='<div class="settingTabs" role="group" aria-label="설정 항목">'+
    groups.map(([title],i)=>'<button data-action="tab-'+i+'" aria-pressed="'+(i===group)+'">'+title+'</button>').join('')+'</div>'
  const items=groups[group][1].map(([key,title,help])=>{
    const action='set-'+key
    const blocked=lockReason(app,key)
    let control,extra=''
    if(blocked)control='<span class="disabledReason">'+blocked+'</span>'
    else if(key==='sfx'||key==='music'){
      const percent=Math.round(100*p[key])
      return '<label class="row soundLevel" data-action="'+action+'"><span>'+title+'</span><input aria-label="'+title+'" type="range" min="0" max="100" step="1" value="'+percent+'" style="--volume:'+percent+'%"><output>'+percent+'%</output></label>'
    }else if(key in labels||key==='imperial'||key==='leftPedals'){
      const value=key==='imperial'?p.imperial?'mph':'km/h':key==='leftPedals'?p.leftPedals?'왼쪽':'오른쪽':labels[key][p[key]]
      control='<span class="end options">'+icon('minus',18)+'<b>'+value+'</b>'+icon('plus',18)+'</span>'
    }else{
      const on=key==='muted'?!p.muted:key==='fullscreen'?!!document.fullscreenElement:!!p[key]
      control='<span class="switch" aria-hidden="true"></span>'
      extra=' role="switch" aria-checked="'+on+'"'
    }
    return '<button class="row" data-action="'+action+'"'+extra+(blocked?' aria-disabled="true"':'')+'><span>'+title+'</span>'+control+'</button>'
  })
  return tabs+'<nav class="setList" aria-label="'+groups[group][0]+'">'+items.join('')+'</nav><p class="optionHelp"></p>'
}
export function adjustVolume(menu,target,commit){
  const row=target.closest('.soundLevel')
  if(!row)return
  const app=menu.app,name=row.dataset.action.slice(4)
  const value=clamp(Math.round(Number(target.value)),0,100)
  target.style.setProperty('--volume',value+'%')
  row.querySelector('output').textContent=value+'%'
  app.prefs[name]=value/100
  app.prefs.muted=false
  menu.root.querySelector('[data-action="set-muted"]')?.setAttribute('aria-checked','true')
  app.audio.apply()
  if(commit){
    app.hud.updatePrefs(app.prefs)
    app.save()
  }
}
