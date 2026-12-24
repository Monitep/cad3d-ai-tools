/* Progressive enhancement: show this dock only after the original cinema UI
   is initialized. Keep its actual elements and event handlers in place. */
(()=>{
 const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)];
 const icons={
 director:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3zM3 9h2m14 0h2M3 15h2m14 0h2"/>',
 views:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 15 5-5 4 4 3-3 6 6"/><circle cx="16.5" cy="8.5" r="1.2"/>',
 light:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
 explore:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
 sound:'<path d="M4 10h4l5-4v12l-5-4H4zM16 9a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10"/>',
 mute:'<path d="M4 10h4l5-4v12l-5-4H4zM16 10l5 5m0-5-5 5"/>',
 pause:'<path d="M9 5v14m6-14v14"/>',
 play:'<path d="m9 5 11 7-11 7z"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 up:'<path d="m6 15 6-6 6 6"/>'
 };
 const svg=n=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[n]+'</svg>';
 let initialized=false;
 function init(){
  const nav=$('#winter-controls'),light=$('#winter-light'),hud=$('#gl-hud');
  if(initialized||!nav||nav.hidden||!hud||!light||light.hidden)return;
  initialized=true;
  const body=document.body, original={
   explore:$('[data-explore]',nav),pause:$('[data-pause]',nav),
   director:$('[data-director]',nav),photo:$('.gl-photo',hud),sound:$('.gl-sound',hud)
  };
  if(!Object.values(original).every(Boolean))return;
  try{
   const dock=document.createElement('section');
   dock.id='gd-dock';dock.hidden=true;dock.setAttribute('aria-label','Comandi del viaggio');
   dock.innerHTML='<div id="gd-status"><span id="gd-station">In viaggio</span><span id="gd-trip"></span><button type="button" id="gd-collapse" title="Riduci comandi" aria-label="Riduci comandi">'+svg('down')+'</button></div><div id="gd-actions"></div>';
   const actions=$('#gd-actions',dock),defs=[['director','Regia','director'],['views','Viste','views'],['light','Luce','light'],['explore','Esplora','explore'],['sound','Audio','mute'],['pause','Pausa','pause']];
   const buttons={};
   for(const [id,label,icon] of defs){
    let b=document.createElement('button');b.type='button';b.dataset.gdAction=id;b.innerHTML=svg(icon)+'<span>'+label+'</span>';actions.append(b);buttons[id]=b;
   }
   for(const [id,control] of [['views','winter-controls'],['light','winter-light']]){buttons[id].setAttribute('aria-expanded','false');buttons[id].setAttribute('aria-controls',control)}
   buttons.sound.setAttribute('aria-pressed','false');buttons.director.setAttribute('aria-pressed','false');
   const restore=document.createElement('button');restore.type='button';restore.id='gd-restore';restore.hidden=true;restore.setAttribute('aria-label','Mostra comandi');restore.innerHTML=svg('up')+' Comandi';
   const header=document.createElement('div');header.className='gd-panel-heading';header.innerHTML='<span>Scegli dove andare</span><button class="gd-close" type="button">Chiudi</button>';
   function group(title,nodes){
    const wrap=document.createElement('section'),h=document.createElement('h2'),grid=document.createElement('div');
    h.className='gd-group-title';h.textContent=title;grid.className='gd-grid';wrap.append(h,grid);nodes.forEach(n=>grid.append(n));return wrap;
   }
   const shots=$$('[data-shot]',nav),places=$$('[data-town],[data-festival],[data-santa]',nav),info=$('details',nav);
   const photoProxy=document.createElement('button');photoProxy.type='button';photoProxy.textContent='Vista pulita';photoProxy.title='Nascondi i comandi e guarda il paesaggio';
   const first=group('Inquadrature',shots),second=group('Luoghi da visitare',places),third=group('Esperienza',[photoProxy]);original.director.classList.add('gd-direct');
   original.explore.classList.add('gd-direct');original.pause.classList.add('gd-direct');
   nav.prepend(header,first,second,third);
   nav.setAttribute('aria-label','Viste e luoghi');if(info)$('summary',info).textContent='Informazioni e versione leggera';
   body.append(dock,restore);
   let activePanel='',collapsed=false,last={};
   const setText=(el,v)=>{if(el.textContent!==v)el.textContent=v};
   const setIcon=(id,n)=>{if(last[id+'Icon']!==n){buttons[id].querySelector('svg').outerHTML=svg(n);last[id+'Icon']=n}};
   function closePanel(focus=false){
    const was=activePanel;activePanel='';if(body.classList.contains('gd-views'))body.classList.remove('gd-views');if(light.open)light.open=false;
    buttons.views.setAttribute('aria-expanded','false');buttons.light.setAttribute('aria-expanded','false');
    if(focus&&was)buttons[was].focus({preventScroll:true});
   }
   function panel(which){
    if(activePanel===which){closePanel();return}
    closePanel();activePanel=which;
    if(which==='views'){body.classList.add('gd-views');nav.scrollTop=0;buttons.views.setAttribute('aria-expanded','true')}
    else{light.open=true;buttons.light.setAttribute('aria-expanded','true')}
   }
   function collapse(value){
    collapsed=value;closePanel();dock.hidden=value;restore.hidden=!value;
    if(value)restore.focus({preventScroll:true});else buttons.views.focus({preventScroll:true});
   }
   buttons.director.onclick=()=>{closePanel();const active=window.__ride?.info?.().director??body.classList.contains('director');if(window.__ride?.setDirector)window.__ride.setDirector(!active);else if(active)$('#winter-exit')?.click();else original.director.click();original.pause.textContent='Pausa';sync()};
   buttons.views.onclick=()=>panel('views');buttons.light.onclick=()=>panel('light');
   buttons.explore.onclick=()=>{closePanel();original.explore.click()};
   buttons.sound.onclick=()=>{original.sound.click();sync()};
   buttons.pause.onclick=()=>{original.pause.click();sync()};
   const exitExplore=$('[data-explore-exit]');if(exitExplore)exitExplore.addEventListener('click',()=>requestAnimationFrame(()=>{if(!body.classList.contains('explore-mode')){if(collapsed)collapse(false);panel('views')}}));
   $('#gd-collapse',dock).onclick=()=>collapse(true);restore.onclick=()=>collapse(false);
   $('.gd-close',header).onclick=()=>closePanel(true);
   light.addEventListener('toggle',()=>{if(!light.open&&activePanel==='light'){activePanel='';buttons.light.setAttribute('aria-expanded','false')}});
   photoProxy.onclick=()=>{closePanel();original.photo.click()};
   for(const b of [...shots,...places,original.director]){
    b.addEventListener('click',()=>{if(b.disabled&&!places.includes(b))return;shots.forEach(x=>x.removeAttribute('aria-current'));places.forEach(x=>x.removeAttribute('aria-current'));if(b!==original.director)b.setAttribute('aria-current','true');if(shots.includes(b))original.pause.textContent='Pausa';closePanel();});
   }
   document.addEventListener('pointerdown',e=>{if(activePanel&&!dock.contains(e.target)&&!nav.contains(e.target)&&!light.contains(e.target))closePanel()});
   document.addEventListener('keydown',e=>{if(e.key==='Escape'&&activePanel){e.preventDefault();e.stopImmediatePropagation();closePanel(true)}},true);
   for(const el of [dock,restore])el.addEventListener('pointerdown',e=>e.stopPropagation());
   function sync(){
    const read=s=>$(s,hud)?.textContent?.trim()||'';
    const info=window.__ride?.info?.(),director=info?.director??body.classList.contains('director');
    const name=director?'Regia automatica':read('.gl-name');let time=read('.gl-time'),speed=read('.gl-kmh');if(director&&Number.isFinite(info?.hour)){let minutes=((Math.floor(info.hour*60)%1440)+1440)%1440;time=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')}if(director&&Number.isFinite(info?.speed))speed=String(Math.round(info.speed*3.6));
    const busy=places.find(b=>b.disabled);
    const santa=$('#santa-visual-caption',nav);setText($('#gd-station',dock),santa&&!santa.hidden?santa.textContent.trim():busy&&busy.textContent!=='Stazione'?busy.textContent.trim():name||'In viaggio');
    setText($('#gd-trip',dock),[time,speed?speed+' km/h':''].filter(Boolean).join(' · '));
    buttons.director.setAttribute('aria-pressed',String(director));buttons.director.setAttribute('aria-label',director?'Ferma regia automatica':'Avvia regia automatica');
    let sound=original.sound.getAttribute('aria-pressed')==='true';
    buttons.sound.setAttribute('aria-pressed',String(sound));buttons.sound.setAttribute('aria-label',sound?'Disattiva audio':'Attiva audio');buttons.sound.disabled=original.sound.disabled;setIcon('sound',sound?'sound':'mute');
    let paused=original.pause.textContent.trim()==='Riprendi';setText($('span',buttons.pause),paused?'Riprendi':'Pausa');setIcon('pause',paused?'play':'pause');
    buttons.pause.disabled=original.pause.disabled;buttons.explore.disabled=original.explore.disabled;
   }
   // One small DOM update at most twice a second; never hook the render loop.
   const modeObserver=new MutationObserver(()=>{if(activePanel&&body.matches('.photo,.explore-mode'))closePanel()});
   modeObserver.observe(body,{attributes:true,attributeFilter:['class']});
   const sizeObserver=new ResizeObserver(()=>{if(!collapsed&&dock.offsetHeight)document.documentElement.style.setProperty('--gd-dock-height',dock.offsetHeight+'px')});
   sizeObserver.observe(dock);
   body.classList.add('gd-ui');dock.hidden=false;sync();setInterval(sync,500);
  }catch(error){console.warn('Comandi compatti non disponibili',error);body.classList.remove('gd-ui')}
 }
 // Original app reveals the controls only when the world has loaded.
 const nav=$('#winter-controls');
 if(nav){const observer=new MutationObserver(()=>{init();if(initialized)observer.disconnect()});observer.observe(nav,{attributes:true,attributeFilter:['hidden']});init();}
})();
