import {groups,preferenceRows,touchLabels,adjustVolume,lockReason} from './settings.js'
import {raceTable,raceResult} from './classification.js'
import {icon,brand} from './icons.js'
import {apertures,focusLabels,cabinFocus} from './lens.js'
import {interiorFirst,limitView,photoCount,photoView} from './photo-views.js'
import {OrbitGesture} from './orbit.js'
import {lookouts} from './lookouts.js'
import {sections,LENGTH,STAGE,bridges,tunnels,altitude,clamp,timeStr,finishName} from './route.js'
import {lineup,colours} from './motor.js'
import {designOptions,designFor,raceNumbers} from './livery.js'
import {placeName,qualityLabels,difficultyLabels,weatherLabels,photoViewLabels,apertureLabels,photoFocusLabels,cabinFocusLabels,engineLabels,paintLabels,exteriorLabels} from './ko.js'
import {tracks} from './audio.js'
const $=id=>document.getElementById(id)
const row=(id,label,pic,right='')=>'<button class="row" data-action="'+id+'">'+(pic?.startsWith('#')?'<span class="ordinal">'+pic.slice(1)+'</span>':pic?icon(pic):'')+'<span>'+label+'</span>'+(right?'<span class="end">'+right+'</span>':'')+'</button>'
const adjust=(id,label,right,pic)=>row(id,label,pic,icon('left',14)+right+icon('arrow',14))
const hints=(...list)=>'<div class="hints">'+list.map(([id,label,key])=>'<button data-action="'+id+'"><kbd>'+key+'</kbd>'+label+'</button>').join('')+'</div>'
const stats=list=>'<div class="dataRows">'+list.map(([label,val])=>'<div><span>'+label+'</span><b>'+val+'</b></div>').join('')+'</div>'
const labels={
  ...touchLabels,
  layout:['전체','간결하게'],difficulty:difficultyLabels,
  quality:qualityLabels,frameLimit:['60 FPS','30 FPS','화면 주사율'],
  sky:['경로에 따라 변화','오후','일몰'],weather:weatherLabels,
  camera:['후방 추적','넓은 후방','보닛','범퍼','운전석'],
  track:tracks,assist:['투어','스포츠'],gearbox:['자동','패들 변속'],rival:['자동','기준 차량','끔']
}
function drawRoute(s,imperial,bookmark){
  const c=$('routeMap').getContext('2d')
  const W=932,H=224
  c.clearRect(0,0,W,H)
  const points=[]
  for(let i=0;i<=480;i++){
    const d=i*50
    points.push([23+i/480*(W-46),156-.343*altitude(d)])
  }
  c.save()
  c.lineWidth=1.5
  c.strokeStyle='#ffffff21'
  for(let i=0;i<5;i++){
    c.beginPath();c.moveTo(0,40*i+26);c.lineTo(W,40*i+26);c.stroke()
  }
  c.beginPath()
  c.moveTo(23,182)
  points.forEach(([x,y])=>c.lineTo(x,y))
  c.lineTo(W-23,182);c.closePath()
  const g=c.createLinearGradient(0,31,0,H)
  g.addColorStop(0,'#ffb51256');g.addColorStop(1,'#ffb51202');c.fillStyle=g;c.fill()
  // Bars beneath the longitudinal elevation profile share the portal
  // and abutment stations of the actual road meshes.
  for(const [list,tint] of [[bridges,'#84d5eaad'],[tunnels,'#dadfda7a']]){
    c.fillStyle=tint
    for(const [a,b] of list)c.fillRect(23+a*(W-46)/LENGTH,171,(b-a)*(W-46)/LENGTH,6)
  }
  c.lineJoin='round'
  c.lineWidth=5.1
  const p=Math.round(480*s.d/LENGTH)
  for(const [color,arr] of [['#fff9',points],['#ffb512',points.slice(0,p+1)]]){
    c.strokeStyle=color;c.beginPath();arr.forEach(([x,y])=>c.lineTo(x,y));c.stroke()
  }
  for(let j=0;j<=6;j++){
    const [x,y]=points[j*80]
    c.fillStyle=j*80<=p?'#ffb512':'#eee';c.beginPath();c.arc(x,y,7,0,Math.PI*2);c.fill()
    c.font='21px Bahnschrift,Arial';c.textAlign='center';c.fillText(imperial?(4*j*.621371).toFixed(j===0?0:1):String(4*j),x,214)
  }
  if(bookmark){
    const [x,y]=points[Math.round(480*bookmark/LENGTH)]
    c.strokeStyle='#81f3e7';c.lineWidth=4
    c.beginPath();c.moveTo(x,y-12);c.lineTo(x+12,y);c.lineTo(x,y+12);c.lineTo(x-12,y);c.closePath();c.stroke()
  }
  const [x,y]=points[p]
  c.strokeStyle='#ffd854';c.lineWidth=4;c.beginPath();c.arc(x,y,12,0,Math.PI*2);c.stroke()
  c.fillStyle='#ffb512';c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fill()
  c.restore()
}
export class Menu {
  constructor(app){
    this.app=app
    this.root=$('overlay')
    this.index=0;this.page='';this.history=[];this.group=0
    this.root.addEventListener('input',e=>adjustVolume(this,e.target,false))
    this.root.addEventListener('change',e=>adjustVolume(this,e.target,true))
    this.root.addEventListener('keydown',e=>{
      // The global bindings ignore inputs so arrow keys operate the slider.
      if(e.target.type==='range'&&e.key==='Escape'){
        e.preventDefault()
        e.stopPropagation()
        this.act('back')
      }
    })
    this.root.addEventListener('focusin',e=>{
      const row=e.target.closest('.row')
      if(row&&this.items?.includes(row))this.highlight(this.items.indexOf(row),false)
    })
    this.root.addEventListener('pointerover',e=>{
      const b=e.target.closest('.row')
      if(b&&e.pointerType!=='touch'&&this.items.includes(b))this.highlight(this.items.indexOf(b),false,false)
    })
    this.root.addEventListener('click',e=>{
      const button=e.target.closest('button[data-action]')
      if(button&&!button.disabled&&button.getAttribute('aria-disabled')!=='true'){
        const {action}=button.dataset
        const end=button.querySelector('.end')
        const less=end?.firstElementChild?.contains(e.target)
        if(this.items?.includes(button))this.index=this.items.indexOf(button)
        this.act(action,less?-1:1)
        button.blur()
      }
    })
    this.gesture=new OrbitGesture()
    const canDrag=()=>['photo','garage','workshop'].includes(this.page)&&!this.app.saving
    this.root.addEventListener('pointerdown',e=>{
      if(!canDrag()||e.target.closest('button,.panel,.hints'))return
      if(!this.gesture.start(e.pointerId,e.clientX,e.clientY))return
      this.root.setPointerCapture(e.pointerId)
      this.root.classList.add('dragging')
    })
    this.root.addEventListener('pointermove',e=>{
      if(canDrag()&&this.gesture.move(this.orbit,e.pointerId,e.clientX,e.clientY))this.app.invalidate()
    })
    const release=e=>{
      if(this.gesture.end(e.pointerId))this.root.classList.remove('dragging')
    }
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])this.root.addEventListener(ev,release)
    this.root.addEventListener('wheel',e=>{
      if(!canDrag()||e.target.closest('.panel,.hints'))return
      e.preventDefault()
      this.zoom(e.deltaY*.034)
    },{passive:false})
  }
  zoom(step){
    if(this.app.saving)return
    this.orbit.fov=clamp(this.orbit.fov+step,18,72)
    this.app.invalidate()
  }
  show(page,select=0){
    this.app.clearInput()
    this.app.audio.paused(true)
    this.gesture.clear()
    this.page=page
    this.index=select
    this.root.hidden=false
    $('hud').hidden=true
    const narrow=['pause','photo'].includes(page)
    this.root.className=page+(narrow?'':' wide')
    if(page==='photo'){
      this.photoIndex=this.app.prefs.camera===4?interiorFirst:0
      this.orbit=photoView(this.photoIndex,this.app.state.carId)
    }else if(page==='garage'||page==='workshop'){
      if(!this.orbit?.garage)this.orbit={azimuth:.759,pitch:.205,radius:7.78,height:.66,fov:37,shift:.193,garage:true}
    }else if(page==='finish'){
      this.orbit={azimuth:-.412,pitch:.176,radius:5.72,height:1.04,fov:46,shift:.186,finish:true}
    }else this.orbit={azimuth:.137,pitch:.246,radius:5.89,height:.966,fov:43,shift:.194}
    this.build()
    this.app.invalidate()
  }
  go(page,select=0){
    this.history.push([this.page,this.index])
    this.show(page,select)
  }
  back(){
    if(!this.page)return
    if(this.page==='lobby')this.app.duo.closeWaiting()
    if(this.page==='duoFinish'){this.app.duo.disconnect();return}
    if(this.history.length){
      const [p,i]=this.history.pop()
      this.show(p,i)
    }else if(this.page==='finish')this.app.restart()
    else this.close()
  }
  close(){
    this.page=''
    this.history=[]
    this.root.hidden=true
    this.root.replaceChildren()
    this.app.clearInput()
    this.app.audio.paused(false)
    $('hud').hidden=this.app.hideHud
    this.app.invalidate()
  }
  build(){
    const {state:s,prefs:p}=this.app
    const event=s.racing||s.competing
    const labelsMap={lobby:'비공개 주행',duoFinish:'푼타 스텔라',exitPair:'주행을 끝낼까요?',pause:'일시 정지',race:'로드 레이스',standings:'순위표',endRace:'레이스 나가기',settings:'설정',garage:'차고',workshop:'외장 꾸미기',controls:'조작법',route:'주행 경로',lookouts:'명소에서 출발',viewpoint:'출발 지점 이동',trial:'타임 트라이얼',finish:'도착',splits:'구간 기록',restart:'처음부터 다시',endTrial:'타임 트라이얼 나가기',travel:'출발 지점 이동',bookmark:'이어서 주행'}
    const km=km=>(km*(p.imperial?.621371:1)).toFixed(1)+(p.imperial?' mi':' km')
    const car=lineup[s.carId]
    const mark=this.app.journey.option(s)
    const bookmark=mark?row('bookmark','저장된 주행','pin',km(mark/1000)):''
    const times=s.sectorTimes.length?row('splits','구간 기록','flag'):''
    const normalHints=hints(['resume','출발','W'],['select','선택','Enter'],['back','뒤로','Esc'])
    const backHint=hints(['select','선택','Enter'],['back','뒤로','Esc'])
    let body='',footer=normalHints
    if(this.page==='pause'){
      const challenge=s.competing?row('standings','순위표','chequers',s.race.place+' / '+s.race.total)+row('endRace','레이스 나가기','road'):
        (s.racing?'':row('race','로드 레이스','chequers'))+row('trial',s.racing?'타임 트라이얼 나가기':'타임 트라이얼','timer')
      body='<nav>'+row('resume','주행 재개','resume')+(event&&s.started?'':row('garage','차량 변경','car'))+
        (!event&&this.app.duo.online?row('lobby','비공개 주행','duo'):'')+bookmark+row('route','경로 지도','pin')+challenge+times+
        row('photo','사진 모드','photo')+row('settings','설정','tune')+row('controls','조작법','controls')+row('restart','처음부터 다시','restart')+'</nav>'
      if(s.pair){
        const t=s.pair.peer
        body='<nav>'+row('resume','주행 재개','resume')+
          (t.active?row('duo-regroup','동료 곁으로 이동','duo'): '')+
          row('photo','사진 모드','photo')+row('settings','설정','tune')+row('controls','조작법','controls')+
          row('exitPair','비공개 주행 종료','close')+'</nav>'
      }
      footer=hints(['select','선택','Enter'],['resume','주행 재개','Esc'])
      if(matchMedia('(pointer:coarse)').matches){
        const shortcuts=[['repairDrive','수리','R']]
        if(!event)shortcuts.unshift(['pilotDrive',s.autopilot?'정속 주행 해제':'정속 주행','V'])
        footer=hints(...shortcuts)
      }
    }
    if(this.page==='lobby'){
      body=this.app.duo.markup(adjust)
      footer=this.app.duo.waiting?(!this.app.duo.busy?'':hints(['back','취소','Esc'])):hints(['back','뒤로','Esc'])
    }
    if(this.page==='duoFinish'||this.page==='exitPair'){
      const done=this.page==='duoFinish'
      body='<div class="stack"><p class="driveNote">'+(done?'등대에 도착했습니다. 동료가 도착할 때까지 기다리거나 두 사람의 주행을 모두 종료할 수 있습니다.':'두 사람 모두 혼자 주행으로 돌아갑니다.')+'</p>'+
        (done?'':row('resume','계속 주행','resume'))+row('duo-leave','두 사람 모두 종료','close')+'</div>'
      footer=done?'':backHint
    }
    if(this.page==='controls'){
      const keys=[['가속',['W','↑']],['제동 / 후진',['S','↓']],['조향',['A','D','←','→']],['핸드브레이크',['Space']],['기어 내리기 / 올리기',['Z','X']],['차량 복구 및 수리',['R']],['시점',['C']],['왼쪽 / 오른쪽 보기',['Q','E']],['뒤 보기',['B']],['정속 주행',['V']],['사진 모드',['P']],['계기 표시 전환',['H']],['소리 전환 / 다음 곡',['M','N']],['전체 화면',['F']],['일시 정지',['Esc']]]
      body='<div class="stack">'+stats(keys.map(([name,keys])=>[name,keys.map(v=>'<kbd>'+v+'</kbd>').join('')]))+'<div class="detail">게임패드 · 왼쪽 스틱으로 조향하고 트리거로 가속과 제동을 합니다. 오른쪽 스틱으로 둘러보고 아래로 당기면 뒤를 봅니다. 패들 변속에서는 LB/RB로 기어를 바꿉니다. A는 핸드브레이크, Y는 시점 변경, X는 차량 복구, Menu는 일시 정지입니다. 사진 모드에서는 C로 외부 시점 3종과 실내 시점 4종을 바꿉니다. F/G 또는 LB/RB로 조리개와 초점을 조절합니다.</div></div>'
      if(matchMedia('(pointer:coarse)').matches){
        const sliding=p.steering===0
        body='<div class="stack touchGuide">'+
          [['steer','조향',sliding?'핸들을 좌우로 밀어 방향을 조절하세요. 손을 떼면 중앙으로 돌아옵니다.':'양쪽 버튼 중 하나를 누르세요. 손을 뗄 필요 없이 반대쪽 버튼으로 밀어 방향을 바꿀 수 있습니다.'],
          ['brake','페달','긴 페달은 가속, 넓은 페달은 제동입니다. 정차 상태에서 브레이크를 누르고 있으면 후진합니다. 손가락을 아래로 내려 페달 입력을 줄일 수 있습니다.'],
          ['rear','시점','뷰파인더 버튼으로 시점을 바꿉니다. 거울 버튼을 누르고 있으면 뒤를 봅니다.'],
          ['tune','꾸미기','설정의 터치 탭에서 페달 위치, 조향 방식, 버튼 크기를 바꿀 수 있습니다.'],
          ['restart','수리','손상 경고를 누르면 차량을 수리합니다. 일시 정지 메뉴에서도 수리할 수 있습니다.']].map(([pic,title,desc])=>
            '<div>'+icon(pic)+'<div><b>'+title+'</b><p>'+desc+'</p></div></div>').join('')+'</div>'
      }
      footer=hints(['back','뒤로','Esc'])
    }
    if(this.page==='settings'){
      body=preferenceRows(this.app,labels,this.group)
      footer=hints(['nextTab','탭 전환','Q / E'],['decrease','이전 값','←'],['increase','다음 값','→'],['back','뒤로','Esc'])
    }
    if(this.page==='garage'){
      const paint=p.paints[s.carId]
      body='<div class="stack"><div class="kicker">Verona &nbsp; / &nbsp; '+car.year+'</div><div class="subhead">'+car.name+'</div><div class="detail">'+engineLabels[s.carId]+'</div>'+
       stats([['출력',car.power+' hp'],['공차 중량',car.weight.toLocaleString('ko-KR')+' kg'],['최고 속도',Math.round(car.speed*(p.imperial?.621371:1))+(p.imperial?' mph':' km/h')]])+
       '<div class="kicker">'+paintLabels[paint]+'</div><div class="swatches">'+colours.map(([,hex],i)=>'<button data-action="paint-'+i+'" aria-label="'+paintLabels[i]+'" title="'+paintLabels[i]+'" class="swatch '+(i===paint?'on':'')+'" style="--color:'+hex+'"></button>').join('')+'</div>'+
       lineup.map((v,i)=>row('car-'+i,v.name,'#0'+(i+1),s.carId===i?icon('check'):'')).join('')+
       row('workshop','꾸미기','tune',icon('arrow',15))+'</div>'
      footer=hints(['decrease','도장 색상','←'],['increase','도장 색상','→'],['front','회전','C'],['back','완료','Esc'])
    }
    if(this.page==='workshop'){
      const paint=p.paints[s.carId]
      const order=p.designs[s.carId]
      body='<div class="stack"><div class="kicker">Verona &nbsp; / &nbsp; '+car.name+'</div><div class="subhead">'+paintLabels[paint]+(order[0]===2?' &nbsp; Nº '+raceNumbers[s.carId]:'')+'</div>'+
        '<div class="swatches">'+colours.map(([,hex],i)=>'<button data-action="paint-'+i+'" aria-label="'+paintLabels[i]+'" title="'+paintLabels[i]+'" class="swatch '+(i===paint?'on':'')+'" style="--color:'+hex+'"></button>').join('')+'</div>'+
        adjust('repaint','색상',paintLabels[paint])+
        exteriorLabels.map((choices,i)=>adjust('order-'+i,['차체 무늬','도장 마감','휠'][i],choices[order[i]])).join('')+
        row('factory','기본 외장으로 복원','restart')+'</div>'
      footer=hints(['decrease','이전','←'],['increase','다음','→'],['front','회전','C'],['back','완료','Esc'])
    }
    if(this.page==='route'){
      body='<div class="stack"><div class="kicker">파소 세라 &nbsp; / &nbsp; '+km(24)+'</div><canvas id="routeMap" width="932" height="224" aria-label="24 km 경로의 고도와 현재 위치"></canvas>'+bookmark+
       (event?'':row('lookouts','명소에서 출발','view',icon('arrow',15)))+
       sections.map((v,i)=>row('sector-'+i,placeName(v.name),'#0'+(i+1),km(i*4))).join('')+
       '<p class="detail">'+(event?'다른 구간에서 출발하려면 진행 중인 경기를 끝내거나 나가세요.':'원하는 구간을 선택해 그곳에서 주행을 시작하세요.')+'</p></div>'
      footer=backHint
    }
    if(this.page==='lookouts'){
      body='<div class="stack"><div class="kicker">파소 세라 &nbsp; / &nbsp; '+km(24)+'</div>'+
        lookouts.map(({d,name},i)=>row('site-'+i,name,'#'+String(i+1).padStart(2,'0'),km(d/1000))).join('')+'</div>'
      footer=backHint
    }
    if(this.page==='viewpoint'){
      const site=lookouts[this.site]
      body='<div class="stack"><div class="kicker">'+placeName(site.section)+' &nbsp; / &nbsp; '+km(site.d/1000)+'</div><div class="subhead">'+site.name+'</div>'+
        '<div class="detail">'+site.description+'</div><br>'+row('siteNow','주행 시작','resume')+row('back','뒤로','left')+'</div>'
      footer=backHint
    }
    if(this.page==='race'){
      body='<div class="stack"><div class="kicker">파소 세라 &nbsp; / &nbsp; '+km(24)+'</div><div class="subhead">'+placeName(finishName)+'까지 6대가 경주</div>'+
        '<div class="detail">가속하면 경주가 시작됩니다. 결승선을 먼저 넘은 차량이 우승합니다. 젖은 노면에서 제동할 때와 터널 속 느린 차량을 지날 때 주의하세요.</div>'+
        raceTable(s,p)+row('raceNow','레이스 시작','chequers')+adjust('set-difficulty','난이도',difficultyLabels[p.difficulty])+row('back','뒤로','left')+'</div>'
      footer=backHint
    }
    if(this.page==='standings'){
      body='<div class="stack"><div class="kicker">'+difficultyLabels[s.race.difficulty]+' &nbsp; / &nbsp; '+km(24)+'</div><div class="subhead">'+(s.finished?raceResult(s):timeStr(s.timing))+'</div>'+
        raceTable(s,p)+row('back','뒤로','left')+'</div>'
      footer=backHint
    }
    if(['restart','trial','endTrial','endRace','travel','bookmark'].includes(this.page)){
      const message={
        restart:['출발점으로 돌아가기','도로의 출발점부터 새로 주행합니다.','처음부터 다시','restartNow'],
        trial:['하나의 도로, 여섯 구간',placeName(finishName)+'까지 '+km(24)+'를 달려 기록에 도전합니다. 일반 차량과 정속 주행은 끕니다. 충돌하거나 차량을 복구하면 시간이 더해집니다. 가속하는 순간부터 시간을 잽니다.','타임 트라이얼 시작','trialNow'],
        endRace:['자유 주행으로 전환','레이스를 끝내고 수리된 차량으로 이곳에서 주행을 계속합니다.','레이스 나가기','endRaceNow'],
        endTrial:['자유 주행으로 전환','기록 도전을 끝내고 이곳에서 주행을 계속합니다.','타임 트라이얼 나가기','endTrialNow'],
        bookmark:[placeName(sections[Math.floor(mark/STAGE)].name),km(mark/1000)+' 지점에서 '+car.name+' 차량으로 이어 달립니다. 수리 및 정차된 상태에서 출발합니다.','이어서 주행','bookmarkNow'],
        travel:[placeName(sections[this.choice||0].name),'현재 차량과 도장 색상으로 이곳에서 새로 출발합니다.','주행 시작','travelNow']
      }[this.page]
      const line=this.app.trial.target(p.rival)
      const rival=line===this.app.trial.best&&line?'최고 기록 고스트':line?(p.rival===0?'자동':'기준 차량'):'끔'
      body='<div class="stack"><div class="subhead">'+message[0]+'</div><div class="detail">'+message[1]+'</div>'+
        (this.page==='trial'?stats([['개인 최고 기록',p.best?timeStr(p.best):'—']]):'<br>')+
        row(message[3],message[2],'resume')+(this.page==='trial'?adjust('set-rival','비교 차량',rival+(line?' · '+timeStr(line.duration):'')):'')+row('back','뒤로','left')+'</div>'
      footer=backHint
    }
    if(this.page==='splits'){
      body='<div class="stack"><div class="kicker">'+(s.competing?'로드 레이스':s.racing?'타임 트라이얼':'자유 주행')+' &nbsp; / &nbsp; '+car.name+'</div>'+
        this.app.sectors.table(s,this.app.trial,p)+row('back','뒤로','left')+'</div>'
      footer=backHint
    }
    if(this.page==='finish'&&s.competing){
      const h=s.race.place===1?'우승':s.race.total+'대 중 '+s.race.place+'위'
      labelsMap.finish=h
      body='<div class="stack"><div class="kicker">'+difficultyLabels[s.race.difficulty]+' &nbsp; / &nbsp; '+placeName(finishName)+' &nbsp; / &nbsp; '+km(24)+'</div>'+
        '<div class="subhead">'+timeStr(s.timing)+(s.race.place>1?' &nbsp; <small>+'+s.race.leaderGapTime.toFixed(3)+' s</small>':'')+'</div>'+
        raceTable(s,p)+row('restartNow','다시 경주','restart')+times+row('freeNow','자유 주행','road')+row('photo','사진 모드','photo')+'</div>'
      footer=hints(['select','선택','Enter'])
    }else if(this.page==='finish'){
      body='<div class="stack"><div class="kicker">'+(s.racing?(this.app.record?'개인 최고 기록 경신':'타임 트라이얼'):'주행 완료')+'</div><div class="subhead">'+placeName(finishName)+'</div>'+
        stats([['거리',km((LENGTH-s.entry)/1000)],['시간',timeStr(s.timing)],['최고 속도',Math.round(s.peak*(p.imperial?.621371:1))+(p.imperial?' mph':' km/h')],s.racing?['시간 페널티','+'+s.penalty+' s']:['추월 횟수',String(s.passes)]])+
        row('restartNow',s.racing?'다시 도전':'다시 주행','restart')+times+(s.racing?row('freeNow','자유 주행','road'):row('trialNow','타임 트라이얼','timer'))+row('photo','사진 모드','photo')+(s.racing?'':row('route','경로 지도','pin'))+'</div>'
      footer=hints(['select','선택','Enter'])
    }
    if(this.page==='photo'){
      const seated=!!this.orbit.seat
      const title=photoViewLabels[this.photoIndex]+(seated?' · 드래그로 둘러보기':' · 드래그로 회전')
      const focus=seated?cabinFocusLabels:photoFocusLabels
      this.root.innerHTML='<div class="tip">'+title+' &nbsp; · &nbsp; 휠 또는 두 손가락으로 확대·축소</div>'+
        '<div class="focusRing"><button data-action="aperture" aria-label="조리개" title="조리개 (F)">'+icon('iris',18)+apertureLabels[this.orbit.aperture]+'</button>'+
        (this.orbit.aperture?'<button data-action="focus" aria-label="초점 거리" title="초점 거리 (G)">'+icon('view',17)+focus[this.orbit.focus]+'</button>':'')+'</div><div class="hints">'+
        ['front','set-sky','download','back'].map((a,i)=>'<button data-action="'+a+'">'+icon(['view','sun','save','close'][i])+' '+['시점','조명','사진 저장','나가기'][i]+'</button>').join('')+'</div>'
    }else{
      const meta=car.name+'<i></i><span class="dim">'+km(s.d/1000)+'</span>'
      this.root.innerHTML='<div class="panel">'+brand+'<h1>'+labelsMap[this.page]+'</h1>'+body+'</div><div class="breadcrumb">'+meta+'</div>'+footer
    }
    if(this.page==='lobby')this.app.duo.bind()
    if(this.page==='route')drawRoute(s,p.imperial,mark)
    this.items=Array.from(this.root.querySelectorAll('.row'))
    // Keep headings visible on short screens when opening a page. Otherwise
    // scrolling the first action into view skips the brief above a race grid.
    this.highlight(this.index,false,this.index!==0)
  }
  highlight(i,notify=true,scroll=true){
    if(!this.items?.length)return
    const len=this.items.length
    i=(i+len)%len
    if(i!==this.index&&notify)this.app.audio.cue('tap')
    this.index=i
    this.items.forEach((b,k)=>b.classList.toggle('selected',k===i))
    if(this.page==='settings'){
      const [, ,help]=groups[this.group][1][i]
      const text=this.root.querySelector('.optionHelp')
      if(text)text.textContent=help
    }
    if(scroll&&this.page!=='splits')this.items[i].scrollIntoView({block:'nearest'})
  }
  move(step){
    if(this.page==='photo'){
      if(this.app.saving)return
      this.orbit.pitch+=step*.055
      if(this.orbit.seat)limitView(this.orbit)
      else this.orbit.pitch=clamp(this.orbit.pitch,.034,1.36)
      this.app.invalidate()
    }else if(!this.items?.length||this.page==='splits'){
      const box=this.root.querySelector('.stack')
      if(box)box.scrollTop+=step*64
    }else this.highlight(this.index+step)
  }
  key(code){
    if(this.page==='settings'&&(code==='KeyQ'||code==='KeyE')){
      this.act('tab-'+((this.group+groups.length+(code==='KeyQ'?-1:1))%groups.length))
      return
    }
    if(code==='Escape'||code==='KeyP'&&this.page==='photo'){this.act('back');return}
    if(this.page==='photo'&&(code==='KeyF'||code==='KeyG')){
      this.act(code==='KeyF'?'aperture':'focus');return
    }
    if(code==='KeyC'&&['photo','garage','workshop'].includes(this.page)){this.act('front');return}
    if(code==='KeyW'&&this.page==='pause'){this.act('resume');return}
    if(code==='ArrowDown'||code==='KeyS')this.move(1)
    if(code==='ArrowUp'||code==='KeyW')this.move(-1)
    if(code==='ArrowLeft'||code==='KeyA')this.act('decrease')
    if(code==='ArrowRight'||code==='KeyD')this.act('increase')
    if(code==='Enter'||code==='Space')this.act(this.page==='photo'?'download':'select')
    if(this.page==='photo'&&(code==='Equal'||code==='NumpadAdd'))this.zoom(-2)
    if(this.page==='photo'&&(code==='Minus'||code==='NumpadSubtract'))this.zoom(2)
  }
  async act(name,step=1){
    const app=this.app,p=app.prefs,s=app.state
    const event=s.racing||s.competing
    if(this.busy||this.page==='photo'&&app.saving&&name!=='back'&&name!=='resume')return
    if(this.page==='settings'&&name==='nextTab')name='tab-'+((this.group+1)%groups.length)
    if(this.page==='settings'&&name.startsWith('tab-')){
      const index=Number(name.slice(4))
      if(groups[index]){
        this.group=index;this.index=0;this.build();app.audio.cue('tap')
      }
      return
    }
    if(name.startsWith('duo-')){
      app.audio.cue('tap')
      await app.duo.act(name.slice(4),step)
      return
    }
    if(name==='lobby'&&(event||s.pair||!app.duo.online))return
    if(s.pair&&['set-traffic','set-sky','set-weather','set-cinematic','set-rival','garage','route','race','trial','restart','restartNow'].includes(name))return
    if(name==='select'){
      if(this.items[this.index])this.act(this.items[this.index].dataset.action,step)
      return
    }
    if(name==='increase'||name==='decrease'){
      const right=name==='increase'
      if(this.page==='garage'){
        this.act('paint-'+((p.paints[s.carId]+colours.length+(right?1:-1))%colours.length))
      }else if(this.page==='photo'){
        this.orbit.azimuth+=right?.139:-.139;limitView(this.orbit);app.invalidate()
      }else if(this.page==='lobby'&&['duo-car','duo-sector'].includes(this.items[this.index]?.dataset.action))this.act('select',right?1:-1)
      else if(this.page==='settings'||this.page==='workshop'&&this.items[this.index]?.dataset.action!=='factory')this.act('select',right?1:-1)
      else if(this.page==='trial')this.act('set-rival',right?1:-1)
      else if(this.page==='race')this.act('set-difficulty',right?1:-1)
      return
    }
    if((name==='repairDrive'||name==='pilotDrive')&&this.page==='pause'){
      this.close()
      app.action(name==='repairDrive'?'recover':'pilot')
      return
    }
    if(name==='back'||name==='resume'){
      app.audio.cue('back')
      if(name==='back')this.back()
      else this.close()
      return
    }
    if(name==='aperture'||name==='focus'){
      if(this.page!=='photo'||app.saving||name==='focus'&&!this.orbit.aperture)return
      const n=name==='focus'?(this.orbit.seat?cabinFocus:focusLabels).length:apertures.length
      this.orbit[name]=(this.orbit[name]+step+n)%n
      this.build();app.invalidate();app.audio.cue('tap');return
    }
    if(name==='front'){
      if(this.page==='photo'){
        if(app.saving)return
        this.photoIndex=(this.photoIndex+1)%photoCount
        this.orbit=photoView(this.photoIndex,s.carId,this.orbit)
        this.build()
      }else this.orbit.azimuth=Math.cos(this.orbit.azimuth)>0?2.385:.759
      app.invalidate();return
    }
    if(name==='download'){
      app.photo();app.audio.cue('confirm');return
    }
    if(name.startsWith('set-')){
      const key=name.slice(4)
      if(lockReason(app,key))return
      if(event&&(key==='traffic'||key==='cinematic'||key==='difficulty')||s.competing&&key==='rival')return
      if(key==='fullscreen'){await app.fullscreen()}
      else if(key==='sfx'||key==='music'){
        p[key]=clamp(Math.round(100*p[key]+step*5),0,100)/100
        p.muted=false
      }else if(labels[key]){
        const n=labels[key].length
        p[key]=(p[key]+step+n)%n
        if(key==='track'){app.audio.switchTrack(p.track);p.muted=false;if(!p.music)p.music=.35}
      }else if(key==='cinematic'){
        if(!event&&!app.reducedMotion.matches)p.cinematic=!p.cinematic
      }else if(key!=='traffic'||!event)p[key]=!p[key]
      app.applyPrefs()
      this.build();app.audio.cue('tap');return
    }
    app.audio.cue('confirm')
    if(event&&s.started&&(name.startsWith('car-')||name.startsWith('paint-')||name.startsWith('order-')||['factory','repaint','garage','workshop'].includes(name)))return
    if(event&&(name.startsWith('site-')||name.startsWith('sector-')||['siteNow','travelNow','bookmarkNow','race','raceNow','lookouts','trialNow'].includes(name)))return
    if(s.competing&&['trial','endTrial','endTrialNow'].includes(name))return
    if(!s.competing&&['endRace','endRaceNow','standings'].includes(name))return
    if(name==='raceNow'){app.restart(0,'race');return}
    if(name==='endRaceNow'){app.restart(s.d,'drive');return}
    if(name.startsWith('car-')){
      const id=Number(name.slice(4))
      this.busy=true
      try{await app.select(id);this.index=id;this.build()}finally{this.busy=false}
      return
    }
    if(name==='factory'||name==='repaint'||name.startsWith('order-')){
      const id=s.carId
      if(name==='factory'){
        p.designs[id]=designFor()
        p.paints[id]=lineup[id].tint
      }else if(name==='repaint'){
        p.paints[id]=(p.paints[id]+step+colours.length)%colours.length
      }else{
        const slot=Number(name.slice(6)),n=designOptions[slot].length
        p.designs[id][slot]=(p.designs[id][slot]+step+n)%n
      }
      app.setPaint();this.build();return
    }
    if(name.startsWith('paint-')){
      p.paints[s.carId]=Number(name.slice(6))
      app.setPaint();this.build();return
    }
    if(name.startsWith('site-')){
      const i=Number(name.slice(5))
      if(Number.isInteger(i)&&lookouts[i]){this.site=i;this.go('viewpoint')}
      return
    }
    if(name==='siteNow'){
      const site=lookouts[this.site]
      if(site&&this.page==='viewpoint')app.restart(site.d,'drive')
      return
    }
    if(name.startsWith('sector-')){
      this.choice=Number(name.slice(7));this.go('travel');return
    }
    if(name==='trialNow'){app.restart(0,'trial');return}
    if(name==='freeNow'){app.restart(0,'drive');return}
    if(name==='endTrialNow'){s.mode='drive';app.trial.start(s);s.valid=false;s.penalty=0;app.applyPrefs();this.close();return}
    if(name==='restartNow'){app.restart();return}
    if(name==='bookmarkNow'){
      const d=app.journey.option(s)
      if(d)app.restart(d,'drive')
      else this.back()
      return
    }
    if(name==='travelNow'){app.restart(this.choice*STAGE,'drive');return}
    if(name==='garage')this.go(name,s.carId)
    else if(name==='trial'&&s.racing)this.go('endTrial')
    else this.go(name)
  }
}
