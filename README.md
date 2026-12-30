# Estación Meteorológica IoT — El Limón

Proyecto separado en frontend estático y backend serverless Netlify.

## Estructura
- `frontend/index.html`: página pública.
- `frontend/assets/styles.css`: estilos responsive.
- `frontend/assets/app.js`: lecturas, gráficas y avisos heurísticos.
- `netlify/functions/mediciones.mjs`: API para consultar ThingSpeak.
- `netlify.toml`: configuración de publicación y ruta `/api/mediciones`.

## Publicación gratuita (sugerida)
1. Sube **la carpeta completa** a un repositorio de GitHub, preferiblemente privado. No subas secretos.
2. En Netlify > Add new project > Import an existing project, selecciona el repositorio.
3. Base directory: raíz del repositorio. Publish directory: `frontend`. Functions directory: `netlify/functions` (configuradas en `netlify.toml`). Build command: vacío.
4. En Netlify > Project configuration > Environment variables, crea `THINGSPEAK_CHANNEL_ID` con tu identificador numérico.
5. Si el canal es privado, añade **solo la Read API Key** como `THINGSPEAK_READ_API_KEY`; no uses ni compartas la Write API Key.
6. Verifica que estas variables estén disponibles para Functions y haz un deploy/redeploy.
7. Abre la dirección `.netlify.app` y comprueba `/api/mediciones` y la página.

## Desarrollo local
Instala Node.js y Netlify CLI (`npm install -g netlify-cli`), entra a la carpeta del proyecto y ejecuta `netlify dev` con variables de entorno configuradas. Live Server por sí solo **no ejecuta** el backend de Netlify: no sirve para probar esta versión completa.

## Consideraciones
- El frontend no muestra ni contiene el Channel ID. Esto **no impide** averiguarlo por otros medios si el canal es público.
- Una Read API Key privada no aparece en el frontend, pero los datos de sensores servidos por `/api/mediciones` sí son públicos para quienes accedan al sitio.
- Las alertas de caída/subida de presión usan heurísticas de ±1,6 hPa por 3 h; **no son pronósticos meteorológicos validados**.
- El sensor de suelo se muestra solo como ADC hasta reemplazo y calibración.
- El contador de lluvia mide desde `RESET_LLUVIA`, no precipitación diaria, y las pruebas manuales pueden contaminar el acumulado.
- Si el ESP32 se desconecta o no hay tres horas de lecturas, el panel lo indica.
- El plan gratuito Netlify está sujeto a límites de uso.
