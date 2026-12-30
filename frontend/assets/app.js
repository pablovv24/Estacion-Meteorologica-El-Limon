(()=>{'use strict';
const $=id=>document.getElementById(id);
const PERIOD=20000, FRESH=120000, ALERT_FALL=-1.6, ALERT_RISE=1.6;
let feeds=[],busy=false,range=3;
const fmt=(v,d=1)=>v===null||v===undefined||v===''||!Number.isFinite(Number(v))?'—':Number(v).toLocaleString('es-EC',{minimumFractionDigits:d,maximumFractionDigits:d});
const num=v=>v===null||v===undefined||v===''?null:Number.isFinite(Number(v))?Number(v):null;
const timeLabel=t=>new Intl.DateTimeFormat('es-EC',{timeZone:'America/Guayaquil',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}).format(t);
const status=(txt,good=false)=>{ $('liveStatus').textContent=txt;$('dataStatus').textContent=txt;$('liveDot').className='dot '+(good?'good':'bad');$('miniDot').className='dot '+(good?'good':'bad');};
function alertBox(icon,title,description,kind='neutral'){const item=document.createElement('div');item.className='alert '+kind;const sym=document.createElement('span');sym.className='alert-icon';sym.textContent=icon;const body=document.createElement('div');const strong=document.createElement('strong');strong.textContent=title;const p=document.createElement('p');p.textContent=description;body.append(strong,p);item.append(sym,body);return item;}
function showAlerts(items){$('alerts').replaceChildren(...items);}
function compare3h(last){const t=new Date(last.created_at).getTime();const p=num(last.field3);if(!Number.isFinite(t)||p===null)return null;const target=t-10800000;let best=null,bestDist=Infinity;for(const f of feeds){const ft=new Date(f.created_at).getTime(),fp=num(f.field3);if(!Number.isFinite(ft)||fp===null)continue;const d=Math.abs(ft-target);if(d<bestDist){best=f;bestDist=d;}}if(bestDist>600000)return null;return {delta:p-num(best.field3),dist:bestDist};}
function drawChart(){const svg=$('chart');svg.replaceChildren();const empty=$('chartEmpty');if(!feeds.length){empty.style.display='grid';return;}const lastT=new Date(feeds[feeds.length-1].created_at).getTime();const pts=feeds.map(f=>({t:new Date(f.created_at).getTime(),v:num(f.field1)})).filter(p=>p.v!==null&&Number.isFinite(p.t)&&p.t>=lastT-range*3600000);$('rangeLabel').textContent='Últimas '+range+(range===1?' hora':' horas');if(pts.length<2){empty.textContent='Aún no hay suficientes lecturas para dibujar la gráfica.';empty.style.display='grid';return;}empty.style.display='none';const NS='http://www.w3.org/2000/svg';const add=(tag,attrs,txt)=>{const node=document.createElementNS(NS,tag);Object.entries(attrs).forEach(([k,v])=>node.setAttribute(k,v));if(txt!==undefined)node.textContent=txt;svg.appendChild(node);return node;};const W=650,H=260,L=46,R=16,T=18,B=34;let min=Math.min(...pts.map(p=>p.v)),max=Math.max(...pts.map(p=>p.v));if(max-min<.5){max+=.5;min-=.5;}else{const pad=(max-min)*.15;min-=pad;max+=pad;}const tmin=pts[0].t,tmax=pts[pts.length-1].t;const x=p=>L+(p.t-tmin)/Math.max(tmax-tmin,1)*(W-L-R),y=p=>T+(max-p.v)/(max-min)*(H-T-B);for(let i=0;i<4;i++){let yy=T+i*(H-T-B)/3;add('line',{x1:L,x2:W-R,y1:yy,y2:yy,stroke:'#e1e9e2','stroke-dasharray':'4 5'});add('text',{x:5,y:yy+4,fill:'#87978c','font-size':12},fmt(max-(max-min)*i/3,1));}const line=pts.map(p=>x(p).toFixed(1)+','+y(p).toFixed(1)).join(' ');const area=`${L},${H-B} ${line} ${W-R},${H-B}`;add('polygon',{points:area,fill:'#67aa8040'});add('polyline',{points:line,fill:'none',stroke:'#277554','stroke-width':3,'stroke-linecap':'round','stroke-linejoin':'round'});const last=pts[pts.length-1];add('circle',{cx:x(last),cy:y(last),r:5,fill:'#277554',stroke:'#fff','stroke-width':2});for(let i=0;i<3;i++){const t=new Date(tmin+i*(tmax-tmin)/2);add('text',{x:L+i*(W-L-R)/2,y:H-7,'text-anchor':i===0?'start':i===2?'end':'middle',fill:'#87978c','font-size':12},new Intl.DateTimeFormat('es-EC',{timeZone:'America/Guayaquil',hour:'2-digit',minute:'2-digit'}).format(t));}}
function updateUI(){if(!feeds.length)return;const last=feeds[feeds.length-1];const date=new Date(last.created_at);const fresh=Number.isFinite(date.getTime())&&Date.now()-date.getTime()<FRESH&&Date.now()>=date.getTime()-120000;status(fresh?'Estación en línea':'Lecturas sin actualizar',fresh);$('timeHero').textContent=timeLabel(date);$('updated').textContent='Última medición: '+timeLabel(date)+' · Ecuador';$('temp').textContent=fmt(last.field1,1);$('humid').textContent=fmt(last.field2,1);$('pressure').textContent=fmt(last.field3,2);$('soil').textContent=fmt(last.field4,1);$('tips').textContent=fmt(last.field5,0);let rain=num(last.field7);if(rain===null&&num(last.field5)!==null)rain=num(last.field5)*1.0167;$('rain').textContent=fmt(rain,2);drawChart();const out=[];if(!fresh)out.push(alertBox('⏱️','Datos no recientes','El último registro de ThingSpeak tiene más de dos minutos. No se emiten indicaciones meteorológicas actuales.','warn'));const comp=compare3h(last);if(!comp){$('delta').textContent='— hPa';$('trendTag').textContent='Sin historial';$('weatherIcon').textContent='🕒';$('forecastTitle').textContent='Historial insuficiente';$('forecastText').textContent='Se requiere una lectura válida cercana a tres horas antes de la medición actual.';out.push(alertBox('ⓘ','Aún no hay tendencia de 3 horas','Deja funcionando la estación al menos tres horas con datos continuos.','neutral'));}else{const delta=comp.delta;$('delta').textContent=(delta>=0?'+':'')+fmt(delta,2)+' hPa';const rh=num(last.field2);if(delta<=ALERT_FALL){$('weatherIcon').textContent='🌧️';$('forecastTitle').textContent='Posible cambio hacia lluvia';$('forecastText').textContent='La presión ha descendido de forma marcada en tres horas. Esto puede acompañar inestabilidad, pero no confirma precipitación.';$('trendTag').textContent='Presión en descenso';if(fresh)out.push(alertBox('🌧️','Atención: posible inestabilidad','Caída barométrica de '+fmt(delta,2)+' hPa en 3 horas. Observa el cielo y consulta pronósticos oficiales antes de trabajar al aire libre.','warn'));}else if(delta>=ALERT_RISE){$('weatherIcon').textContent='🌤️';$('forecastTitle').textContent='Tendencia a estabilidad';$('forecastText').textContent='La presión está aumentando. Podría favorecer condiciones más estables, pero no garantiza un día soleado.';$('trendTag').textContent='Presión en aumento';if(fresh)out.push(alertBox('🌤️','Tendencia a condiciones estables','Aumento barométrico de '+fmt(delta,2)+' hPa en tres horas. No constituye confirmación de cielo despejado.','neutral'));}else{$('weatherIcon').textContent='⛅';$('forecastTitle').textContent='Sin señal barométrica fuerte';$('forecastText').textContent='El cambio de presión no supera los umbrales experimentales de alerta. No es posible determinar si lloverá o estará soleado solo con estos datos.';$('trendTag').textContent='Variación moderada';if(fresh)out.push(alertBox('⛅','Sin alerta barométrica fuerte','Variación de '+fmt(delta,2)+' hPa en tres horas. Sigue observando las condiciones locales.','neutral'));}if(rh!==null&&rh>=85&&delta<0&&fresh){out.push(alertBox('💧','Humedad ambiental elevada','Humedad relativa actual de '+fmt(rh,1)+' % combinada con presión descendente. Es una señal complementaria, no una predicción validada.','warn'));}}
const lastTips=num(last.field5);if(fresh&&lastTips!==null){const recent=feeds.filter(f=>new Date(f.created_at).getTime()>=date.getTime()-3600000);let tipChange=false;for(let i=1;i<recent.length;i++){const a=num(recent[i-1].field5),b=num(recent[i].field5);if(a!==null&&b!==null&&b>a){tipChange=true;break;}}if(tipChange)out.push(alertBox('🌦️','Vuelcos recientes del pluviómetro','El contador registró al menos un nuevo vuelco durante la última hora. Si no fue una prueba manual, puede indicar precipitación.','neutral'));}out.push(alertBox('🌱','Humedad del suelo: clasificación suspendida','El índice cualitativo se encuentra deshabilitado hasta instalar y validar el nuevo sensor. El ADC sigue visible para diagnóstico.','neutral'));showAlerts(out);}
async function update(){
 if(busy)return;
 busy=true;
 $('reload').disabled=true;
 $('message').textContent='Consultando mediciones del servidor...';
 $('message').classList.remove('error-text');
 try{
  // El navegador solo conoce nuestra API. El Channel ID nunca se inserta en este JS.
  const results=Math.min(5000,Math.max(600,Math.ceil(range*180)+50));
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),15000);
  let res;
  try{res=await fetch('/api/mediciones?results='+results,{cache:'no-store',signal:controller.signal});}
  finally{clearTimeout(timeout);}
  if(!res.ok){
    const detail=await res.json().catch(()=>({}));
    throw new Error(detail.error||'No se pudo consultar el servidor (HTTP '+res.status+').');
  }
  const data=await res.json();
  feeds=(Array.isArray(data.feeds)?data.feeds:[]).filter(f=>f&&f.created_at).sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at));
  if(!feeds.length)throw new Error('Todavía no hay mediciones disponibles.');
  $('message').textContent='✓ Estación conectada. '+feeds.length+' registros recibidos a través del backend.';
  updateUI();
 }catch(error){
  $('message').textContent='⚠ '+(error?.message||'Error de conexión');
  $('message').classList.add('error-text');
  status('Error de lectura',false);
 }finally{busy=false;$('reload').disabled=false;}
}
$('reload').addEventListener('click',update);
document.querySelectorAll('[data-range]').forEach(b=>b.addEventListener('click',()=>{
 range=Number(b.dataset.range);
 document.querySelectorAll('[data-range]').forEach(x=>x.classList.toggle('active',x===b));
 update();
}));
update();
setInterval(update,PERIOD);
})();