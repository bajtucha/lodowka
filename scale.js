function portionView(article, title, source) {
 const panel=document.createElement('div')
 panel.className='portions'
 panel.innerHTML='<div role="group" aria-label="Mnożnik porcji">Porcja '+['½','1','1½','2','3'].map(n=>'<button type="button">×'+n+'</button>').join('')+'<input inputmode="decimal" aria-label="Własny mnożnik porcji, od 0,01 do 100" placeholder="×…"></div><small role="status"></small><button type="button" hidden>Kopiuj przepis</button>'
 const custom=panel.querySelector('input'), msg=panel.querySelector('small'), copy=panel.lastChild
 const choices=[...panel.querySelectorAll('div button')], factors=[.5,1,1.5,2,3]
 const body=document.createElement('span')
 article.append(panel,body)
 function render(factor){
  const valid=factor>=.01&&factor<=100
  if(!valid)factor=1
  choices.forEach((b,i)=>b.setAttribute('aria-pressed',valid&&factor===factors[i]))
  body.replaceChildren()
  let count=0
  for(const part of source.split(/(https?:\/\/[^\s]+)/g)){
   if(/^https?:\/\//.test(part)){
    const a=document.createElement('a')
    a.href=a.textContent=part;a.target='_blank';a.rel='noopener noreferrer';body.append(a)
   }else if(factor===1)body.append(part)
   else scaleAmounts(part,factor,(str,changed)=>{
    if(!changed)return body.append(str)
    const mark=document.createElement('mark');mark.textContent=str;body.append(mark);count++
   })
  }
  copy.hidden=!count
  copy.textContent='Kopiuj przepis'
  msg.textContent=!valid?'Wpisz mnożnik od 0,01 do 100. Widać oryginał.':factor===1?'':!count?'Nie rozpoznano ilości. Widać oryginał.':'×'+String(factor).replace('.',',')+' · Przeliczono tylko wyróżnione liczby. Sprawdź pozostałe składniki i ułamki jajek. Edycja otwiera oryginał.'
 }
 choices.forEach((b,i)=>b.onclick=()=>{custom.value='';render(factors[i])})
 custom.oninput=()=>render(Number(custom.value.trim().replace(',','.')))
 copy.onclick=async()=>{
  try{await navigator.clipboard.writeText(title+' (×'+(custom.value||factors[choices.findIndex(b=>b.getAttribute('aria-pressed')==='true')])+')\n\n'+body.textContent);copy.textContent='Skopiowano'}
  catch{copy.textContent='Zaznacz i skopiuj tekst ręcznie'}
 }
 render(1)
}

function scaleAmounts(text,factor,append){
 const fractions={'½':1/2,'¼':1/4,'¾':3/4,'⅓':1/3,'⅔':2/3,'⅛':1/8,'⅜':3/8,'⅝':5/8,'⅞':7/8}
 const qty='((?:\\d+[ \\t\\u00a0]+(?:i[ \\t\\u00a0]+)?)?\\d+/\\d+|(?:\\d+[ \\t\\u00a0]*)?[½¼¾⅓⅔⅛⅜⅝⅞]|\\d+(?:[.,]\\d+)?)'
 const pattern=new RegExp('(?<![\\p{L}\\d/.,×])'+qty+'(?:([ \\t]*[–—-][ \\t]*)'+qty+')?(?![\\d/])','gu')
 const units=/^\s*(?:kub(?:ki|ek|ków)|nigiri|rol(?:ki|ka|ek)|kost|kg|g|gr|dag|dkg|mg|ml|cl|dl|l|litr\p{L}*|szkl(?:ank\p{L}*)?|łyż\p{L}*|szt(?:uk\p{L}*)?|kost(?:ka|ki|ek|kę)|opak\p{L}*|op|pusz\p{L}*|szczypt\p{L}*|ząb\p{L}*|ząbek|garś\p{L}*|garści|pęcz\p{L}*|saszet\p{L}*|plastr\p{L}*|krop(?:la|le|li)|jaj\p{L}*|żółt\p{L}*|biał(?:ko|ka|ek)|jabł\p{L}*|banan\p{L}*|cebul\p{L}*|marchew\p{L}*|ziemniak\p{L}*|cytryn\p{L}*|pomidor\p{L}*|mąk\p{L}*|cukr\p{L}*|masł\p{L}*|śmietan\p{L}*|mlek\p{L}*|wody|oleju|drożdży|soli|kakao|pestek)(?!\p{L})/iu
 function calc(s){
  const bits=s.replace(/\s*i\s*/g,' ').replace(/([½¼¾⅓⅔⅛⅜⅝⅞])/,' $1').trim().split(/\s+/)
  let n=0
  for(const bit of bits){
   const [a,b]=bit.replace(',','.').split('/')
   if(b!==undefined&&(+b<2||+b>16||+a>=+b))return null
   n+=fractions[bit]??Number(a)/(b||1)
  }
  n*=factor
  if(!Number.isFinite(n)||n<=0)return null
  for(const [glyph,v] of Object.entries(fractions))if(Math.abs(n%1-v)<1e-8)return (Math.floor(n)||'')+glyph
  return String(+n.toPrecision(10)).replace('.',',')
 }
 let last=0
 for(const m of text.matchAll(pattern)){
  const end=m.index+m[0].length
  const rest=text.slice(end,end+60).split('\n')[0]
  const before=text.slice(text.lastIndexOf('\n',m.index-1)+1,m.index)
  const row=/^\s*[-*•]?\s*(?:cukier|białka|mąka|mleko|masło|jajka|żółtka|drożdże|woda|sól|olej)\s*:?\s+[\d\s.,]*$/iu.test(before)&&/^[\d\s.,]*$/.test(text.slice(end).split('\n',1)[0])
  if(!row&&/\d[ \u00a0]$/.test(before)&&/^\d{3}(?!\d)/.test(m[0]))continue
  if((!row&&!units.test(rest))||/(?:typ|nr|krok|rozmiar)\s*$/iu.test(text.slice(Math.max(0,m.index-15),m.index)))continue
  const a=calc(m[1]), b=m[3]&&calc(m[3])
  if(!a||m[3]&&!b)continue
  append(text.slice(last,m.index));append(a+(b?m[2]+b:''),true);last=end
 }
 append(text.slice(last))
}
