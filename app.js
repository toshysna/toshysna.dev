const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)];
const menu=$('nav'),toggle=$('#toggle'),more=$('#more'),dialog=$('dialog');
function openMenu(open){menu.classList.toggle('open',open);toggle.ariaExpanded=String(open)}
toggle.onclick=()=>openMenu(!menu.classList.contains('open'));
document.addEventListener('click',e=>{if(!toggle.contains(e.target))openMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')openMenu(false)});
const nav=all('nav a');
function active(){
 const current=nav.filter(a=>$(a.hash).getBoundingClientRect().top<=112).pop();
 nav.forEach(a=>a.classList.toggle('active',a===current))
}
addEventListener('scroll',active,{passive:true});active();
const filters=all('.filters button');
filters.forEach((b,i)=>b.onclick=()=>{
 filters.forEach(f=>f.ariaPressed=String(f===b));
 all('article').forEach((a,j)=>a.hidden=i===0?j>=4:i!==1&&a.dataset.cat!==b.textContent);
 more.hidden=i!==0
});
more.onclick=()=>{filters[1].click();all('.project')[4].focus({preventScroll:true});all('article')[4].scrollIntoView({block:'start'})};
all('.project').forEach(b=>b.onclick=()=>{
 $('#detail').replaceChildren(b.parentElement.querySelector('template').content.cloneNode(true));
 dialog.showModal();dialog.scrollTop=0
});
$('#close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
// Load the original animation only on request.
let animation;
dialog.addEventListener('close',()=>{animation?.cleanup();animation=null});
dialog.addEventListener('click',async e=>{
 const button=e.target;
 if(button.id!=='demoButton')return;
 button.disabled=true;button.textContent='Chargement…';
 try{
 if(!window.rive)await new Promise((ok,fail)=>{
 const script=document.createElement('script');
 script.src='https://cdn.jsdelivr.net/npm/@rive-app/canvas@2.31.6';
 script.onload=ok;script.onerror=fail;document.head.append(script)
 });
 if(!dialog.open||!button.isConnected)return;
 const canvas=document.createElement('canvas');canvas.id='riveDemo';button.after(canvas);
 const player=animation=new rive.Rive({src:'toshysna.riv',canvas,autoplay:true,stateMachines:'State Machine 1',layout:new rive.Layout({fit:rive.Fit.Contain,alignment:rive.Alignment.Center}),onLoad:()=>{player.resizeDrawingSurfaceToCanvas();button.remove();canvas.scrollIntoView({block:'nearest'})},onLoadError:()=>{canvas.remove();button.textContent='Animation indisponible. Voir le portfolio Rive.'}});
 }catch{button.textContent='Animation indisponible. Voir le portfolio Rive.'}
});
