'use strict';
const el=id=>document.getElementById(id), enc=new TextEncoder(), dec=new TextDecoder();
async function derive(password,salt) {
 const material=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:900000,salt},material,{name:'AES-GCM',length:256},false,['decrypt'])
}
async function load(id){
 const res=await fetch('./'+id+'.bin',{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
 if(!res.ok)throw Error('missing');return new Uint8Array(await res.arrayBuffer())
}
function decrypt(key,id,buf){return crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12),additionalData:enc.encode('family-v1/'+id),tagLength:128},key,buf.slice(12))}
let key,meta,idx=0,seq=0,url,model,mode='gallery',timer;
function updateMode(){clearTimeout(timer);const w=el('warning');if(w)w.hidden=true}

async function gallery(n){
 updateMode();const version=++seq;mode='gallery';idx=(n+40)%40;el('frame').hidden=true;el('album').hidden=false;
 el('gallery').setAttribute('aria-pressed',true);el('tour').setAttribute('aria-pressed',false);
 el('wait').textContent='Memuat…';el('photo').hidden=true;
 try{
 const id='p'+idx, data=await decrypt(key,id,await load(id));if(version!==seq)return;
 const old=url;url=URL.createObjectURL(new Blob([data],{type:'image/jpeg'}));el('photo').src=url;if(old)URL.revokeObjectURL(old);
 await el('photo').decode();if(version!==seq)return;
 el('caption').textContent=el('photo').alt=meta[idx];el('counter').textContent=String(idx+1).padStart(2,'0')+' / 40';
 [...el('list').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===idx));el('list').children[idx].scrollIntoView({block:'nearest',inline:'nearest'});
 el('wait').textContent='';el('photo').hidden=false
 }catch{if(version===seq)el('wait').textContent='Gambar gagal diverifikasi. Coba lagi.'}
}
async function tour(){
 updateMode();const v=++seq;
 try{
 if(!model){el('wait').textContent='Menyiapkan tur…';const data=await decrypt(key,'v',await load('v'));if(v!==seq)return;
 model=URL.createObjectURL(new Blob([data],{type:'text/html;charset=utf-8'}));el('frame').src=model}
 mode='tour';if(typeof window.setTimeout==='function')timer=window.setTimeout(()=>{try{if(!el('frame').contentWindow.__viewer?.ready)el('warning').hidden=false}catch{el('warning').hidden=false}},25000);el('album').hidden=true;el('frame').hidden=false;el('tour').setAttribute('aria-pressed',true);el('gallery').setAttribute('aria-pressed',false)
 }catch{el('wait').textContent='Tur gagal diverifikasi.'}
}
el('enter').onsubmit=async e=>{
 e.preventDefault();const b=el('enter').querySelector('button');if(b.disabled)return;b.disabled=true;
 el('error').textContent='Memeriksa…';let s=el('pass').value;el('pass').value='';
 try{const buf=await load('i'),k=await derive(s,buf.slice(0,32));s='';
 const labels=JSON.parse(dec.decode(await decrypt(k,'i',buf.slice(32))));if(labels.length!==40)throw Error();
 key=k;meta=labels;el('gate').hidden=true;el('app').hidden=false;el('error').textContent='';await gallery(0)
 }catch{el('error').textContent='Kata sandi salah atau data tidak dapat dibuka.'}finally{s='';b.disabled=false}
};
for(let j=0;j<40;j++){const b=document.createElement('button');b.textContent=String(j+1).padStart(2,'0');b.onclick=()=>gallery(j);el('list').append(b)}
el('tour').onclick=tour;el('gallery').onclick=()=>gallery(idx);el('prev').onclick=()=>gallery(idx-1);el('next').onclick=()=>gallery(idx+1);
function lock(){updateMode();++seq;el("app").hidden=true;el("gate").hidden=false;el("caption").textContent=el("photo").alt="";key=meta=null;for(const u of [url,model])if(u)URL.revokeObjectURL(u);el('frame').removeAttribute('src');el('photo').removeAttribute('src');location.reload()}
el('lock').onclick=lock;window.addEventListener('pageshow',e=>{if(e.persisted)lock()});
window.onkeydown=e=>{if(!key)return;if(e.key==='Escape')lock();else if(mode==='gallery'&&['ArrowLeft','ArrowRight'].includes(e.key))gallery(idx+(e.key==='ArrowLeft'?-1:1))};

let touch;
const stage=el('stage');
stage.addEventListener?.('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
stage.addEventListener?.('touchend',e=>{
 if(!touch||e.touches.length||!key||mode!=='gallery')return;
 const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;touch=null;
 if(Math.abs(dx)>55&&Math.abs(dx)>2*Math.abs(dy)&&(window.visualViewport?.scale||1)===1)gallery(idx+(dx<0?1:-1))
},{passive:true});
