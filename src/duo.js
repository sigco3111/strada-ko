import {PrivateLink,arrival,normalizeCode,roomText,validTicket} from './private-link.js'
import {RoadPair,readFrame} from './road-pair.js'
import {scanCode} from './invite-qr.js'
import {sections,stageAt,STAGE,LENGTH,clamp} from './route.js'
import {lineup} from './motor.js'
import {icon} from './icons.js'
import {placeName} from './ko.js'

const hostStore='strada-host-v1',roomStore='strada-drive-v1'
const $=id=>document.getElementById(id)
const errors={
  request:'초대 코드를 확인한 뒤 다시 시도하세요.',
  network:'대기실에 연결하지 못했습니다. 연결 상태를 확인하고 다시 시도하세요.',
  offline:'이 버전에서는 비공개 주행 서버를 사용할 수 없습니다.',
  busy:'이미 열린 주행이 있습니다. 새 주행을 열면 두 사람의 연결이 끊깁니다.',
  away:'동료의 연결이 끊겼습니다. 기다리거나 새 초대를 만드세요.',
  closed:'초대가 닫혔거나 인원이 찼거나 만료됐습니다. 호스트에게 새 초대를 요청하세요.'
}
function remember(area,name,value){
  try{
    if(value===undefined)return window[area].getItem(name)
    if(value==null)window[area].removeItem(name)
    else window[area].setItem(name,value)
  }catch{}
}
const row=(action,label,art,primary=false)=>'<button data-action="duo-'+action+'" class="row duplex'+(primary?' entry':'')+'">'+
  icon(art)+'<span>'+label+'</span></button>'
