# Panel de Leads — Backend + Webhook para Meta

CRM de leads para camionetas/SUV con servidor propio. Tiene un endpoint
(`/webhook/meta-lead`) para que Make.com le entregue los leads de Meta
(Facebook/Instagram) automáticamente, sin que nadie tenga que copiar nada a mano.

## 1. Probarlo en tu computadora (opcional, para ver que funciona)

Necesitás tener [Node.js](https://nodejs.org) instalado (versión 18 o más nueva).

```bash
cd crm-backend
npm install
npm start
```

Abrí `http://localhost:3000` en el navegador y ya deberías ver el panel.

## 2. Subirlo a internet (para que Make.com le pueda hablar)

Tu compu no sirve para esto — necesitás que el servidor esté online las 24hs.
La forma más simple, gratis para empezar:

### Con Railway (recomendado, muy simple)
1. Creá una cuenta en [railway.app](https://railway.app) (podés entrar con GitHub)
2. "New Project" → "Deploy from GitHub repo" (subís esta carpeta a un repo de GitHub primero),
   o usá "Empty Project" y arrastrá estos archivos
3. En la pestaña **Variables**, agregá:
   - `WEBHOOK_TOKEN` = un texto largo y random que vos inventes (ej: `azul-tigre-9284-motor`)
4. Railway te da un dominio del tipo `https://tu-proyecto.up.railway.app` — ese es tu servidor real

### Alternativas igual de simples
- [Render.com](https://render.com) — plan gratuito, mismo proceso
- [Fly.io](https://fly.io) — un poco más técnico pero también gratis para empezar

## 3. Conectar Meta con este servidor (a través de Make.com)

1. En tu campaña de Meta Ads, configurá el objetivo como **Formulario instantáneo**
   y armá las preguntas (nombre, teléfono, vehículo de interés, etc.)

2. Creá una cuenta gratis en [make.com](https://www.make.com)

3. En tu Página de Facebook: **Configuración → Integraciones → Acceso a leads**,
   autorizá a Make a leer los formularios

4. En Make, armá un escenario con 2 módulos:
   - **Disparador:** `Facebook Lead Ads → Watch Leads` (elegís tu página y formulario)
   - **Acción:** `HTTP → Make a request`
     - URL: `https://tu-proyecto.up.railway.app/webhook/meta-lead?token=TU_WEBHOOK_TOKEN`
     - Método: `POST`
     - Tipo de contenido: `JSON (application/json)`
     - Body, mapeando los campos que Make trajo del formulario de Meta:
       ```json
       {
         "name": "{{nombre del lead}}",
         "phone": "{{teléfono del lead}}",
         "vehicle": "{{respuesta de la pregunta 'vehículo'}}"
       }
       ```

5. Activá el escenario. A partir de ahí, cada lead nuevo de Meta va a aparecer
   solo en la columna "Nuevo" de tu panel, con la etiqueta **Meta**.

## 4. Sumar el bot de WhatsApp (opcional, siguiente paso)

Si además querés que el bot le pregunte por WhatsApp lo del usado y la forma de
pago (en vez de solo el formulario de Meta), agregás un tercer módulo en Make
conectado a la API de WhatsApp Business (por ejemplo vía Twilio o 360dialog,
ambos tienen conector nativo en Make). Ese módulo dispara la conversación, y
cuando el bot termina de preguntar, hace el mismo POST a
`/webhook/meta-lead` pero ahora con `usado` y `pago` ya completos.

## Estructura del proyecto

```
crm-backend/
├── server.js       → el servidor (API + webhook)
├── package.json    → dependencias
├── leads.json      → se crea solo, ahí se guardan los leads
├── .env.example    → copiá esto como .env y poné tu token
└── public/
    └── index.html  → el panel que ven vos y tu equipo
```

## Endpoints del servidor

| Método | Ruta | Para qué sirve |
|---|---|---|
| GET | `/api/leads` | Lista todos los leads (lo usa el panel) |
| POST | `/api/leads` | Crea un lead manual |
| PATCH | `/api/leads/:id` | Edita un lead (ej: cambiar de etapa) |
| DELETE | `/api/leads/:id` | Borra un lead |
| POST | `/webhook/meta-lead?token=...` | Acá le pega Make.com con cada lead de Meta |
| GET | `/health` | Para chequear que el servidor está vivo |

## Seguridad

- No compartas tu `WEBHOOK_TOKEN` — es lo único que evita que cualquiera le mande
  leads falsos a tu panel.
- Este proyecto guarda los datos en un archivo (`leads.json`), suficiente para
  empezar. Si el volumen de leads crece mucho, en algún momento conviene pasar
  a una base de datos de verdad (Postgres, por ejemplo) — avisame cuando llegues
  a ese punto y lo armamos.
