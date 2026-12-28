const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)],root=document.body.dataset.root||'',html=document.documentElement
const still=matchMedia('(prefers-reduced-motion:reduce)').matches,mouse=matchMedia('(hover:hover) and (pointer:fine)').matches,F=window.FILM||{}
const known=s=>typeof s==='string'&&Object.hasOwn(F,s)&&!!F[s].p
const store={get(){try{const a=JSON.parse(localStorage.getItem('brz-picks')||'[]');return Array.isArray(a)?a.filter(known).slice(-12):[]}catch{return[]}},set(a){try{localStorage.setItem('brz-picks',JSON.stringify(a))}catch{}}}

// a loop lives only while it is the one being looked at; the still picture stays until real frames arrive
const conn=navigator.connection,thin=still||!!conn&&(conn.saveData||/2g|3g/.test(conn.effectiveType||''))
const wake=(box,src)=>{const v=document.createElement('video');v.muted=v.defaultMuted=v.loop=v.playsInline=true;v.setAttribute('muted','');v.setAttribute('playsinline','');v.disablePictureInPicture=true;v.preload='auto';v.setAttribute('aria-hidden','true');v.tabIndex=-1;v.addEventListener('playing',()=>requestAnimationFrame(()=>v.classList.add('on')),{once:true});v.src=src;box.append(v);v.play().catch(()=>{});return v}
const sleep=v=>{if(!v)return;v.pause();v.removeAttribute('src');v.load();v.remove()}

// home on phones and tablets: the opening is a film of the 3D room, then one swipe row per style
let handOn=false
const hand=()=>{
  if(handOn)return;handOn=true
  const box=$('.hand'),stage=$('.open .stage',box),shots=$$('[data-loop]',box),chips=$('.chips',box),links=$$('a',chips),parts=links.map(a=>$(a.hash,box))
  let top=null,now=null,vid=null,timer=0,busy=false
  const near=new Set
  const pick=()=>{timer=0;if(thin||document.hidden)return;const cy=innerHeight*.5,cx=innerWidth/2;let best=null,d=1e9
    for(const a of near){const q=$('.pane',a).getBoundingClientRect(),vis=Math.min(q.bottom,innerHeight)-Math.max(q.top,0);if(vis<q.height*.55&&vis<innerHeight*.5||q.left<-q.width*.35||q.right>innerWidth+q.width*.35)continue
      const k=Math.abs(q.top+q.height/2-cy)+Math.abs(q.left+q.width/2-cx)*.8;if(k<d){d=k;best=a}}
    if(best===now)return;sleep(vid);vid=null;now=best;if(best)vid=wake($('.pane',best),best.dataset.loop)}
  const soon=()=>{clearTimeout(timer);timer=setTimeout(pick,160)}
  const io=new IntersectionObserver(es=>{for(const e of es)e.isIntersecting?near.add(e.target):near.delete(e.target);soon()},{threshold:[0,.5]});shots.forEach(a=>io.observe(a))
  addEventListener('scroll',soon,{passive:true});$$('.lane',box).forEach(l=>l.addEventListener('scroll',soon,{passive:true}))
  new IntersectionObserver(([e])=>{if(thin)return;if(e.isIntersecting){if(!top)top=wake(stage,'media/m/hero.mp4');else top.play().catch(()=>{})}else top?.pause()},{threshold:.05}).observe(stage)
  // which style is under the bar
  const mark=i=>links.forEach((a,k)=>{if(k!==i){a.removeAttribute('aria-current');return}if(a.hasAttribute('aria-current'))return;a.setAttribute('aria-current','true');const q=a.getBoundingClientRect(),w=chips.getBoundingClientRect();chips.scrollBy({left:q.left+q.width/2-w.left-w.width/2,behavior:still?'auto':'smooth'})})
  const spy=()=>{busy=false;const y=innerHeight*.42;mark(parts.findIndex(s=>{const q=s.getBoundingClientRect();return q.top<=y&&q.bottom>y}))}
  addEventListener('scroll',()=>{if(!busy){busy=true;requestAnimationFrame(spy)}},{passive:true})
  links.forEach((a,i)=>a.addEventListener('click',e=>{e.preventDefault();parts[i].scrollIntoView({behavior:still?'auto':'smooth',block:'start'});history.replaceState(history.state,'',a.hash)}))
  addEventListener('resize',soon);spy()
  const back=()=>{if(document.hidden){top?.pause();vid?.pause()}else{if(top&&stage.getBoundingClientRect().bottom>0)top.play().catch(()=>{});vid?.play().catch(()=>{});soon()}}
  document.addEventListener('visibilitychange',back);addEventListener('pageshow',e=>{if(e.persisted)back()})
  // phones on low power refuse to autoplay until the first touch
  addEventListener('touchend',()=>{for(const v of[top,vid])if(v?.paused&&v.getBoundingClientRect().bottom>0)v.play().catch(()=>{})},{once:true,passive:true})
}

