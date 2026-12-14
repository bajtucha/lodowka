function reconcile(base,local,remote){
 const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y)
 if(eq(local,remote))return 'same'
 if(eq(local,base))return 'download'
 if(eq(remote,base))return 'upload'
 return 'conflict'
}
;(()=>{
const client=window.makeClient('https://tbrhzxjtlfqranfybffs.supabase.co','sb_publishable_q2DL6Czg9Mvw37fwFTpROQ_f8C5SfxT',{auth:{storageKey:'lodowka-auth',detectSessionInUrl:false}})
const panel=$('#cloud'),btn=$('#family'),form=$('#signin'),line=$('#statusLine'),conflict=$('#conflict')
const stringify=JSON.stringify,defaults=initial.map(text=>({text,liked:false}))
let busy=false,uid=null,choice=null,pending=false,exiting=false
const status=(text,state)=>{line.textContent=text;btn.title=text;if(state)btn.dataset.state=state;else delete btn.dataset.state}
const baseline=()=>JSON.parse(localStorage.getItem(key+'-base'))||defaults
const remember=rows=>localStorage.setItem(key+'-base',stringify(rows))
function display(rows){
 localStorage.setItem(key,stringify(rows));data=rows;draw()
}
function reset(){
 pending=false;uid=null;key='lodowka-v1';data=JSON.parse(localStorage.getItem(key))||defaults
 form.hidden=false;$('#logged').hidden=true;choice=null;conflict.hidden=true
 status('Zaloguj się, by korzystać ze wspólnych przepisów i ulubionych.');draw()
}
async function sync(){
 if(busy||exiting||sheet.open||copies.open)return
 busy=true
 try{
 const {data:{session}}=await client.auth.getSession()
 if(!session){if(uid)reset();return}
 if(uid&&session.user.id!==uid){reset();return}
 if(!uid&&localStorage.getItem('lodowka-family-'+session.user.id)){
 uid=session.user.id;key='lodowka-family-'+uid
 display(JSON.parse(localStorage.getItem(key)))
 $('#logged').hidden=false;form.hidden=true
 }
 const snapshot=data
 const {data:row,error}=await client.from('lodowka').select('recipes,revision').eq('id',1).maybeSingle()
 if(error)throw error
 if(exiting||snapshot!==data||sheet.open||copies.open)return
 if(!row){reset();status('Konto nie ma dostępu do rodzinnej lodówki.','error');await client.auth.signOut({scope:'local'});return}
 const remote=parseCopy(stringify({format:'lodowka-v1',recipes:row.recipes}))
 if(!uid){
 uid=session.user.id
 key='lodowka-family-'+uid
 const prior=JSON.parse(localStorage.getItem(key))
 display(prior||snapshot)
 $('#logged').hidden=false;form.hidden=true
 }
 const local=data
 let plan=reconcile(baseline(),local,remote)
 if(choice&&choice.rev===row.revision&&choice.local===local&&choice.plan){
 plan=choice.plan
 if(plan==='join'){display(combine(remote,local));plan='upload'}
 }
 choice=null;conflict.hidden=true
 if(plan==='conflict'){
 choice={rev:row.revision,local};conflict.hidden=false
 status('Wybierz wersję. Tutaj: '+local.length+', w chmurze: '+remote.length+'.','error');return
 }
 if(plan==='download')display(remote)
 if(plan==='upload'){
 const sending=data
 const {data:updated,error:err}=await client.from('lodowka').update({recipes:sending}).eq('id',1).eq('revision',row.revision).select('revision').maybeSingle()
 if(err)throw err
 if(!updated){status('Wykryto inną zmianę. Sprawdzam ponownie…','busy');setTimeout(sync,500);return}
 remember(sending)
 if(data!==sending){setTimeout(sync,250);return}
 }else remember(remote)
 pending=false
 status('Zsynchronizowano · '+data.filter(r=>!r.deleted).length+' karteczek · '+new Date().toLocaleTimeString('pl-PL'),'ok')
 }catch{status('Brak synchronizacji. Sprawdź połączenie i spróbuj ponownie. Zmiany pozostają na urządzeniu.','error')}
 finally{busy=false}
}
form.onsubmit=async e=>{
 e.preventDefault();if(busy)return
 form.querySelector('button').disabled=true
 try{
 status('Logowanie…','busy')
 const {error}=await client.auth.signInWithPassword({email:form.elements[0].value.trim(),password:form.elements[1].value})
 if(error)throw error
 await sync()
 }catch{status('Nie udało się zalogować. Sprawdź adres, hasło i połączenie.','error')}
 finally{form.elements[1].value='';form.querySelector('button').disabled=false}
}
for(const [id,plan] of [['join','join'],['sendLocal','upload'],['take','download']]){
 $('#'+id).onclick=()=>{
 if(!choice||busy||!confirm('Zastosować wybraną wersję wspólnych przepisów?'))return
 localStorage.setItem(oldKey(),stringify({format:'lodowka-v1',recipes:data}))
 choice.plan=plan;sync()
 }
}
$('#logout').onclick=async()=>{
 if(busy)return
 if((pending||choice||stringify(data)!==stringify(baseline()))&&!confirm('Są różnice między listami. Wylogować się bez wysyłania zmian?'))return
 exiting=true
 const {error}=await client.auth.signOut({scope:'local'})
 if(!error)reset();else status('Nie udało się wylogować.','error')
 exiting=false
}
btn.onclick=()=>{panel.showModal();sync()}
$('#dismiss').onclick=()=>panel.close()
$('#retry').onclick=sync
window.addEventListener('recipechange',()=>{if(uid){pending=true;status('Czekam na zapis w chmurze…','busy');setTimeout(sync,150)}})
for(const el of [copies,sheet])el.addEventListener('close',()=>{if(uid)sync()})
window.addEventListener('online',sync)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})
window.addEventListener('storage',e=>{if(e.key==='lodowka-auth'&&!e.newValue&&uid){sheet.close();copies.close();reset()}else if(e.key===key&&e.newValue&&!sheet.open){data=JSON.parse(e.newValue);draw();if(copies.open)refreshCopies()}})
setInterval(()=>{if(uid&&!document.hidden)sync()},60000)
sync()
})()
