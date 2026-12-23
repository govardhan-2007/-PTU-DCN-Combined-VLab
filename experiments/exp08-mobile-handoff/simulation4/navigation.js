
(()=>{const dialog=document.querySelector('#labMenu'),toggle=document.querySelector('#labMenuToggle');
if(!dialog||!toggle)return;
toggle.addEventListener('click',()=>{dialog.showModal();toggle.setAttribute('aria-expanded','true')});
document.querySelector('#labMenuClose').onclick=()=>dialog.close();
document.querySelector('#currentLab').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
dialog.addEventListener('close',()=>{toggle.setAttribute('aria-expanded','false');toggle.focus()});
dialog.querySelectorAll('[data-exit]').forEach(b=>b.addEventListener('click',()=>dialog.close()));
})();