// home on a computer: the 3D room; anything that can't run it gets the page above
if($('#world')){
  let w=null
  const flat=()=>{html.classList.remove('deep');hand()}
  const can=()=>{try{const g=document.createElement('canvas').getContext('webgl2');const ok=!!g;g?.getExtension('WEBGL_lose_context')?.loseContext();return ok}catch{return false}}
  if(html.classList.contains('deep')&&can())import('./world.js').then(m=>{w=m.start();window.__world=w}).catch(e=>{console.error(e);flat()});else flat()
  addEventListener('flat',flat)
  $$('.route a').forEach(a=>a.addEventListener('click',e=>{if(!w||!html.classList.contains('deep'))return;e.preventDefault();w.jump(a.dataset.go)}))
}

// other pages: the film on screen lights the whole page
const glow=$('#glow')
if(glow){
  const g=glow.getContext('2d',{willReadFrequently:true});let src=null,n=0
  const paint=()=>{if(!src||(src.tagName==='VIDEO'?src.readyState<2:!src.complete||!src.naturalWidth))return
    g.globalAlpha=n?.12:1;try{g.drawImage(src,0,0,24,14)}catch{return}if(n++%4)return
    const d=g.getImageData(0,0,24,14).data;let r=0,G=0,b=0;for(let i=0;i<d.length;i+=16){r+=d[i];G+=d[i+1];b+=d[i+2]}const m=Math.max(r,G,b)||1,lo=Math.min(r,G,b)/m,k=Math.min(1,(1-lo)*1.5+.08)
    const f=x=>Math.round(235*(1-k*.75*(1-(x/m-lo)/(1-lo||1))));html.style.setProperty('--lit',`rgb(${f(r)} ${f(G)} ${f(b)})`)}
  let lamp=false
  const light=e=>{if(!mouse){if(lamp||e.tagName==='VIDEO'||!e.complete||!e.naturalWidth)return;lamp=true;src=e;n=0;paint();return}src=e;if(still){n=0;setTimeout(paint,60)}}
  if(mouse)setInterval(()=>{if(!document.hidden&&!still)paint()},70)
  const player=$('.player video')
  if(player){const im=new Image;im.onload=()=>{light(im);if(src===im)paint()};im.src=player.poster;light(im);player.addEventListener('playing',()=>light(player));const seek=()=>{if(player.currentTime>0)light(player)};player.addEventListener('seeked',seek)}
  // cards run their own loop while they are on screen
  const cards=$$('.card a'),on=new Set,vis=new Set,max=mouse?6:1
  const run=a=>{if(on.has(a)||thin)return;on.add(a);wake($('.frame',a),`${root}media/c/${a.dataset.slug}.mp4`)}
  const halt=a=>{on.delete(a);sleep($('video',a))}
  let hover=null,q=0
  const pick=()=>{q=0;const mid=innerHeight/2,l=[...vis].map(a=>{const r=a.getBoundingClientRect();return[a===hover?-1:Math.abs(r.top+r.height/2-mid),a]}).sort((x,y)=>x[0]-y[0]).slice(0,max).map(x=>x[1]);[...on].forEach(a=>l.includes(a)||halt(a));l.forEach(run)
    if(!(player&&scrollY<innerHeight*.6)){const a=hover||l[0];if(a)light($('video.on',a)||$('img',a))}else if(src!==player&&player.currentTime>0)light(player)}
  const soon=()=>{if(!mouse){clearTimeout(q);q=setTimeout(pick,180)}else q||(q=setTimeout(pick,140))}
  if(cards.length){const io=new IntersectionObserver(es=>{es.forEach(e=>e.isIntersecting?vis.add(e.target):vis.delete(e.target));soon()},{threshold:.35});cards.forEach(a=>io.observe(a));addEventListener('scroll',soon,{passive:true})
    if(mouse)cards.forEach(a=>{a.addEventListener('pointerenter',()=>{hover=a;soon()});a.addEventListener('pointerleave',()=>{if(hover===a)hover=null})})
    setInterval(()=>{if(!document.hidden)soon()},1500)
    addEventListener('pagehide',()=>[...on].forEach(halt));addEventListener('pageshow',e=>e.persisted&&soon())}
  const cur=$('.cats [aria-current]');if(cur){const b=cur.parentElement,q=cur.getBoundingClientRect(),w=b.getBoundingClientRect();if(b.scrollWidth>b.clientWidth)b.scrollLeft+=q.left+q.width/2-w.left-w.width/2}
}

