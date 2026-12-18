/* Golden Solo Jaco's: campaña independiente de los historiales de sorteo. */
(function(root){
  'use strict';
  const KEY='legendary-golden-solo-jacos-v1';
  const LEVELS={
    agente:{name:'Agente',attack:0,support:2,enemy:0,bonus:0},
    vengador:{name:'Vengador',attack:0,support:1,enemy:0,bonus:0},
    legendario:{name:'Legendario',attack:2,support:0,enemy:1,bonus:3},
    cosmico:{name:'Cósmico',attack:4,support:0,enemy:2,bonus:5}
  };
  // Solo se limita el revelado inicial del turno; los efectos de cartas se resuelven íntegros.
  const ESCAPE_LIMITS=Object.freeze({
    kungfu:{limit:2,name:'Master the Mysteries of Kung-Fu'},
    fountain:{limit:3,name:'The Fountain of Eternal Life'},
    zombies:{limit:3,name:'Marvel Zombies'},
    sidekicks:{limit:4,name:'Corrupt the Next Generation of Heroes'},
    ambitions:{limit:4,name:'Sinister Ambitions'}
  });
  function villainCards(level,schemeId,turn,rescue=false){
    if(!isLevel(level)||!Number.isInteger(turn)||turn<1)throw Error('Dificultad o turno no válido.');
    const base=own(ESCAPE_LIMITS,schemeId)?1:level==='cosmico'||(level==='legendario'&&turn>=4)?2:1;
    return base-(rescue?1:0);
  }
  function paceText(level,schemeId){
    if(own(ESCAPE_LIMITS,schemeId))return '1 carta de villano por turno · excepción por derrota con '+ESCAPE_LIMITS[schemeId].limit+' fugas';
    const early=villainCards(level,schemeId,1),late=villainCards(level,schemeId,4);
    return early===late?(early===1?'1 carta de villano por turno':'2 cartas de villano por turno'):'1 carta de villano en los turnos 1–3; 2 cartas desde el turno 4';
  }
  function preparationRules(r){
    if(!r.golden)return r;
    const level=isLevel(r.goldenLevel)?r.goldenLevel:'vengador',l=LEVELS[level];
    const pace='Golden Solo Jaco’s · '+l.name+': '+paceText(level,r.scheme.id)+'. Rotación del HQ, rescate estratégico y quinto golpe al mastermind principal. Resistencia adicional del jefe: +'+l.attack+'; apoyos de emergencia: '+l.support+'.';
    const rescue='Rescate estratégico: antes de revelar, entrega un civil rescatado para revelar una carta inicial menos (puede quedar 0); los efectos obligatorios de las cartas no se reducen.';
    const notes=r.notes.filter(n=>!/^Golden Solo Jaco’s · (Agente|Vengador|Legendario|Cósmico):/.test(n)&&!n.startsWith('Rescate estratégico: antes de revelar,')).map(n=>n.replace('revela allí las dos cartas (o una si gastas un civil)','revela allí las cartas iniciales que correspondan a tu dificultad y plan, descontando una si gastas un civil').replace('Las dos cartas del turno se resuelven por separado','Las cartas del turno se resuelven por separado'));
    return {...r,notes:[...notes,pace,rescue]};
  }
  const SHOP=[
    {id:'civil',name:'Rescate anticipado',cost:5,desc:'Empieza con un Bystander rescatado (de la reserva, no del mazo de villanos).'},
    {id:'hq',name:'Renovar el HQ',cost:8,desc:'Una vez por partida, antes de reclutar, puedes poner las cinco cartas del HQ debajo del mazo de héroes y rellenar el HQ.'},
    {id:'ko',name:'Depuración',cost:10,desc:'Elimina una carta básica a tu elección del mazo inicial antes de barajar.'},
    {id:'sidekick',name:'Compañero de equipo',cost:12,desc:'Añade un Sidekick aleatorio al mazo inicial desde su reserva antes de barajar. Requiere disponer de Sidekicks.'},
    {id:'draw',name:'Mano reforzada',cost:15,desc:'Roba siete cartas en lugar de seis al comenzar la partida.'},
    {id:'hero',name:'Recluta veterano',cost:20,desc:'Antes de barajar, sustituye un agente inicial por una carta de coste 3 de uno de los héroes elegidos, tomada de su mazo (antes de llenar el HQ).'}
  ];
  const byId=id=>SHOP.find(x=>x.id===id);
  const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
  const isLevel=k=>own(LEVELS,k);
  const blank=()=>({version:1,difficulty:'vengador',unlocked:[],equipped:[],history:[],active:null});
  const validTactics=n=>Number.isInteger(n)&&n>=0&&n<=4;
  function xpFor(level,result,tactics,noEscapes){
    if(!isLevel(level)||!['win','loss'].includes(result)||!validTactics(tactics)||(result==='win'&&tactics!==4))throw Error('Resultado no válido.');
    return 1+tactics+(result==='win'?3+LEVELS[level].bonus+(noEscapes?2:0):0);
  }
  const total=s=>s.history.reduce((sum,m)=>sum+xpFor(m.level,m.result,m.tactics,m.noEscapes),0);
  const spent=s=>s.unlocked.reduce((sum,id)=>sum+byId(id).cost,0);
  const balance=s=>total(s)-spent(s);
  function cleanIds(ids,max=SHOP.length){
    if(!Array.isArray(ids)||ids.length>max||new Set(ids).size!==ids.length||ids.some(id=>!byId(id)))throw Error('Mejoras no válidas.');
    return ids.slice();
  }
  function cleanMatch(m,finished,unlocked){
    if(!m||typeof m.id!=='string'||!m.id||!isLevel(m.level)||typeof m.started!=='string'||!Number.isFinite(Date.parse(m.started)))throw Error('Partida no válida.');
    const equipped=cleanIds(m.equipped,3);
    if(equipped.some(id=>!unlocked.includes(id)))throw Error('Mejora no desbloqueada.');
    const item={id:m.id,level:m.level,started:m.started,equipped,master:String(m.master||'').slice(0,200),scheme:String(m.scheme||'').slice(0,200),epic:!!m.epic};
    if(finished){
      if(typeof m.ended!=='string'||!Number.isFinite(Date.parse(m.ended))||typeof m.noEscapes!=='boolean'||(m.result==='loss'&&m.noEscapes))throw Error('Resultado no válido.');
      xpFor(m.level,m.result,m.tactics,m.noEscapes);
      return {...item,ended:m.ended,result:m.result,tactics:m.tactics,noEscapes:m.noEscapes};
    }
    // El snapshot se almacena como datos, nunca como HTML. Las copias externas
    // no necesitan incluir la preparación para poder terminar una partida.
    const r=m.preparation;
    const strings=a=>Array.isArray(a)&&a.every(x=>typeof x==='string');
    const count=x=>Number.isSafeInteger(x)&&x>=0&&x<=1000;
    const named=(a,k)=>Array.isArray(a)&&a.every(x=>x&&typeof x.name==='string'&&count(x[k]));
    if(r&&r.golden===true&&r.p===1&&r.master&&typeof r.master.name==='string'&&typeof r.master.set==='string'&&r.scheme&&typeof r.scheme.name==='string'&&typeof r.scheme.id==='string'&&typeof r.scheme.set==='string'&&strings(r.heroes)&&strings(r.villains)&&strings(r.henchmen)&&strings(r.sets)&&strings(r.notes)&&named(r.extraHeroes,'count')&&named(r.extraMasters,'tactics')&&named(r.extraHenchmen,'count')&&strings(r.supplies)&&r.origins&&typeof r.origins==='object'&&r.goldenLevel===m.level&&count(r.bystanders)&&count(r.twists)&&strings(r.goldenEquipped)&&r.goldenEquipped.every(id=>equipped.includes(id))) item.preparation=r;
    return item;
  }
  function normalize(s){
    if(!s||s.version!==1||!isLevel(s.difficulty)||!Array.isArray(s.history))throw Error('Copia de campaña no válida.');
    const unlocked=cleanIds(s.unlocked),equipped=cleanIds(s.equipped,3);
    if(equipped.some(id=>!unlocked.includes(id)))throw Error('Mejora no desbloqueada.');
    const history=s.history.map(m=>cleanMatch(m,true,unlocked)),active=s.active?cleanMatch(s.active,false,unlocked):null;
    const ids=[...history.map(m=>m.id),...(active?[active.id]:[])];
    if(new Set(ids).size!==ids.length)throw Error('Hay partidas duplicadas.');
    const state={version:1,difficulty:s.difficulty,unlocked,equipped,history,active};
    if(balance(state)<0)throw Error('El saldo de XP de la copia no es válido.');
    return state;
  }
  function purchased(s,id){
    const u=byId(id);
    if(!u||s.unlocked.includes(id)||balance(s)<u.cost)throw Error('No puedes comprar esta mejora.');
    return {...s,unlocked:[...s.unlocked,id]};
  }
  function equipped(s,id,enabled){
    if(s.active)throw Error('Acaba la partida antes de cambiar las mejoras.');
    if(!s.unlocked.includes(id))throw Error('Primero desbloquea la mejora.');
    const ids=s.equipped.filter(x=>x!==id);
    if(enabled&&ids.length>=3)throw Error('EQUIPO COMPLETO: desactiva una mejora primero.');
    return {...s,equipped:enabled?[...ids,id]:ids};
  }
  function begin(s,details={}){
    if(s.active)throw Error('Ya tienes una partida en curso. Termínala o cancélala.');
    const prep=details.preparation;
    const active={id:root.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2),started:new Date().toISOString(),level:s.difficulty,equipped:[...s.equipped],master:prep?.master?.name||'',scheme:prep?.scheme?.name||'',epic:!!prep?.epic,...(prep?{preparation:prep}:{})};
    return {...s,active};
  }
  function finish(s,{result,tactics,noEscapes,master='',scheme=''}){
    if(!s.active)throw Error('No hay partida en curso.');
    xpFor(s.active.level,result,tactics,noEscapes);
    const {preparation,...active}=s.active;
    const item={...active,master:active.master||master.trim().slice(0,200),scheme:active.scheme||scheme.trim().slice(0,200),ended:new Date().toISOString(),result,tactics,noEscapes:result==='win'&&!!noEscapes};
    return {...s,active:null,history:[...s.history,item]};
  }
  const core={KEY,LEVELS,ESCAPE_LIMITS,villainCards,paceText,preparationRules,SHOP,blank,normalize,xpFor,balance,total,spent,purchased,equipped,begin,finish};
  if(typeof module!=='undefined')module.exports=core;
  if(!root.document){root.GoldenSoloCore=core;return;}
  const $=id=>document.getElementById(id);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let state=blank(),loadError='',blocked=false;
  try {const raw=localStorage.getItem(KEY);if(raw)state=normalize(JSON.parse(raw));}
  catch(e){loadError='No se ha podido leer la campaña. Para proteger tus datos, no se sobrescribirá. Restaura una copia si la tienes.';blocked=true;}
  let options={},panel;
  const message=(msg,error=false)=>{const el=$('gs-message');if(el){el.textContent=msg;el.classList.toggle('gs-error',error);}};
  function save(next,replace=false){
    if(blocked&&!replace)throw Error('No se puede guardar: restaura una copia válida.');
    try{
      // Evita sobrescribir cambios de otra pestaña.
      const raw=localStorage.getItem(KEY);
      if(!replace&&(raw?JSON.stringify(normalize(JSON.parse(raw))):JSON.stringify(blank()))!==JSON.stringify(state)){
        state=raw?normalize(JSON.parse(raw)):blank();paint();throw Error('La campaña cambió en otra ventana. Revisa los datos y vuelve a intentarlo.');
      }
      const normalized=normalize(next);localStorage.setItem(KEY,JSON.stringify(normalized));state=normalized;blocked=false;loadError='';
    }catch(e){throw Error(e.message||'No se ha podido guardar la campaña.');}
    paint();
  }
  const selectedLevel=()=>state.active?.level||state.difficulty;
  const getConfig=()=>({level:state.difficulty,equipped:[...state.equipped]});
  function paint(){
    if(!panel)return;
    $('gs-xp').textContent=balance(state)+' XP';
    $('gs-total').textContent=total(state)+' ganados · '+spent(state)+' gastados';
    const wins=state.history.filter(x=>x.result==='win').length;
    $('gs-stats').textContent=state.history.length+' '+(state.history.length===1?'partida':'partidas')+' · '+wins+' '+(wins===1?'victoria':'victorias')+' · '+(state.history.length-wins)+' '+(state.history.length-wins===1?'derrota':'derrotas');
    $('gs-level').value=selectedLevel();
    $('gs-level').disabled=!!state.active||blocked;
    const l=LEVELS[selectedLevel()];
    $('gs-level-info').textContent='Mastermind +'+l.attack+' ataque requerido · '+l.support+' apoyos · '+l.enemy+' esbirros iniciales en ciudad · '+paceText(selectedLevel(),state.active?.preparation?.scheme?.id)+' (los planes sensibles a fugas pueden limitar el ritmo)';
    $('gs-equipped').textContent=state.equipped.length+'/3 equipadas';
    $('gs-shop').innerHTML=SHOP.map(u=>{
      const owned=state.unlocked.includes(u.id),on=state.equipped.includes(u.id);
      return '<article class="gs-item"><div><strong>'+esc(u.name)+'</strong><span class="gs-cost">'+u.cost+' XP</span></div><p>'+esc(u.desc)+'</p>'+
        (owned?'<label><input type="checkbox" data-gs-equip="'+u.id+'" '+(on?'checked ':'')+((state.active||blocked||(!on&&state.equipped.length>=3))?'disabled':'')+'> '+(on?'Equipada':'Equipar · desbloqueada')+'</label>':
          '<button type="button" data-gs-buy="'+u.id+'" '+(balance(state)<u.cost||blocked?'disabled':'')+'>Desbloquear · '+u.cost+' XP</button>')+'</article>';
    }).join('');
    $('gs-manual').disabled=!!state.active||blocked;
    $('gs-match').hidden=!state.active;
    $('gs-idle').hidden=!!state.active;
    if(state.active){
      const a=state.active;
      $('gs-current').textContent=[a.master,a.scheme].filter(Boolean).join(' · ')||'Partida manual';
      $('gs-current-rules').textContent=LEVELS[a.level].name+' · '+(a.equipped.length?a.equipped.map(id=>byId(id).name).join(', '):'Sin mejoras equipadas')+' · '+paceText(a.level,a.preparation?.scheme?.id)+(a.preparation?'':' · Si el plan pierde con 4 o menos fugas, revela solo 1.');
      $('gs-manual-fields').hidden=!!a.preparation;
      $('gs-show-prep').hidden=!a.preparation;
      $('gs-finish').disabled=blocked;
      $('gs-cancel').disabled=blocked;
      if($('gs-match').dataset.id!==a.id){
        $('gs-match').dataset.id=a.id;
        $('gs-outcome').value='loss';$('gs-tactics').value='0';$('gs-noescapes').checked=false;
        $('gs-master-name').value=a.master;$('gs-scheme-name').value=a.scheme;
      }
    }
    updateXP();
    const rows=[...state.history].reverse();
    $('gs-history').innerHTML=rows.length?rows.map(m=>'<li><div><strong>'+esc(m.master||'Partida manual')+'</strong><small>'+esc(m.scheme||'Sin plan anotado')+'</small><small>'+esc(new Date(m.ended).toLocaleDateString('es-ES'))+' · '+esc(LEVELS[m.level].name)+' · '+m.tactics+'/4 tácticas'+(m.epic?' · Épico':'')+'</small><small>'+esc(m.equipped.length?'Mejoras: '+m.equipped.map(id=>byId(id).name).join(', '):'Sin mejoras')+'</small></div><div class="gs-result '+(m.result==='win'?'gs-win':'')+'">'+(m.result==='win'?'Victoria':'Derrota')+'<strong>+'+xpFor(m.level,m.result,m.tactics,m.noEscapes)+' XP</strong></div></li>').join(''):'<li class="gs-empty">Todavía no has anotado partidas.</li>';
    if(loadError)message(loadError,true);
  }
  function updateXP(){
    if(!state.active)return;
    const win=$('gs-outcome').value==='win';
    if(win)$('gs-tactics').value='4';
    $('gs-tactics').disabled=win;
    $('gs-noescapes').disabled=!win;
    if(!win)$('gs-noescapes').checked=false;
    $('gs-reward').textContent='Ganarás '+xpFor(state.active.level,$('gs-outcome').value,+$('gs-tactics').value,$('gs-noescapes').checked)+' XP';
  }
  function start(preparation){
    save(begin(state,{preparation}));
    message('Partida iniciada. Cuando acabes, registra el resultado aquí.');
  }
  function guard(fn){try{fn();}catch(e){message(e.message,true);paint();}}
  function mount(el,opts){
    panel=el;options=opts;
    const style=document.createElement('style');style.textContent=`
      #golden-panel{border:1px solid #aa8555;border-radius:16px;margin:18px 0;padding:20px;background:linear-gradient(130deg,#302638,#191b2b 55%);color:#f5f0ed}
      #golden-panel[hidden],#golden-panel [hidden]{display:none!important}
      #golden-panel h2{color:#f4cd83;font:700 29px 'Barlow Condensed',sans-serif}
      #golden-panel h3{margin:0 0 10px;font-size:17px} #golden-panel p{line-height:1.55;color:#c9c4d5;margin:6px 0}
      .gs-head,.gs-line,.gs-actions{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
      .gs-wallet{background:#12131f;border:1px solid #806b4e;border-radius:12px;padding:12px 16px;min-width:145px}.gs-wallet strong{font:700 31px 'Barlow Condensed',sans-serif;color:#f4cd83;display:block}
      .gs-wallet small,.gs-muted{color:#c9c4d5;font-size:13px}.gs-block{border-top:1px solid #555064;margin-top:18px;padding-top:16px}
      .gs-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}.gs-form label{margin:0;display:grid;gap:6px}
      #golden-panel input[type=text]{min-width:0;width:100%;padding:12px;border:1px solid #514b62;border-radius:7px;background:#11121f;color:#fff;font:inherit}
      #golden-panel input[type=checkbox]{accent-color:#e9bd73;width:19px;height:19px;margin:0;flex-shrink:0}.gs-checkbox,.gs-item label{display:flex;align-items:center;gap:8px;color:#f5f0ed;margin:10px 0 0}
      #golden-panel button{border-color:#6f6256}#golden-panel button:disabled{opacity:.42;cursor:not-allowed}#golden-panel .gs-primary{background:#edc37c;color:#231912;font-weight:700;border-color:#edc37c}
      .gs-match{padding:16px;border:1px solid #99774c;border-radius:12px;background:#191925}.gs-reward{font-weight:700;color:#f4cd83!important}
      .gs-shop{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-top:10px}
      .gs-item{padding:14px;border:1px solid #514b62;border-radius:9px;background:#181925;display:flex;flex-direction:column;align-items:stretch}.gs-item>div{display:flex;justify-content:space-between;gap:6px;align-items:start}.gs-cost{color:#f4cd83;white-space:nowrap;font-size:13px}.gs-item p{font-size:14px;flex:1}
      #golden-panel details>summary{font-weight:600;min-height:44px;display:flex;align-items:center;gap:8px}#golden-panel details>summary::before{content:'▸';color:#f4cd83}#golden-panel details[open]>summary::before{content:'▾'}
      #gs-history{list-style:none;padding:0;margin:6px 0}#gs-history li{border-top:1px solid #454154;padding:12px 0;display:flex;justify-content:space-between;gap:10px}#gs-history small{display:block;color:#c9c4d5;margin-top:4px}.gs-result{min-width:84px;text-align:right;color:#f1a4a4}.gs-result strong{display:block;color:#f4cd83}.gs-win{color:#99e1a8}
      #gs-message{color:#f4cd83;min-height:1.5em}#gs-message.gs-error{color:#ffa9a1}
      #golden-panel ol{padding-left:22px;line-height:1.55;color:#ded9e9}#golden-panel li{margin:6px 0}
      @media(max-width:500px){#golden-panel{padding:14px}.gs-wallet{width:100%}.gs-actions button{flex:1}.gs-form{grid-template-columns:1fr}}
      @media print{#golden-panel,#gs-mode-link{display:none!important}}
    `;document.head.appendChild(style);
    panel.innerHTML=`
      <div class="gs-head"><div><h2>Golden Solo Jaco's</h2><p>Campaña en solitario · mejora tu equipo entre partidas.</p><div id="gs-stats" class="gs-muted"></div></div><div class="gs-wallet"><strong id="gs-xp">0 XP</strong><small>Experiencia disponible</small><br><small id="gs-total"></small></div></div>
      <p id="gs-message" role="status" aria-live="polite"></p>
      <div class="gs-block gs-match" id="gs-match" hidden>
        <div class="gs-line"><h3>Partida en curso</h3><button type="button" id="gs-show-prep">Ver preparación</button></div><strong id="gs-current"></strong><p id="gs-current-rules"></p>
        <form id="gs-form">
          <div class="gs-form" id="gs-manual-fields"><label>Mastermind (opcional)<input type="text" maxlength="200" id="gs-master-name"></label><label>Scheme (opcional)<input type="text" maxlength="200" id="gs-scheme-name"></label></div>
          <div class="gs-form"><label>Resultado<select id="gs-outcome"><option value="loss">Derrota</option><option value="win">Victoria (incluye combate final)</option></select></label><label>Tácticas del jefe principal derrotadas<select id="gs-tactics">${[0,1,2,3,4].map(n=>'<option value="'+n+'">'+n+' de 4</option>').join('')}</select></label></div>
          <label class="gs-checkbox"><input type="checkbox" id="gs-noescapes" disabled> Victoria sin villanos escapados (+2 XP)</label>
          <p class="gs-reward" id="gs-reward"></p><div class="gs-actions"><button class="gs-primary" id="gs-finish" type="submit">Guardar resultado y sumar XP</button><button type="button" id="gs-cancel">Cancelar partida (sin XP)</button></div>
        </form>
      </div>
      <div class="gs-block"><label for="gs-level">Dificultad de la partida</label><select id="gs-level">${Object.entries(LEVELS).map(([id,l])=>'<option value="'+id+'">'+l.name+'</option>').join('')}</select><p class="gs-muted" id="gs-level-info"></p><div id="gs-idle"><p>Genera una partida con el Randomizer o apunta una que juegues con tus cartas.</p><button class="gs-primary" id="gs-manual" type="button">Iniciar partida manual</button></div></div>
      <details class="gs-block" open><summary>Tienda de mejoras <span class="gs-muted" id="gs-equipped"></span></summary><p>Desbloquéalas una sola vez. Puedes equipar hasta tres antes de cada partida. Se conservan para futuras partidas.</p><div id="gs-shop" class="gs-shop"></div></details>
      <details class="gs-block"><summary>Historial de partidas</summary><ul id="gs-history"></ul></details>
      <details class="gs-block"><summary>Reglas de Golden Solo Jaco's y ganancias de XP</summary>
        <ol><li>Prepara 5 héroes, 2 grupos de villanos, 10 esbirros (incluidos los iniciales en ciudad), 2 Bystanders, 5 Master Strikes y los Twists del plan. El Scheme modifica la preparación; respeta Always Leads. Si participa Ultron y sus Sentries son el grupo de esbirros, aparta 5 de los 10 como reserva para los Master Strikes; los otros 5 se reparten entre el mazo y la ciudad según dificultad. Un solo mazo de 8 agentes y 4 soldados.</li>
        <li>Al inicio de cada turno, excepto el primero, aparta del juego el héroe de más a la izquierda del HQ (no es KO), desplaza los restantes y rellena por la derecha.</li>
        <li>Antes de revelar villanos puedes entregar un civil rescatado al Mastermind para revelar una carta inicial menos (máximo uno por turno; si te correspondía revelar una, no revelas ninguna de forma inicial). Cada civil entregado por esta regla aumenta en 1 el ataque necesario para golpearlo; tras un golpe exitoso recuperas todos esos civiles. Mantenlos separados de los Bystanders capturados por habilidades de carta (por ejemplo, los Demon Goblins de Madelyne).</li>
        <li><strong>Revelado inicial de villanos:</strong> Agente y Vengador: 1 carta por turno. Legendario: 1 carta en los turnos 1–3 y 2 desde el turno 4. Cósmico: 2 cartas por turno. <strong>Excepción:</strong> en cualquier dificultad, si el Scheme pierde con 4 o menos fugas, revela 1 carta por turno: ${Object.values(ESCAPE_LIMITS).map(s=>esc(s.name)+' ('+s.limit+' fugas)').join(', ')}. Resuelve las cartas por separado; revela todas las cartas adicionales que exijan sus efectos. No reveles una carta adicional automáticamente por un Master Strike. Salvo que el texto de cartas indique algo distinto, tras resolver una cadena de Scheme Twists, pon un héroe del HQ de coste 6 o menos debajo del mazo.</li>
        <li>Juega tu mano, recluta y combate. Cada apoyo de emergencia permite robar dos cartas adicionales antes de jugar tu mano (máximo uno por turno). Descartas y robas 6 al terminar.</li>
        <li>Para ganar, derrota las cuatro tácticas del jefe principal y golpéalo una quinta vez sin táctica; cumple además las condiciones del Scheme y de los demás jefes si los hubiera. Aplica la resistencia adicional y los civiles al calcular cada golpe.</li></ol>
        <p>XP: 1 por jugar, +1 por táctica distinta derrotada del jefe principal (hasta 4), +3 por victoria, +2 por victoria sin villanos escapados, +3 por ganar en Legendario o +5 en Cósmico. Las derrotas también dan XP. Puedes anular una partida sin recompensa.</p>
      </details>
      <details class="gs-block"><summary>Copia de seguridad</summary><p>Los datos se guardan en este navegador; no se sincronizan entre móviles. Exporta una copia antes de borrar datos o cambiar de dispositivo.</p><div class="gs-actions"><button type="button" id="gs-export">Exportar campaña</button><button type="button" id="gs-import">Restaurar copia</button><input type="file" id="gs-file" accept=".json,application/json" hidden></div></details>
    `;
    $('gs-level').onchange=()=>guard(()=>{if(state.active)return;save({...state,difficulty:$('gs-level').value});options.onChange?.();});
    $('gs-manual').onclick=()=>guard(()=>{start();});
    $('gs-show-prep').onclick=()=>guard(()=>{if(state.active?.preparation)options.onShowPreparation?.(state.active.preparation);});
    $('gs-outcome').onchange=updateXP;$('gs-tactics').onchange=updateXP;$('gs-noescapes').onchange=updateXP;
    $('gs-form').onsubmit=e=>{e.preventDefault();guard(()=>{
      const data={result:$('gs-outcome').value,tactics:+$('gs-tactics').value,noEscapes:$('gs-noescapes').checked,master:$('gs-master-name').value,scheme:$('gs-scheme-name').value};
      const earned=xpFor(state.active.level,data.result,data.tactics,data.noEscapes);
      save(finish(state,data));message('Resultado guardado. +'+earned+' XP.');options.onChange?.();
    });};
    $('gs-cancel').onclick=()=>guard(()=>{if(confirm('¿Cancelar esta partida sin obtener XP?')){save({...state,active:null});message('Partida cancelada sin XP.');options.onChange?.();}});
    $('gs-shop').addEventListener('click',e=>{const b=e.target.closest('[data-gs-buy]');if(!b)return;guard(()=>{
      const u=byId(b.dataset.gsBuy);if(!confirm('¿Desbloquear '+u.name+' por '+u.cost+' XP?'))return;
      save(purchased(state,u.id));message('Mejora desbloqueada: '+u.name+'.');
    });});
    $('gs-shop').addEventListener('change',e=>{const b=e.target.closest('[data-gs-equip]');if(!b)return;guard(()=>{save(equipped(state,b.dataset.gsEquip,b.checked));options.onChange?.();});});
    $('gs-export').onclick=()=>guard(()=>{
      if(blocked)throw Error('No se puede exportar una campaña que no se pudo leer.');
      const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='golden-solo-jacos-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
    });
    $('gs-import').onclick=()=>$('gs-file').click();
    $('gs-file').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{
      if(file.size>5000000)throw Error('La copia supera el límite de 5 MB.');
      const next=normalize(JSON.parse(await file.text()));
      if(!confirm('¿Restaurar esta copia? Sustituirá la campaña actual, incluidas las partidas y mejoras.'))return;
      save(next,true);message('Campaña restaurada.');options.onChange?.();
    }catch(err){message(err.message,true);}};
    root.addEventListener('storage',e=>{if(e.key!==KEY)return;try{state=e.newValue?normalize(JSON.parse(e.newValue)):blank();blocked=false;loadError='';paint();options.onChange?.();message('Campaña actualizada desde otra ventana.');}catch{blocked=true;message('No se pudo leer el cambio en otra ventana.',true);paint();}});
    paint();
  }
  root.GoldenSolo={...core,mount,getConfig,start,hasActive:()=>!!state.active,activePreparation:()=>state.active?.preparation||null};
})(typeof window!=='undefined'?window:globalThis);
