const $=s=>document.querySelector(s),board=$('section'),sheet=$('dialog'),field=$('textarea'),article=$('article'),q=$('input'),fav=$('#fav'),action=$('#action'),leave=$('#leave')
let key='lodowka-v1';const papers=['#fff1c8','#ffe0c9','#fff8e4','#dfecdf','#fff1ce','#fce0d6','#f8efd2']
let data=JSON.parse(localStorage.getItem(key))||initial.map(text=>({text,liked:false})),only=false,current
function save(next){
 try{localStorage.setItem(key,JSON.stringify(next));data=next;window.dispatchEvent(new Event('recipechange'));return true}
 catch{alert('Nie udało się zapisać. Skopiuj treść przed zamknięciem.');return false}
}
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ł','l')
function picture(i,title){
 const name=norm(title.trim())
 if(initial[i] && norm(initial[i].split('\n')[0].trim())===name)return i
 const exact=initial.findIndex(t=>norm(t.split('\n')[0].trim())===name)
 return exact<0?57+i%7:exact
}
function draw(){
 board.replaceChildren();fav.setAttribute('aria-pressed',only)
 data.forEach(({text,liked,deleted},i)=>{
 if(deleted)return
 if(only&&!liked||!norm(text).includes(norm(q.value.trim())))return
 const [title,...lines]=text.split('\n'),card=document.createElement('div')
 card.className='note'
 let pic=picture(i,title)
 card.style.cssText='--paper:'+papers[i%7]+';--r:'+[-2,1.6,-1,1.3,-1.7,2][i%6]+'deg;--m:'+['#ed4934','#279f90','#f7b522','#e44a36','#349d91'][i%5]+';--ink:'+['#b0402e','#387565','#ad392d','#326959'][i%4]+';--food:url(dishes/'+pic+'.webp)'
 card.innerHTML='<button class=open><span class=copy><h2></h2><span class=preview></span></span></button><i></i><button class=like><svg><use href="#heart"/></svg></button>'
 card.querySelector('h2').textContent=title
 card.querySelector('.preview').textContent=lines.map(l=>l.trim().replace(/^[*–-]\s*/,'')).filter(Boolean).join('\n')
 card.firstChild.onclick=e=>show(i,e)
 let like=card.lastChild;like.setAttribute('aria-label','Ulubione – '+title);like.setAttribute('aria-pressed',liked)
 like.onclick=()=>{let next=data.slice();next[i]={text,liked:!liked};if(save(next))draw()}
 board.append(card)
 })
 if(!board.children.length)board.textContent=data.every(r=>r.deleted)?'Wszystkie kartki są w koszu. Przywrócisz je przez ikonę pudełka.':only&&!q.value?'Dotknij serduszka na karteczce, aby dodać ją do ulubionych.':'Brak pasujących przepisów.'
}
function mode(edit){
 sheet.classList.toggle('edit',edit);action.textContent=edit?'Zapisz':'Edytuj';leave.textContent=edit?'Anuluj':'Zamknij'
 sheet.scrollTop=0;keepAwake()
 if(edit){field.value=data[current]?.text||'';field.focus();field.setSelectionRange(0,0)}
 else{
 let [title,...lines]=data[current].text.split('\n')
 article.replaceChildren();let h=document.createElement('h2');h.textContent=title;article.append(h)
 let photo=document.createElement('img');photo.src='dishes/'+picture(current,title)+'.webp';photo.alt='';h.prepend(photo)
 for(let part of lines.join('\n').trim().split(/(https?:\/\/[^\s]+)/g)){
 if(part.startsWith('http')&&/^https?:\/\//.test(part)){let link=document.createElement('a');link.href=link.textContent=part;link.target='_blank';link.rel='noopener noreferrer';article.append(link)}
 else article.append(part)
 }
 }
}
function show(i,e){
 current=i;sheet.style.setProperty('--paper',papers[i%7]);sheet.style.setProperty('--origin',e.clientX+'px '+e.clientY+'px')
 sheet.showModal();mode(i===data.length)
}
leave.onclick=()=>{
 if(sheet.classList.contains('edit')){
 if(field.value!==(data[current]?.text||'')&&!confirm('Odrzucić zmiany?'))return
 if(data[current])return mode(false)
 }
 sheet.close()
}
sheet.oncancel=e=>{e.preventDefault();leave.click()}
action.onclick=()=>{
 if(!sheet.classList.contains('edit'))return mode(true)
 let text=field.value.trim();if(!text){field.focus();return}
 let fresh=current===data.length,next=data.slice();next[current]={text,liked:data[current]?.liked||false}
 if(!save(next))return
 if(fresh){only=false;q.value=''}
 sheet.close();draw();if(fresh)board.lastChild.scrollIntoView({block:'center'})
}
$('#add').onclick=e=>show(data.length,e)
q.oninput=draw;fav.onclick=()=>{only=!only;draw()};draw()

$('#trash').onclick=()=>{
 const r=data[current]
 if(!r||!confirm('Przenieść „'+r.text.split('\n')[0]+'” do kosza? Przywrócisz przepis przez ikonę pudełka → Kosz.'))return
 const next=data.slice();next[current]={...r,deleted:true}
 if(save(next)){sheet.close();draw()}
}

const sun=$('#sun')
let lock=null,requesting=false,enabled=true
function reading(){return enabled&&sheet.open&&!sheet.classList.contains('edit')&&!document.hidden}
function showLock(active){
 sun.setAttribute('aria-pressed',String(active))
 sun.title=active?'Ekran pozostanie włączony. Dotknij, by wyłączyć.':'Nie wygaszaj ekranu'
}
async function keepAwake(){
 if(!reading()){
  const previous=lock;lock=null;showLock(false)
  if(previous)await previous.release().catch(()=>{})
  return
 }
 if(lock||requesting||!navigator.wakeLock)return
 requesting=true
 try{
  const token=await navigator.wakeLock.request('screen')
  if(!reading()||token.released){await token.release();return}
  lock=token;showLock(true)
  token.addEventListener('release',()=>{if(lock===token){lock=null;showLock(false)}},{once:true})
 }catch{showLock(false)}
 finally{requesting=false}
}
sun.onclick=async()=>{
 enabled=!lock
 await keepAwake()
 if(enabled&&!lock)alert('Telefon nie zezwolił na utrzymanie włączonego ekranu. Sprawdź tryb oszczędzania baterii.')
}
sheet.addEventListener('close',()=>{enabled=true;keepAwake()})
document.addEventListener('visibilitychange',keepAwake)
window.addEventListener('pageshow',keepAwake)
window.addEventListener('pagehide',()=>{if(lock)lock.release().catch(()=>{})})
