
(()=>{
const panel=document.querySelector('#siteNavigation'),toggle=document.querySelector('.mobile-nav-toggle'),closeButton=panel.querySelector('.mn-close');
let backdrop=null;
function close(focus=false){panel.classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Open navigation');backdrop?.remove();backdrop=null;document.body.style.overflow='';if(focus)toggle.focus()}
function open(){panel.classList.add('open');toggle.setAttribute('aria-expanded','true');toggle.setAttribute('aria-label','Close navigation');backdrop=document.createElement('div');backdrop.style.cssText='position:fixed;inset:0;background:#0d1d354f;z-index:399;backdrop-filter:blur(2px)';backdrop.onclick=()=>close(true);document.body.append(backdrop);document.body.style.overflow='hidden';(closeButton.getClientRects().length?closeButton:panel.querySelector("[data-route]")).focus()}
// Replace the original toggle handler with the shared site drawer.
toggle.onclick=null;
toggle.addEventListener('click',e=>{e.stopImmediatePropagation();panel.classList.contains('open')?close(true):open()},true);
closeButton.onclick=()=>close(true);
const sub=panel.querySelector('.menu-submenu-toggle'),subMain=sub.parentElement;
sub.onclick=null;sub.addEventListener('click',e=>{e.stopImmediatePropagation();const on=subMain.classList.toggle('open');sub.setAttribute('aria-expanded',String(on));sub.setAttribute('aria-label',on?'Hide simulations':'Show simulations')},true);
panel.addEventListener('click',e=>{if(e.target.closest('[data-route],[data-open-sim]'))close()});
document.addEventListener('keydown',e=>{if(!panel.classList.contains('open'))return;if(e.key==='Escape'){e.preventDefault();close(true)}if(e.key==='Tab'){const items=[...panel.querySelectorAll('button')].filter(b=>b.getClientRects().length);if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0].focus()}}});
window.syncMobinetNavigation=(route,mode)=>{
const section=route==='sim'?'simulations':route==='player'?'learning':route;
document.querySelectorAll('header.topbar [data-route]').forEach(b=>{const on=b.dataset.route===section;b.classList.toggle('active',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
panel.querySelectorAll('[data-open-sim]').forEach(b=>{const on=route==='sim'&&b.dataset.openSim===mode;b.classList.toggle('active',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
if(route==='sim'){subMain.classList.add('open');sub.setAttribute('aria-expanded','true');sub.setAttribute('aria-label','Hide simulations')}
};
window.syncMobinetNavigation(route,simMode);
})();
