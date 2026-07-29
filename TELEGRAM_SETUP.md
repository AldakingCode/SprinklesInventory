# Configurar el aviso diario por Telegram

El aviso diario le llega a tu esposa como un mensaje de Telegram cada mañana
(8:00 AM hora de Saltillo) con los pedidos apartados que se entregan en los
próximos 3 días. Es gratis. Se configura una sola vez.

## Paso 1 · Crear el bot (5 minutos)

1. En Telegram, busca el contacto **@BotFather** (tiene palomita azul de
   verificado) y ábrelo.
2. Escríbele `/newbot` y sigue las instrucciones: te pedirá un nombre (ej.
   "Avisos Sprinkles") y un usuario que debe terminar en "bot" (ej.
   `sprinkles_avisos_bot`).
3. Al terminar te da un **token**, algo como
   `7812345678:AAH...largo...`. Ese es tu `TELEGRAM_BOT_TOKEN`. Cópialo.

## Paso 2 · Obtener el chat ID de tu esposa

El bot solo puede escribirle a quien primero le haya hablado.

1. Que tu esposa (desde SU teléfono) busque el bot que creaste por su usuario
   (ej. `@sprinkles_avisos_bot`), lo abra y le mande cualquier mensaje, por
   ejemplo "hola".
2. En un navegador, abre esta dirección reemplazando `TU_TOKEN` por el token
   del paso 1:

   ```
   https://api.telegram.org/botTU_TOKEN/getUpdates
   ```

3. En la respuesta busca `"chat":{"id":NÚMERO`. Ese `NÚMERO` (puede ser
   negativo) es el `TELEGRAM_CHAT_ID`. Cópialo.

   Si sale vacío (`"result":[]`), es que el mensaje de tu esposa no llegó aún;
   que lo reenvíe y recarga la página.

## Paso 3 · Un secreto para proteger el cron

Genera una cadena aleatoria para `CRON_SECRET` (evita que alguien dispare el
aviso desde fuera):

```bash
node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"
```

## Paso 4 · Poner las 3 variables en Vercel

En vercel.com → tu proyecto → Settings → Environment Variables, agrega:

| Nombre | Valor |
|---|---|
| `TELEGRAM_BOT_TOKEN` | el token del paso 1 |
| `TELEGRAM_CHAT_ID` | el número del paso 2 |
| `CRON_SECRET` | la cadena del paso 3 |

Luego redespliega (Deployments → los tres puntos del último → Redeploy) para
que tome las variables.

## Probar sin esperar al día siguiente

El cron corre solo cada mañana, pero puedes probarlo manualmente. En Vercel,
tu proyecto → pestaña **Cron Jobs**, verás el job `/api/cron/resumen-diario`
con un botón para ejecutarlo (Run/Trigger). Al dispararlo, si hay pedidos con
entrega en los próximos 3 días, a tu esposa le debe llegar el mensaje.

## Cambiar la hora del aviso

En `vercel.json`, el valor `"0 14 * * *"` significa 14:00 UTC = 8:00 AM en
Saltillo (UTC-6). Para otra hora, ajusta el número (formato: minuto hora, en
UTC). Ejemplo, para las 7:00 AM Saltillo sería `"0 13 * * *"`. Cambia, haz
commit y push.

> Nota: el plan gratuito (Hobby) de Vercel permite **un** cron al día, que es
> justo lo que usamos.
