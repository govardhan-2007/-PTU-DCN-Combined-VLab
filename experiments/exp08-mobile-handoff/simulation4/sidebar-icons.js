const sidebarIcons={
 course:'<path d="M3 5h7l2 2h9v12H3z"/>',
 learning:'<path d="M12 6C9 3 5 4 3 5v13c3-1 6-1 9 2 3-3 6-3 9-2V5c-2-1-6-2-9 1zM12 6v14"/>',
 simulations:'<rect x="3" y="4" width="18" height="14" rx="3"/><path d="m10 8 5 3-5 3zM8 21h8"/>',
 handoff:'<path d="M3 8h15m-4-4 4 4-4 4M21 16H6m4-4-4 4 4 4"/>',
 home:'<path d="m3 11 9-8 9 8M6 10v10h12V10M10 20v-7h4v7"/>',
 move:'<circle cx="6" cy="17" r="3"/><path d="M6 14V8h13m-4-4 4 4-4 4"/>',
 discover:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5M8 10h4m-2-2v4"/>',
 register:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2m-6 9 2 2 4-5"/>',
 incoming:'<path d="M4 13v7h16v-7M12 3v12m-5-5 5 5 5-5"/>',
 wrap:'<rect x="2" y="6" width="20" height="12" rx="6"/><path d="M12 6v12"/>',
 tunnel:'<path d="M3 18V11a9 9 0 0 1 18 0v7M7 18v-7a5 5 0 0 1 10 0v7M2 18h6m8 0h6"/>',
 deliver:'<path d="m3 7 9-4 9 4v10l-9 4-9-4zM3 7l9 5 9-5M12 12v9"/>',
 reply:'<path d="m9 5-6 6 6 6m-6-6h10a7 7 0 0 1 7 7"/>',
 return:'<path d="M5 8a8 8 0 1 1-1 8M5 3v6h6"/>'
};
const sideIcon=name=>`<svg class="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${sidebarIcons[name]||sidebarIcons.handoff}</svg>`;
function decorateSidebar(){
 const course=document.querySelector('.course');if(!course)return;
 for(const [selector,icon,label] of [['h3','course','Course'],['[data-exit="learning"]','learning','Learning path'],['[data-exit="simulations"]','simulations','Simulation lab'],['h4','handoff','04. Mobile handoff']]){
   const el=course.querySelector(selector);if(!el)continue;
   if(icon==='course'){el.innerHTML=sideIcon(icon)+`<span>${label}</span><small>10 steps</small>`;}
   else el.innerHTML=sideIcon(icon)+`<span>${label}</span>`;
 }
}
function decorateSteps(){document.querySelectorAll('#lessons [data-step]').forEach(b=>{const name=steps[Number(b.dataset.step)][0];b.innerHTML=sideIcon(name.toLowerCase())+`<span>${name}</span>`;});}
decorateSidebar();
decorateSteps();
new MutationObserver(decorateSteps).observe(document.querySelector('#lessons'),{childList:true});