function pairCode(code){return '<strong class="pairCode">'+code.slice(0,2)+' '+code.slice(2)+'</strong>'}
const offline='비공개 주행에 참여하려면 전용 서버가 있는 온라인 버전을 여세요.'
export class Duo{
  constructor(app,staging=false){
    this.app=app
    this.online=!staging&&import.meta.env?.MODE!=='pages'&&/^https?:$/.test(location.protocol)
    this.sector=0
    this.notice=''
    this.code=''
    this.host=''
    this.link=null
    this.busy=false
    this.locked=false
    this.phase=''
    if(!this.online)return
    const entry=arrival(location.hash||'')
    if(entry.host||entry.code){
      try{history.replaceState(null,'',location.pathname+location.search)}catch{}
      this.inbound=true
    }
    const saved=remember('sessionStorage',hostStore)||remember('localStorage',hostStore)
    this.host=entry.host||(validTicket(saved)?saved:'')
    if(entry.host)remember('sessionStorage',hostStore,this.host)
    this.code=entry.code
    this.joinForm=!!entry.code||!this.host
    this.saved=!!this.host&&this.host===remember('localStorage',hostStore)
    try{
      const data=JSON.parse(remember('sessionStorage',roomStore))
      if(data&&validTicket(data.key)&&normalizeCode(data.code)&&[0,1].includes(data.seat))this.resume=data
    }catch{}
  }
  ready(){
    if(!this.online)return
    if(this.inbound||this.resume){
      this.app.menu.show('lobby')
      if(this.resume&&(!this.code||this.code===this.resume.code))this.connect('resume')
    }
  }
  get active(){return !!this.app.state.pair}
  get setup(){return this.link?.setup}
  get invitation(){return location.origin+location.pathname+'#join='+this.link.code}
  get waiting(){return !!this.link&&!this.link.start}
  get startDelay(){return this.link?.start?this.link.start-this.link.clock:0}
  updateExpiry(){
    const label=$('expiry')
    if(!label||!this.link?.expires)return
    const seconds=Math.max(0,Math.ceil((this.link.expires-this.link.clock)/1000))
    const value=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
    if(label.textContent!==value)label.textContent=value
  }
  refresh(force=false){
    this.updateExpiry()
    const l=this.link
    const key=[this.busy,this.notice,!!l,!!l?.linked,l?.pin,!!l?.failures,this.joinForm,this.saved,this.replace].join('/')
    if(force||key!==this.phase){
      this.phase=key
      if(this.app.menu.page==='lobby'){
        this.app.menu.index=0
        this.app.menu.build()
      }
    }
  }
  async connect(op,replace=false){
    if(this.busy||this.link)return
    if(!this.online){this.notice=offline;this.refresh();return}
    const join=op==='join'
    if(join){
      this.code=normalizeCode($('driveCode')?.value||'')
      if(!this.code){this.notice='호스트에게 받은 12자리 코드를 입력하세요.';this.refresh(true);$('driveCode')?.focus();return}
    }
    this.busy=true
    this.showUrl=false
    this.notice=''
    const app=this.app,p=app.prefs
    const identity=op==='resume'?this.resume:join?{code:this.code,seat:1}:{}
    const l=this.link=new PrivateLink(identity,{
      frame:clock=>app.state.pair?.frame(app.state,p,clock,!!app.menu.page||document.hidden),
      receive:(data,clock)=>app.state.pair?.receive(data,clock),
      changed:()=>this.refresh(),
      start:row=>this.enter(row),
      end:error=>this.ended(error)
    })
    this.refresh()
    try{
      await l.begin(op,op==='create'?{host:this.host,replace,setup:{sector:this.sector,weather:p.weather,sky:p.sky,car:p.car}}:{})
      if(this.link!==l)return
      this.replace=false
      this.resume=l.identity
      remember('sessionStorage',roomStore,JSON.stringify(this.resume))
    }catch(e){
      if(this.link!==l)return
      l.stop()
      this.link=null
      this.replace=e.message==='busy'
      if(op==='resume'&&e.message==='closed')this.forgetDrive()
      this.notice=op==='create'&&e.message==='closed'?'이 기기에는 유효한 호스트 패스가 필요합니다.':errors[e.message]||errors.network
    }finally{
      if(!this.link||this.link===l){this.busy=false;this.refresh(true)}
    }
  }
  checkpoint(){
    const {state,prefs}=this.app,l=this.link
    if(!state.pair||!l?.running||!l.start)return
    // On the direct route the server copy can lag a few seconds. This is
    // only a position hint for this tab, never an alternative to admission.
    const parked=state.pair.frame(state,prefs,l.clock,true)
    if(readFrame(parked))remember('sessionStorage',roomStore,JSON.stringify({...l.identity,parked}))
  }
  enter(row){
    const a=this.app,s=a.state,l=this.link
    const prev=restorePosition(row.mine,this.resume,l)
    const station=prev?clamp(prev.d,0,LENGTH-10):row.setup.sector*STAGE
    s.pair=new RoadPair(l.seat,row.setup.motion)
    if(prev)s.pair.resume(prev)
    if(!a.menu.page)a.clearInput()
    a.restart(station,'pair')
    s.l=l.host?-1.68:1.68
    if(prev&&prev.d<LENGTH-8)s.l=clamp(prev.l,-2.85,2.85)
    this.locked=true
    this.code=''
    this.notice=''
    this.tickGate()
    a.audio.cue('confirm')
  }
  tickGate(){
    const a=this.app,s=a.state
    if(!s.pair||!this.link)return
    s.pair.suspended=!!a.menu.page||document.hidden
    const delay=this.startDelay
    const awaiting=!s.pair.target&&delay> -1700
    const value=delay>0?delay>3030?'준비':String(Math.ceil(delay/1000)):awaiting?'연결 중':delay> -850?'출발':''
    const flag=$('duoCount')
    if(flag){
      if(flag.textContent!==value){
        flag.textContent=value
        if(value&&value!=='연결 중')a.audio.cue(value==='출발'?'confirm':'tap')
      }
      flag.hidden=!value
    }
    if(this.locked&&delay<=0&&!awaiting){
      this.locked=false
      a.step=0
      a.last=0
      a.invalidate()
    }
    if(!a.menu.page&&this.wasPaused)s.pair.safe=Math.max(s.pair.safe,.68)
    this.wasPaused=!!a.menu.page
  }
  status(){
    const a=this.app,s=a.state,l=this.link
    if(!s.pair||!l)return ''
    const t=s.pair.peer
    const d=Math.round((t.d-s.d)*(a.prefs.imperial?3.28084:1))
    const gap=Math.abs(d)
    const distance=gap>(a.prefs.imperial?1100:900)?
      (gap/(a.prefs.imperial?5280:1000)).toFixed(1)+(a.prefs.imperial?' mi':' km'):gap+(a.prefs.imperial?' ft':' m')
    const stale=performance.now()-l.lastFrame>2600
    const msg=stale||!t.active?(this.locked?'참가 중':'다시 연결 중'):
      t.finished?'도착':t.paused?'일시 정지':t.wrecked?'차량 복구 중':
      gap<3?'나란히 주행 중':distance+(d>0?' 앞':' 뒤')
    return (l.host?'P2':'P1')+'  ·  '+msg
  }
  forgetDrive(){
    remember('sessionStorage',roomStore,null)
    this.resume=null
  }
  ended(reason){
    const a=this.app,s=a.state
    const location=s.d
    this.link=null
    this.busy=false
    this.locked=false
    this.replace=false
    this.code=''
    this.joinForm=!this.host
    this.forgetDrive()
    if(s.pair){
      a.restart(Math.min(location,LENGTH-7),'drive')
      a.hud.toast(reason==='network'?'연결이 끊겨 혼자 주행으로 돌아갑니다.':'비공개 주행 종료',3.2)
    }else if(reason){
      this.notice=errors[reason]||errors.closed
      this.refresh(true)
    }
  }
  disconnect(){
    const l=this.link
    if(l)void l.leave()
    this.ended()
    this.notice=''
    this.refresh(true)
  }
  closeWaiting(){
    this.confirmForget=false
    if(this.waiting)this.disconnect()
    this.notice=''
    this.replace=false
    this.joinForm=!this.host
  }
  regroup(){
    const a=this.app,s=a.state,t=s.pair?.peer
    if(!t?.active)return
    const l=this.link,station=clamp(t.d-11,0,LENGTH-5)
    const peer=s.pair,life=peer.life
    a.restart(station,'pair')
    s.pair=peer
    s.l=t.l>=0?-1.73:1.73
    if(peer.life===life)peer.resetCar()
    this.locked=false
    a.hud.toast('동료 곁으로 이동했습니다',1.8)
    l.wake()
  }
  async act(name,step){
    const a=this.app,l=this.link
    if(name==='leave'){this.disconnect();return}
    if(name==='cancel'){this.disconnect();a.menu.back();return}
    if(this.busy)return
    if(name==='regroup'){this.regroup();return}
    if(name!=='forget')this.confirmForget=false
    if(name==='create'||name==='replace'){await this.connect('create',name==='replace');return}
    if(name==='join'){await this.connect('join');return}
    if(name==='admit'&&l?.pin&&l.host){
      this.busy=true;this.notice=''
      try{await l.admit()}catch(e){this.notice=errors[e.message]||errors.network}
      this.busy=false;this.refresh(true);return
    }
    if(name==='copy'&&this.waiting){
      const url=this.invitation
      try{
        await navigator.clipboard.writeText(url)
        this.notice='초대 링크를 복사했습니다'
      }catch{
        this.showUrl=true
        this.notice='초대 링크를 선택해 복사하세요.'
      }
      this.refresh(true);$('inviteUrl')?.select();return
    }
    if(name==='share'&&this.waiting){
      try{await navigator.share({title:'스트라다 · 비공개 주행',url:this.invitation})}
      catch(e){if(e.name!=='AbortError')return this.act('copy')}
      return
    }
    if(l)return
    if(name==='sector')this.sector=(this.sector+step+sections.length)%sections.length
    if(name==='car'){
      this.busy=true
      if($('driveCode'))this.code=normalizeCode($('driveCode').value)
      this.refresh(true)
      try{await a.select((a.state.carId+step+3)%3)}catch{this.notice='차량을 불러오지 못했습니다. 다시 시도하세요.'}
      finally{this.busy=false}
    }
    if(name==='remember'){
      remember('localStorage',hostStore,this.saved?null:this.host)
      this.saved=remember('localStorage',hostStore)===this.host
    }
    if(name==='forget'&&!this.confirmForget){this.confirmForget=true;this.notice='초대를 다시 만들려면 원본 호스트 패스가 필요합니다.';this.refresh(true);return}
    this.confirmForget=false
    if(name==='forget'){
      remember('localStorage',hostStore,null);remember('sessionStorage',hostStore,null)
      this.host='';this.saved=false;this.joinForm=true
    }
    if(name==='switch'){
      this.joinForm=!this.joinForm
      this.replace=false;this.notice='';this.code=''
    }
    this.refresh(true)
  }
  markup(adjust){
    const l=this.link
    let body=''
    const car=adjust('duo-car','내 차량',lineup[this.app.state.carId].name,'car')
    if(!this.online)return '<div class="stack"><p class="driveNote">'+offline+'</p></div>'
    if(this.busy){
      body='<p class="driveNote" role="status">주행을 준비하는 중…</p>'
    }else if(l?.linked){
      const pin=l.pin
      const location=placeName(sections[l.setup.sector].name)
      if(pin){
        body='<p class="driveLead">'+(l.host?'두 화면 확인':'호스트를 기다리는 중')+'</p>'+
          '<div class="verifyDrive">'+pairCode(pin)+'<p class="driveNote">'+(l.host?'동료 화면의 숫자가 같을 때만 출발하세요.':'참가자를 확인할 수 있도록 호스트에게 이 숫자를 보여 주세요.')+'</p></div>'+
          (l.host?row('admit','함께 출발','resume',true):'')+
          '<p class="driveNote">'+location+' · 2인 주행</p>'
      }else if(l.host){
        body='<div class="inviteBlock">'+scanCode(this.invitation)+'<div><span class="driveTag">초대 코드</span>'+
          '<strong class="roomCode">'+roomText(l.code)+'</strong><p class="driveNote">'+location+' · <span id="expiry"></span> 남음</p></div></div>'+
          row('copy','초대 링크 복사','duoCopy',true)+(navigator.share?row('share','초대 공유','duoShare'):'')+
          (this.showUrl?'<input id="inviteUrl" readonly aria-label="초대 링크">':'')
      }
      if(l.failures)body+='<p class="driveNote">다시 연결 중…</p>'
      body+=row('cancel',l.host?'초대 취소':'대기실 나가기','close')
    }else if(this.joinForm){
      body='<label for="driveCode" class="driveTag">초대 코드</label>'+
        '<input id="driveCode" placeholder="XXXX XXXX XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="160" enterkeyhint="go" value="'+normalizeCode(this.code)+'">'+
        row('join','참가 요청','duo',true)+car+
        (this.host?row('switch','호스트로 전환','duoKey'):'')+
        '<p class="driveNote">코드를 입력하거나 초대 링크를 여세요. 두 화면의 4자리 숫자가 일치하는지 확인한 뒤 출발합니다.</p>'
    }else{
      body=(this.replace?row('replace','열린 주행 교체','restart',true):row('create','초대 만들기','duo',true))+
        adjust('duo-sector','출발 구간',placeName(sections[this.sector].name),'pin')+car+
        row('remember',this.saved?'이 기기에 저장됨':'이 기기에 저장',this.saved?'check':'duoKey')+
        '<div class="extraDuo">'+row('switch','코드로 참가','duoCopy')+row('forget',this.confirmForget?'지금 지우기':'호스트 패스 지우기','close')+'</div>'+
        '<p class="driveNote">두 차량만 달리는 도로입니다. 두 사람에게 같은 날씨와 조명이 적용됩니다.</p>'
    }
    if(this.notice)body='<p class="driveMessage" role="status">'+this.notice+'</p>'+body
    return '<div class="stack lobbyBody">'+body+'</div>'
  }
  bind(){
    this.updateExpiry()
    const input=$('driveCode')
    if(input){
      input.addEventListener('keydown',e=>{
        if(e.key==='Escape'){e.preventDefault();input.blur()}
        if(e.key==='Enter'){e.preventDefault();this.act('join')}
      })
      input.addEventListener('input',()=>{
        const value=normalizeCode(input.value)
        if(value)input.value=roomText(value)
      })
    }
    const out=$('inviteUrl')
    if(out&&this.link)out.value=this.invitation
  }
}

export function restorePosition(mine,saved,link){
  const server=readFrame(mine)
  if(!saved||saved.key!==link.key||saved.code!==link.code||saved.seat!==link.seat)return server
  const tab=readFrame(saved.parked)
  if(!tab?.paused||tab.stamp<link.start-5000||tab.stamp>link.clock+1500)return server
  if(server&&(server.stamp>=tab.stamp||server.life>tab.life))return server
  return tab
}
