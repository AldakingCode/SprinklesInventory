// Envía un mensaje de texto a un chat de Telegram usando el Bot API.
// Necesita dos variables de entorno:
//   TELEGRAM_BOT_TOKEN  — el token que da BotFather al crear el bot
//   TELEGRAM_CHAT_ID    — el id del chat de la destinataria (tu esposa)
export async function enviarTelegram(texto) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    throw new Error('Faltan TELEGRAM_BOT_TOKEN o TELEGRAM_CHAT_ID');
  }

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: texto,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    }),
  });

  const data = await res.json();
  if (!data.ok) {
    throw new Error(`Telegram: ${data.description || 'error al enviar'}`);
  }
  return data;
}
