// Backend serverless Netlify. Las credenciales viven en variables de entorno,
// nunca en el HTML ni en assets/app.js.
const FIELDS = ['created_at', 'field1', 'field2', 'field3', 'field4', 'field5', 'field6', 'field7'];

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=15',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

export default async function handler(request) {
  if (request.method !== 'GET') return json({error:'Método no permitido'},405);

  const id = process.env.THINGSPEAK_CHANNEL_ID;
  const readKey = process.env.THINGSPEAK_READ_API_KEY || '';
  if (!id || !/^\d+$/.test(id)) {
    return json({error:'Configura THINGSPEAK_CHANNEL_ID en las variables de entorno de Netlify.'},503);
  }

  const reqUrl = new URL(request.url);
  const parsed = Number(reqUrl.searchParams.get('results'));
  const results = Number.isFinite(parsed) ? Math.max(1,Math.min(5000,Math.floor(parsed))) : 600;

  const apiUrl = new URL(`https://api.thingspeak.com/channels/${id}/feeds.json`);
  apiUrl.searchParams.set('results', String(results));
  if(readKey) apiUrl.searchParams.set('api_key', readKey);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const upstream = await fetch(apiUrl,{signal:controller.signal,headers:{Accept:'application/json'}});
    if(!upstream.ok) {
      return json({error:upstream.status===404 ? 'Canal no encontrado o no disponible.' : 'ThingSpeak no respondió correctamente.'},502);
    }
    const data = await upstream.json();
    if(!Array.isArray(data.feeds))return json({error:'Respuesta inesperada de ThingSpeak.'},502);
    // No se reenvía channel.id, channel metadata ni Read API Key al frontend.
    const feeds=data.feeds.map(f=>Object.fromEntries(FIELDS.map(k=>[k,f?.[k]??null])));
    return json({feeds});
  }catch(error){
    return json({error:error?.name==='AbortError'?'Se agotó el tiempo de espera de ThingSpeak.':'No se pudo consultar ThingSpeak.'},502);
  }finally{clearTimeout(timeout);}
}
