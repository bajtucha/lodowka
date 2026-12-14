const copies=$('#copies'),message=$('#msg'),oldKey=()=>key+'-before-import'
let incoming
function parseCopy(raw){
 const obj=JSON.parse(raw)
 if(obj.format!=='lodowka-v1'||!Array.isArray(obj.recipes)||!obj.recipes.length)throw Error()
 return obj.recipes.map(r=>{
  if(typeof r?.text!=='string'||!r.text.trim()||typeof r.liked!=='boolean')throw Error()
  const item={text:r.text,liked:r.liked}
  if(r.deleted===true)item.deleted=true
  return item
 })
}
function combine(a,b){
 const result=a.map(r=>({...r}))
 for(const r of b){
  const found=result.find(x=>x.text===r.text)
  if(found){found.liked ||=r.liked;if(!r.deleted)delete found.deleted}
  else result.push({...r})
 }
 return result
}
function refreshCopies(){
 const active=data.filter(r=>!r.deleted)
 $('#count').textContent='Karteczki: '+active.length+' · Ulubione: '+active.filter(r=>r.liked).length
 $('#binCount').textContent=data.length-active.length
 const list=$('#removed');list.replaceChildren()
 data.forEach((r,i)=>{
  if(!r.deleted)return
  const row=document.createElement('div'),label=document.createElement('span'),restore=document.createElement('button')
  label.textContent=r.text.split('\n')[0]
  restore.textContent='Przywróć'
  restore.onclick=()=>{
   if(data[i]!==r)return refreshCopies()
   const next=data.slice();next[i]={text:r.text,liked:r.liked}
   if(save(next)){only=false;q.value='';draw();refreshCopies();message.textContent='Przywrócono: '+label.textContent}
  }
  row.append(label,restore);list.append(row)
 })
 if(!list.children.length)list.textContent='Kosz jest pusty.'
 $('#undo').hidden=!localStorage.getItem(oldKey())
 $('#review').hidden=true
}
$('#backup').onclick=()=>{$('#bin').open=false;refreshCopies();message.textContent='';copies.showModal()}
$('#done').onclick=()=>copies.close()
$('#download').onclick=()=>{
 const stamp=new Date().toISOString()
 const raw=JSON.stringify({format:'lodowka-v1',date:stamp,recipes:data},null,2)
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
 link.download='Lodowka-'+stamp.slice(0,19).replaceAll(':','-')+'.json'
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
 message.textContent='Sprawdź, czy plik jest w pobranych. Zachowaj go poza telefonem.'
}
$('#upload').onclick=()=>$('#file').click()
$('#file').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';$('#review').hidden=true
 if(!file)return
 try{
  incoming=parseCopy(await file.text())
  $('#details').textContent='W pliku jest '+incoming.length+' karteczek. Dołączenie zachowa obecne wpisy i doda nowe wersje osobno. Zastąpienie odtworzy dokładną kolejność i serduszka z pliku.'
  $('#review').hidden=false;message.textContent=''
 }catch{message.textContent='Nieprawidłowa kopia. Niczego nie zmieniono.'}
}
function applyCopy(next){
 try{localStorage.setItem(oldKey(),JSON.stringify({format:'lodowka-v1',recipes:data}))}
 catch{message.textContent='Za mało miejsca na bezpieczny import.';return}
 if(!save(next))return
 only=false;q.value='';draw();refreshCopies();message.textContent='Gotowe. Poprzedni stan można odzyskać do następnego importu.'
}
$('#merge').onclick=()=>applyCopy(combine(data,incoming))
$('#restore').onclick=()=>{if(confirm('Zastąpić wszystkie obecne karteczki i ulubione kopią z pliku?'))applyCopy(incoming)}
$('#undo').onclick=()=>{if(confirm('Przywrócić poprzedni stan listy?'))applyCopy(parseCopy(localStorage.getItem(oldKey())))}
if('serviceWorker' in navigator && location.protocol!=='file:'){
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>$('#offline').textContent='Wersja offline jest gotowa.').catch(()=>$('#offline').textContent='Tryb offline niedostępny.')
}
