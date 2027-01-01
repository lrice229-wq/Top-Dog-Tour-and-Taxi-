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
  const controls = [...form.querySelectorAll('input,select')].filter(x => x.id !== 'delivery');
  const quickFields = new Set(['from','to','date','count']);
  const astToday = () => new Date(Date.now() - 14400000).toISOString().slice(0,10);
  const reference = (quick ? 'TQ-' : 'TD-') + crypto.randomUUID().slice(0,8).toUpperCase();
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
    el('editHeading').hidden = true;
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
    el('requestIntro').textContent = quick ?
      t('Tell us where, when and how many. Review your details and send them by text, WhatsApp or email. We’ll reply with a quote before you book.',
        'Indique la ruta, la fecha y el número de pasajeros. Revise los datos y envíelos por SMS, WhatsApp o correo. Le daremos una cotización antes de reservar.') :
      t('Use St. Thomas time (AST). Send your request by email or text. We’ll confirm the price and availability before you book. No payment now.',
        'Use la hora de St. Thomas (AST). Envíe la solicitud por correo o SMS. Confirmaremos el precio y la disponibilidad antes de reservar. No pague ahora.');
    el('check').textContent = quick ? t('Check your trip','Revise su viaje') : t('Review your request','Revise su solicitud');
    if (quick) {
      el('reviewButton').textContent = t('Review quote request','Revisar solicitud de cotización');
      el('date').closest('label').querySelector('span').textContent = t('Pickup date','Fecha de recogida');
      el('from').closest('label').querySelector('span').textContent = t('Pickup location','Lugar de recogida');
      el('to').closest('label').querySelector('span').textContent = t('Destination','Destino');
    }
    if (plan && plan.includes(el('to').value)) el('to').value = t(...plan);
  }
  function refresh(){
    const type = service.value;
    const round = ['airport','local','driver','cruise'].includes(type) && el('round').value === 'yes';
    const byText = el('delivery').value === 'sms';
    el('contactFields').hidden = quick || !type;
    el('delivery').disabled = quick || !type;
    el('priceNote').hidden = quick || !type;
    el('reviewButton').hidden = !quick && !type;
    for(const x of controls){
      const label = x.closest('label');
      const rule = label.dataset.when;
      const visible = !rule || rule.split(' ').includes(type) || (rule === 'return' && round);
      x.disabled = quick ? !quickFields.has(x.id) :
        (x !== service && (!type || !visible || (x.id === 'email' && byText)));
      label.hidden = x.disabled;
      x.setCustomValidity('');
      if(!x.disabled && x.required && x.value && !x.value.trim()) x.setCustomValidity(t('Required','Obligatorio'));
    }
    const v = Object.fromEntries(controls.filter(x=>!x.disabled).map(x=>[x.id,x.value.trim()]));
    el('date').min = astToday();
    if (quick || !type) return {v,amount:null};
    el('end').min = el('backDate').min = v.date || astToday();
    const when = v.date + 'T' + v.time;
    if(Date.parse(when+':00-04:00') <= Date.now()) el('time').setCustomValidity(t('Choose a future pickup.','Elija una hora futura.'));
    if(round && v.backDate+'T'+v.backTime <= when) el('backTime').setCustomValidity(t('Return must follow pickup.','El regreso debe ser posterior.'));
    if(+v.kids >= +v.count) el('kids').setCustomValidity(t('Include at least one paying passenger.','Incluya un pasajero de pago.'));
    if(v.phone.replace(/\D/g,'').length < 7) el('phone').setCustomValidity(t('Include a phone number with area code.','Incluya el código de área.'));
    const amount = rideEstimate(v);
    el('cost').textContent = amount ? t('Base estimate • $','Estimado base • $')+amount+' USD' : t('Custom quote needed','Cotización personalizada');
    return {v,amount};
  }
  // The existing inbox importer accepts only a full request sent from the supplied email address.
  function fullMessage(v,amount,rows) {
    const category = v.service === 'driver' ? 'local' : v.service;
    const subject = 'Ride request '+reference+' '+category+' '+v.date;
    if (v.service === 'driver' && !v.notes) rows.push('Notes: Private driver request.');
    const body = [subject, 'Language: '+document.documentElement.lang, ...rows,
      'Base estimate: '+(amount ? 'USD '+amount : 'Quote'), 'End '+reference].join('\n');
    return {subject,body};
  }
  function quickMessage(v) {
    const subject = 'Quick quote '+reference+' '+v.date;
    const body = [t('Hi Top Dog, could you quote this ride?','Hola, Top Dog. ¿Cuánto costaría este viaje?'),
      t('Pickup: ','Recogida: ')+v.from, t('Destination: ','Destino: ')+v.to,
      t('Date: ','Fecha: ')+v.date, t('Passengers: ','Pasajeros: ')+v.count, reference].join('\n');
    return {subject,body};
  }
  function show(){
    const {v,amount} = refresh();
    const summary = el('summary');
    summary.replaceChildren();
    const rows = [];
    const names = {date:'Pickup date',time:'Pickup AST',count:'Passengers',kids:'Under 7',
      zone1:'Origin zone',zone2:'Destination zone',backDate:'Return date',backTime:'Return AST',
      end:'Last day',aboard:'All aboard (ship time)'};
    for(const x of controls.filter(x=>!x.disabled && x.value.trim())){
      const value = x.tagName === 'SELECT' ? x.selectedOptions[0].textContent : x.value.trim().replace(/\s+/g,' ');
      const dt=document.createElement('dt'), dd=document.createElement('dd');
      dt.textContent=x.closest('label').querySelector('span').textContent;
      dd.textContent=value;
      summary.append(dt,dd);
      const key = names[x.id] || x.id[0].toUpperCase()+x.id.slice(1);
      rows.push(key+': '+(x.id==='notes' && v.service==='driver' ? 'Private driver request. ' : '')+value);
    }
    const {subject,body} = quick ? quickMessage(v) : fullMessage(v,amount,rows);
    const encoded = encodeURIComponent(body);
    const useEmail = !quick && el('delivery').value === 'email';
    el('mail').hidden = el('contactAddress').hidden = !quick && !useEmail;
    el('mail').className='td-button '+(useEmail?'td-solid':'td-outline');
    el('sms').hidden=useEmail;
    el('whatsapp').hidden=!quick;
    el('sendHint').textContent = useEmail ?
      t('Open your email app and tap Send using the address you entered. We’ll review your request and reply.',
        'Abra el correo y pulse Enviar desde la dirección indicada. Revisaremos su solicitud y le responderemos.') :
      t('Tap Send in your messaging app to reach us. Your ride is booked only after you accept the fare and we confirm.',
        'Pulse Enviar en su aplicación. El viaje solo se reserva cuando usted acepta la tarifa y la confirmamos.');
    el('mail').href='mailto:topdogtaxiandtoursstt@gmail.com?subject='+encodeURIComponent(subject)+'&body='+encoded;
    el('sms').href='sms:+17867199870?body='+encoded;
    // Keep the guest's route out of link URLs picked up by outbound click trackers.
    if (quick) el('whatsapp').onclick = () => window.open('https://wa.me/17867199870?text='+encoded, '_blank', 'noopener,noreferrer');
    el('fallback').value=body;
    el('fallback').hidden=true;
    el('feedback').textContent='';
    el('edit').hidden=true;
    el('review').hidden=el('send').hidden=false;
  }
  service.addEventListener('change',()=>{
    if (plan && service.value!=='tour' && plan.includes(el('to').value)) el('to').value='';
  });
  form.addEventListener('input',refresh);
  form.addEventListener('change',refresh);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    refresh();
    if (!form.reportValidity() || el('edit').hidden) return;
    show();
    el('check').focus();
    form.dispatchEvent(new CustomEvent('topdog:reviewed',{bubbles:true}));
  });
  el('change').onclick=()=>{
    el('edit').hidden=false;
    el('review').hidden=el('send').hidden=true;
    el(quick?'from':'service').focus();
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
    captions();
    if (el('edit').hidden) show();
    else refresh();
  });
  captions();
  refresh();
  form.hidden=false;
})();