// order: the choices write the message as you go
const form=$('#order')
if(form){
  const l=new URLSearchParams(location.search).get('like');if(l&&known(l)){form.for.value=F[l].p;const a=store.get();if(!a.includes(l))store.set([...a,l]);history.replaceState(null,'',location.pathname)}
  const box=$('.like'),ul=$('ul',box),said=$('.said'),view=$('.card-msg p')
  const text=()=>{const a=store.get(),n=form.note.value.trim(),s=form.shape.value,m=form.len.value;return[`سلام، یه ویدیو می‌خوام برای ${form.for.selectedOptions[0].text}.`,`قاب ${s==='هر دو'?'عمودی و افقی':s}، ${m==='بلندتر'?'بلندتر از یک دقیقه':`حدود ${m}`}.`,n,a.length?`شبیه ${a.map(s=>`«${F[s].t}»`).join('، ')}.`:''].filter(Boolean).join('\n')}
  const draw=()=>{view.textContent=text()}
  const likes=()=>{const a=store.get();box.hidden=!a.length;ul.replaceChildren(...a.map(s=>{const li=document.createElement('li'),im=new Image,b=document.createElement('button');im.src=`${root}media/t/${s}.webp`;im.alt=F[s].t;b.type='button';b.setAttribute('aria-label',`برداشتن «${F[s].t}»`);b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';b.onclick=()=>{store.set(store.get().filter(x=>x!==s));likes();($('button',ul)||form.note).focus()};li.append(im,b);return li}));draw()
    const s=a.at(-1)||'janja-night';const im=new Image;im.onload=()=>{const c=$('#glow'),g=c.getContext('2d',{willReadFrequently:true});g.globalAlpha=1;g.drawImage(im,0,0,24,14)};im.src=`${root}media/t/${s}.webp`}
  const copy=async()=>{const t=text();try{await navigator.clipboard.writeText(t)}catch{const x=document.createElement('textarea');x.value=t;x.style.cssText='position:fixed;opacity:0';document.body.append(x);x.select();const ok=document.execCommand('copy');x.remove();if(!ok)throw 0}}
  form.addEventListener('input',()=>{said.textContent='';draw()})
  form.addEventListener('submit',async e=>{e.preventDefault();try{await copy();said.textContent='پیام کپی شد.'}catch{said.textContent='مرورگر اجازه‌ی کپی نداد. متن پیام رو از پیش‌نمایش انتخاب کن.'}})
  $$('[data-via]').forEach(a=>a.addEventListener('click',()=>{copy().then(()=>{said.textContent='متن پیام کپی هم شد؛ اگه توی چت نبود، همون‌جا بچسبونش.'}).catch(()=>{});const t=encodeURIComponent(text()),b=a.href.split('?')[0];a.href=a.dataset.via==='email'?`${b}?subject=${encodeURIComponent('سفارش ویدیو')}&body=${t}`:`${b}?text=${t}`}))
  addEventListener('pageshow',e=>{if(e.persisted)likes()});likes()
}

// the frame you click opens into the player
const slugOf=u=>(/\/work\/([^/]+)\//.exec(u)||[])[1],name=(im,v)=>{im.style.viewTransitionName=v}
addEventListener('click',e=>{const a=e.target.closest?.('.card a'),im=a&&$('img',a);if(!im||e.metaKey||e.ctrlKey)return;const p=$('.player');if(p)name(p,'none');name(im,'stage')})
addEventListener('pagereveal',e=>{const u=window.navigation?.activation?.from?.url,s=u&&slugOf(u);if(!e.viewTransition||!s||slugOf(location.href))return;const im=$(`.card [data-slug="${s}"] img`);if(im){name(im,'stage');e.viewTransition.finished.catch(()=>{}).then(()=>name(im,''))}})
addEventListener('pageshow',e=>{if(e.persisted){$$('.card img').forEach(i=>name(i,''));const p=$('.player');if(p)name(p,'')}})
