'use strict';
function rideEstimate(v){
 const guests=Number(v.count)-Number(v.kids);
 if(guests<=0||v.count>6||!Number.isInteger(guests)||v.kids<0)return null;
 const rate=key=>Number((v[key]||'').split('-')[1]);
 const legs=v.round==='yes'?2:1;
 if(v.service==='airport'&&v.count<=3&&rate('area')>0)return rate('area')*guests*legs;
 if(v.service==='local'){
  const price=[8,13,18,23][Math.abs(rate('zone1')-rate('zone2'))];
  return price?price*guests*legs:null;
 }
 if(v.service==='tour'&&v.hours>=1&&v.hours<=24&&Number.isInteger(+v.hours))return 40*guests*v.hours;
 return null;
}
if(typeof module!=='undefined')module.exports=rideEstimate;
if(typeof document!=='undefined')(()=>{
 const el=id=>document.getElementById(id), form=el('rideForm'), t=(a,b)=>document.documentElement.lang==='es'?b:a;
 const controls=[...form.querySelectorAll('input,select')];
 const stay=new URLSearchParams(location.search).get('resort');
 if(stay==='sapphire-beach'||stay==='margaritaville'){
   el('area').value='6-25';
   el('hotel').value=stay==='sapphire-beach'?'Sapphire Beach':'Margaritaville Vacation Club';
 }
 const selected=new URLSearchParams(location.search).get('service');
 if(['airport','local','driver','tour','cruise','daily','weekly'].includes(selected))el('service').value=selected;
 const astToday=()=>new Date(Date.now()-14400000).toISOString().slice(0,10);
 const value=x=>x.tagName==='SELECT'?x.selectedOptions[0].textContent:x.value.trim().replace(/\s+/g,' ');
 const reference='TD-'+crypto.randomUUID().slice(0,8).toUpperCase();
 function refresh(){
  const type=el('service').value,round=['airport','local','driver','cruise'].includes(type)&&el('round').value==='yes';
  for(const x of controls){
   const rules=x.closest('label').dataset.when;
   x.disabled=!!rules&&!(rules.split(' ').includes(type)||(rules==='return'&&round));
   x.closest('label').hidden=x.disabled;
   x.setCustomValidity('');
  }
  const v=Object.fromEntries(controls.filter(x=>!x.disabled).map(x=>[x.id,x.value.trim()]));
  el('date').min=astToday();el('end').min=el('backDate').min=v.date||astToday();
  const when=v.date+'T'+v.time;
  if(Date.parse(when+':00-04:00')<=Date.now())el('time').setCustomValidity(t('Choose a future pickup.','Elija una hora futura.'));
  if(round&&v.backDate+'T'+v.backTime<=when)el('backTime').setCustomValidity(t('Return must follow pickup.','El regreso debe ser posterior.'));
  if(+v.kids>=+v.count)el('kids').setCustomValidity(t('Include at least one paying passenger.','Incluya un pasajero de pago.'));
  if(v.phone.replace(/\D/g,'').length<7)el('phone').setCustomValidity(t('Include a phone number with area code.','Incluya el código de área.'));
  for(const x of controls)if(!x.disabled&&x.required&&!x.value.trim()&&x.value)x.setCustomValidity(t('Required','Obligatorio'));
  const amount=rideEstimate(v);
  el('cost').textContent=amount?t('Base estimate • $','Estimado base • $')+amount+' USD':t('Custom quote needed','Cotización personalizada');
  return {v,amount};
 }
 function show(){
  const {v,amount}=refresh();
  const dl=el('summary');dl.replaceChildren();
  const rows=[];
  for(const x of controls.filter(x=>!x.disabled&&x.value.trim())){
   const dt=document.createElement('dt'),dd=document.createElement('dd');
   dt.textContent=x.closest('label').querySelector('span').textContent;
   dd.textContent=value(x);dl.append(dt,dd);
   const label={date:'Pickup date',time:'Pickup AST',count:'Passengers',kids:'Under 7',zone1:'Origin zone',zone2:'Destination zone',backDate:'Return date',backTime:'Return AST',end:'Last day',aboard:'All aboard (ship time)'}[x.id]||x.id[0].toUpperCase()+x.id.slice(1);
   rows.push(label+': '+(x.id==='notes' && v.service==='driver' ? 'Private driver request. '+value(x) : value(x)));
  }
  if(v.service==='driver' && !v.notes)rows.push('Notes: Private driver request.');
  const requestType=v.service==='driver'?'local':v.service;
  const subject='Ride request '+reference+' '+requestType+' '+v.date;
  const body=[subject,'Language: '+document.documentElement.lang,...rows,'Base estimate: '+(amount?'USD '+amount:'Quote'),'End '+reference].join('\n');
  el('mail').href='mailto:topdogtaxiandtoursstt@gmail.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
  el('sms').href='sms:+17867199870?body='+encodeURIComponent(body);
  el('fallback').value=body;el('feedback').textContent='';
  el('edit').hidden=true;el('review').hidden=el('send').hidden=false;
 }
 form.addEventListener('input',refresh);form.addEventListener('change',refresh);
 form.addEventListener('submit',e=>{e.preventDefault();refresh();if(form.reportValidity()){show();el('check').focus()}});
 el('change').onclick=()=>{el('edit').hidden=false;el('review').hidden=el('send').hidden=true;el('service').focus()};
 el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(el('fallback').value);el('feedback').textContent=t('Copied. Paste into an email or text and send.','Copiado. Pegue en su mensaje y envíelo.')}catch{el('fallback').hidden=false;el('fallback').select()}};
 document.addEventListener('topdog:language',()=>el('edit').hidden?show():refresh());
 refresh();form.hidden=false;
})();
