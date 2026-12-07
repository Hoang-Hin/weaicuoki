const params=new URLSearchParams(location.search);
let lang=params.get('lang');
if(lang!=='vi'&&lang!=='zh-Hant'){try{lang=localStorage.getItem('tv-lang')||'vi'}catch{lang='vi'}}
if(lang!=='zh-Hant')lang='vi';
try{localStorage.setItem('tv-lang',lang)}catch{}
const chinese=lang==='zh-Hant';
document.documentElement.lang=lang;
const pairs={"Mì bò hồng thiêu":"紅燒牛肉麵","Tiểu long bao":"小籠包","Cơm thịt kho":"滷肉飯","Trà sữa trân châu":"珍珠奶茶","Gà chiên muối tiêu":"鹽酥雞","Đá bào xoài":"芒果冰","Tô mì của bạn":"你的牛肉麵","Tô cơm của bạn":"你的滷肉飯","Xửng bánh của bạn":"你的小籠包蒸籠"};
try{const cart=JSON.parse(localStorage.getItem('tv-tour-cart')||'[]');if(Array.isArray(cart)){const m=chinese?pairs:Object.fromEntries(Object.entries(pairs).map(([v,z])=>[z,v]));let changed=false;for(const row of cart){if(typeof row?.name==='string'&&m[row.name]){row.name=m[row.name];changed=true}}if(changed)localStorage.setItem('tv-tour-cart',JSON.stringify(cart));}}catch{}
const root=document.getElementById('root');
function addSwitch(){const actions=root.querySelector('.tv-header-actions');if(!actions)return false;if(actions.querySelector('.tv-language'))return true;const u=new URL(location.href);u.searchParams.set('lang',chinese?'vi':'zh-Hant');const a=document.createElement('a');a.href=u.href;a.className='tv-language';a.hreflang=chinese?'vi':'zh-Hant';a.lang=chinese?'vi':'zh-Hant';a.title=chinese?'切換至越南文':'Chuyển sang tiếng Trung phồn thể';a.setAttribute('aria-label',a.title);a.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/></svg><span>'+(chinese?'VI':'繁中')+'</span>';actions.prepend(a);return true}
if(params.get('view')!=='explorer'){const observer=new MutationObserver(()=>{if(addSwitch())observer.disconnect()});observer.observe(root,{subtree:true,childList:true});}
await import(chinese?'./assets/index-DWPfIkfs.zh-Hant.js':'./assets/index-DWPfIkfs.js');
await import(chinese?'./field-notes.zh-Hant.js':'./field-notes.js?v=2');
addSwitch();
await import('./story-film.js?v=3');
await import('./assets/vendor/lenis-1.3.30.min.js');
await import('./continuity.js?v=1');


