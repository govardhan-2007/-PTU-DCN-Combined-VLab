
(()=>{
const panel=document.querySelector('.mobile-nav-panel'),toggle=document.querySelector('.mobile-nav-toggle');
if(!panel||!toggle)return;
const close=()=>{panel.classList.remove('open');toggle.setAttribute('aria-expanded','false')};
window.syncMobinetNavigation=(route,mode)=>{
 const section=route==='sim'?'simulations':route==='player'?'learning':route;
 panel.querySelectorAll('[data-route]').forEach(b=>{
  const active=b.dataset.route===section;
  b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 });
 panel.querySelectorAll('[data-open-sim]').forEach(b=>{
  const active=route==='sim'&&b.dataset.openSim===mode;
  b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 });
 document.querySelectorAll('.main-nav .nav-link').forEach(b=>{if(b.classList.contains('active'))b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
};
panel.addEventListener('click',e=>{if(e.target.closest('[data-route],[data-open-sim]'))close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.classList.contains('open')){close();toggle.focus()}});
})();
