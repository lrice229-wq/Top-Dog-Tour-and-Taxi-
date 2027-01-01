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
  const el = id => document.getElementById(id);
  const form = el('rideForm');
  const t = (en, es) => document.documentElement.lang === 'es' ? es : en;
  const params = new URLSearchParams(location.search);
  const quick = params.get('quote') === 'quick';
  const controls = [...form.querySelectorAll('input,select')].filter(x => x.id !== 'company');
  const quickFields = new Set(['from','to','date','count']);
  const astToday = () => new Date(Date.now() - 14400000).toISOString().slice(0,10);
  const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b=>b.toString(16).padStart(2,'0')).join('');
  const reference = 'TQ-' + newKey().slice(0,8).toUpperCase();
  const endpoint = 'https://script.google.com/macros/s/AKfycbyDyLzzt0HB62jYv07IEvtyHeb40AOuRGFMr_IwgrpAwd9Td9wtv7-jaCjjJBYgFFS_/exec';
  let sending = false, receipt = '', lastBody = '', retryKey = '', status = '';
  const service = el('service');
  const preset = params.get('service');
  const stay = params.get('resort');
  const plans = {
    "classic": [
      "Mountain Top, Drake’s Seat, Magens Bay",
      "Mountain Top, Drake’s Seat, Magens Bay"
    ],
    "local": [
      "Hull Bay, The Shack, harbor overlook",
      "Hull Bay, The Shack, mirador del puerto"
    ],
    "cruise": [
      "Port pickup, scenic overlook, beach, return to ship",
      "Recogida en el puerto, mirador, playa y regreso al barco"
    ]
  };
  const planKey = params.get('itinerary');
  const plan = Object.hasOwn(plans,planKey) ? plans[planKey] : null;

  form.dataset.mode = quick ? 'quick' : 'full';
  if (quick) {
    el('pickFull').removeAttribute('aria-current');
    el('pickQuick').setAttribute('aria-current','page');
    el('count').value = '';
  } else {
    if (['airport','local','driver','tour','cruise','daily','weekly'].includes(preset)) service.value = preset;
    if(stay==='sapphire-beach'||stay==='margaritaville'){
      if (!service.value) service.value = 'airport';
      el('area').value='6-25';
      el('hotel').value=stay==='sapphire-beach'?'Sapphire Beach':'Margaritaville Vacation Club';
    }
    if (service.value === 'tour' && plan) el('to').value = t(...plan);
  }
  function captions(){
    el('requestHeading').textContent = quick ? t('Get a quick quote','Cotización rápida') : t('Request a ride','Solicite un viaje');
    if(quick){
      el('requestIntro').textContent=t('Enter four details and ask for a price by text, WhatsApp or email.',
        'Indique cuatro datos y solicite una tarifa por SMS, WhatsApp o correo.');
      el('check').textContent=t('Check your trip','Revise su viaje');
      el('from').closest('label').querySelector('span').textContent=t('Pickup location','Lugar de recogida');
      el('to').closest('label').querySelector('span').textContent=t('Destination','Destino');
    }
    el('reviewButton').textContent = quick ? t('Review quote request','Revisar solicitud de cotización') :
      sending ? t('Sending…','Enviando…') : t('Submit booking request','Enviar solicitud de viaje');
    if(plan && plan.includes(el('to').value)) el('to').value=t(...plan);
  }
  function announce(state){
    status=state;
    const box=el('onlineStatus');
    const messages={
      sending:t('Sending to Top Dog…','Enviando a Top Dog…'),
      invalid:t('Check the trip date, time and contact details, then try again or text us.','Revise la fecha, la hora y los datos de contacto. Intente de nuevo o envíe un SMS.'),
      busy:t('Online requests are temporarily unavailable. Try again or text us at 786-719-9870.','Las solicitudes en línea no están disponibles por el momento. Intente de nuevo o envíe un SMS al 786-719-9870.'),
      unknown:t('We couldn’t verify receipt. Retry with the same details, or text 786-719-9870 to check before booking.','No pudimos verificar la recepción. Reintente con los mismos datos o envíe un SMS al 786-719-9870 para consultar.'),
      text:t('Tap Send in Messages. If it didn’t open, copy your trip and text 786-719-9870.','Pulse Enviar en Mensajes. Si no se abrió, copie los datos y envíelos al 786-719-9870.'),
      long:t('Shorten your notes or text your trip details.','Acorte las notas o envíe los datos por SMS.')
    };
    box.textContent=messages[state] || '';
    box.hidden=!state;
    box.dataset.state=state;
  }
  function refresh(textOnly = false){
    const type = service.value;
    const round = ['airport','local','driver','cruise'].includes(type) && el('round').value === 'yes';
    const extra = ['local','airport'].includes(type);
    el('extraLabel').textContent = extra ? t('Optional fare estimate and trip details','Estimación y detalles opcionales') : t('Optional trip details','Detalles opcionales');
    el('contactFields').hidden = quick || !type;
    el('tripExtras').hidden = quick || !type;
    el('textRequest').hidden = quick || !type;
    el('priceNote').hidden = quick || !type;
    el('bookingActions').hidden = !quick && !type;
    for(const x of controls){
      const label = x.closest('label');
      const rule = label.dataset.when;
      const visible = !rule || rule.split(' ').includes(type) || (rule === 'return' && round);
      x.disabled = quick ? !quickFields.has(x.id) :
        (x !== service && (!type || !visible));
      label.hidden = x.disabled;
      x.setCustomValidity('');
      if(!x.disabled && x.required && x.value && !x.value.trim()) x.setCustomValidity(t('Required','Obligatorio'));
    }
    const v = Object.fromEntries(controls.filter(x=>!x.disabled).map(x=>[x.id,x.value.trim().replace(/\s+/g,' ')]));
    el('date').min = astToday();
    if (quick || !type) return {v,amount:null};
    el('end').min = el('backDate').min = v.date || astToday();
    const when = v.date + 'T' + v.time;
    if(Date.parse(when+':00-04:00') <= Date.now()) el('time').setCustomValidity(t('Choose a future pickup.','Elija una hora futura.'));
    if(round && v.backDate+'T'+v.backTime <= when) el('backTime').setCustomValidity(t('Return must follow pickup.','El regreso debe ser posterior.'));
    if(+v.kids >= +v.count) el('kids').setCustomValidity(t('Include at least one paying passenger.','Incluya un pasajero de pago.'));
    if(!textOnly && (!/^[+0-9() .\-]+$/.test(v.phone) || !/^\d{7,18}$/.test(v.phone.replace(/\D/g,'')))) {
      el('phone').setCustomValidity(t('Enter a phone number with area code.','Ingrese el teléfono con el código de área.'));
    }
    if(!textOnly && v.email && !/^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/i.test(v.email)) {
      el('email').setCustomValidity(t('Enter your complete email address.','Ingrese su correo electrónico completo.'));
    }
    const amount = rideEstimate(v);
    el('estimateTerms').hidden = !amount;
    el('cost').textContent = amount ? t('Base estimate • $','Estimado base • $')+amount+' USD' : t('We’ll quote your fare','Le enviaremos una cotización');
    return {v,amount};
  }
  // A text opens the device's composer. It sends nothing to the website.
  function smsLink(body){
    const ios=/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
    return 'sms:+17867199870'+(ios?'&':'?')+'body='+encodeURIComponent(body);
  }
  function selection(id){
    return el(id).selectedOptions[0]?.textContent || '';
  }
  function trip(v){
    let from=v.from, to=v.to;
    if(v.service==='airport'){
      const stt=t('STT Airport','Aeropuerto STT');
      [from,to]=v.direction==='to'?[v.hotel,stt]:[stt,v.hotel];
    } else if(v.service==='cruise'){
      from=v.port==='Unknown'?t('Cruise port to be confirmed','Puerto por confirmar'):selection('port');
    }
    const detail=[
      v.flight && t('Flight ','Vuelo ')+v.flight,
      v.ship && t('Ship ','Barco ')+v.ship,
      v.aboard && t('All aboard (ship time) ','Todos a bordo (hora del barco) ')+v.aboard,
      v.end && t('Last day ','Último día ')+v.end,
      v.bags && t('Bags ','Maletas ')+v.bags,
      v.grocery && v.grocery!=='None' && selection('grocery'),
      v.hours && v.hours+' h',
      v.notes
    ].filter(Boolean).join(' • ');
    return {service:v.service,guest:v.guest,phone:v.phone,email:v.email,from,to,
      when:v.date+' '+v.time,back:v.round==='yes'?v.backDate+' '+v.backTime:'',
      count:Number(v.count),kids:Number(v.kids),hours:v.hours?Number(v.hours):undefined,
      detail,lang:document.documentElement.lang==='es'?'es':'en'};
  }
  function textMessage(r){
    return [t('Hi Top Dog, can I request a ride?','Hola, Top Dog. ¿Puedo solicitar un viaje?'),
      selection('service'),r.from+' → '+r.to,r.when+' AST',
      r.back && t('Return ','Regreso ')+r.back+' AST',
      t('Passengers ','Pasajeros ')+r.count+(r.kids?t(' (under 7, ',' (menores de 7, ')+r.kids+')':''),
      r.detail,r.guest].filter(Boolean).join('\n');
  }
  function backup(body){
    el('fallback').value=body;
    el('fallback').hidden=true;
    el('feedback').textContent='';
    el('backup').hidden=false;
  }
  function validate(textOnly){
    const {v}=refresh(textOnly);
    // Texting uses the guest's phone. No email or typed phone number is necessary.
    const skip=textOnly?[el('email'),el('phone')]:[];
    for(const x of skip)x.disabled=true;
    if(el('extras').querySelector(':invalid'))el('extras').open=true;
    const valid=form.reportValidity();
    for(const x of skip)x.disabled=false;
    return valid?v:null;
  }
  function toggleBusy(busy){
    sending=busy;
    form.setAttribute('aria-busy',String(busy));
    el('reviewButton').disabled=el('textRequest').disabled=busy;
    for(const part of form.querySelectorAll('#edit > .fields,#tripExtras,#contactFields'))part.inert=busy;
    captions();
  }
  async function submitOnline(r){
    if(r.detail.length>600){announce('long');return}
    // Reuse the token for an unchanged retry if the receipt was lost in transit.
    const content=JSON.stringify(r);
    if(lastBody!==content){retryKey=newKey();lastBody=content}
    const payload={...r,form:'ride-v1',company:el('company').value,key:retryKey};
    toggleBusy(true);
    announce('sending');
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),25000);
    let result;
    try{
      const response=await fetch(endpoint,{
        method:'POST',body:JSON.stringify(payload),headers:{'Content-Type':'text/plain;charset=UTF-8'},
        redirect:'follow',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal
      });
      if(response.ok)result=await response.json();
    }catch{/* No visible receipt means delivery is uncertain. */}
    finally{clearTimeout(timer);toggleBusy(false)}
    if(result?.app==='topdog-v1' && result.status==='received' && typeof result.ref==='string' && /^TD-[A-F0-9]{8}$/.test(result.ref)){
      receipt=result.ref;
      form.reset();
      lastBody=retryKey='';
      el('fallback').value='';
      form.hidden=true;
      el('requestIntro').hidden=true;
      el('receiptNumber').textContent=receipt;
      el('receipt').hidden=false;
      el('receiptTitle').focus();
      form.dispatchEvent(new CustomEvent('topdog:received',{bubbles:true}));
      return;
    }
    const known=result?.app==='topdog-v1' ? result.status : '';
    announce(known==='invalid'?'invalid':['offline','busy'].includes(known)?'busy':'unknown');
    backup(textMessage(r));
    el('onlineStatus').focus();
  }
  function quickMessage(v) {
    const subject = 'Quick quote '+reference+' '+v.date;
    const body = [t('Hi Top Dog, could you quote this ride?','Hola, Top Dog. ¿Cuánto costaría este viaje?'),
      t('Pickup: ','Recogida: ')+v.from, t('Destination: ','Destino: ')+v.to,
      t('Date: ','Fecha: ')+v.date, t('Passengers: ','Pasajeros: ')+v.count, reference].join('\n');
    return {subject,body};
  }
  function showQuote(v){
    const summary=el('summary');
    summary.replaceChildren();
    for(const id of quickFields){
      const dt=document.createElement('dt'), dd=document.createElement('dd');
      dt.textContent=el(id).closest('label').querySelector('span').textContent;
      dd.textContent=v[id];
      summary.append(dt,dd);
    }
    const {subject,body}=quickMessage(v);
    const encoded=encodeURIComponent(body);
    el('sendHint').textContent=t('Choose how to reach us, then tap Send in your app. A quote does not reserve a ride.',
      'Elija cómo comunicarse y pulse Enviar en su aplicación. La cotización no reserva un viaje.');
    el('mail').href='mailto:topdogtaxiandtoursstt@gmail.com?subject='+encodeURIComponent(subject)+'&body='+encoded;
    el('sms').href=smsLink(body);
    el('whatsapp').onclick=()=>window.open('https://wa.me/17867199870?text='+encoded,'_blank','noopener,noreferrer');
    backup(body);
    el('edit').hidden=true;
    el('review').hidden=el('send').hidden=false;
  }
  service.addEventListener('change',()=>{
    if(plan && service.value!=='tour' && plan.includes(el('to').value))el('to').value='';
    if(preset==='tour' && service.value==='tour' && plan && !el('to').value)el('to').value=t(...plan);
  });
  function changed(){
    if(sending || receipt)return;
    announce('');
    el('backup').hidden=true;
    el('fallback').value='';
    refresh();
  }
  form.addEventListener('input',changed);
  form.addEventListener('change',changed);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(sending || receipt || el('edit').hidden)return;
    const v=validate(false);
    if(!v)return;
    if(quick){
      showQuote(v);
      el('check').focus();
      form.dispatchEvent(new CustomEvent('topdog:reviewed',{bubbles:true}));
    }else{
      el('backup').hidden=true;
      submitOnline(trip(v));
    }
  });
  el('textRequest').onclick=()=>{
    if(quick || sending || receipt)return;
    const v=validate(true);
    if(!v)return;
    const body=textMessage(trip(v));
    backup(body);
    announce('text');
    form.dispatchEvent(new CustomEvent('topdog:text',{bubbles:true}));
    location.href=smsLink(body);
  };
  el('change').onclick=()=>{
    el('edit').hidden=false;
    el('review').hidden=el('send').hidden=el('backup').hidden=true;
    el('from').focus();
  };
  el('copy').onclick=async()=>{
    try{
      await navigator.clipboard.writeText(el('fallback').value);
      el('feedback').textContent=t('Copied. Paste in a message and send to Top Dog.','Copiado. Pegue el texto en un mensaje y envíelo a Top Dog.');
    }catch{
      el('fallback').hidden=false;
      el('fallback').focus();
      el('fallback').select();
    }
  };
  document.addEventListener('topdog:language',()=>{
    if(receipt)return;
    captions();
    announce(status);
    const {v}=refresh();
    if(quick && el('edit').hidden)showQuote(v);
    else if(!el('backup').hidden)backup(textMessage(trip(v)));
  });
  captions();
  refresh();
  form.hidden=false;
})();
