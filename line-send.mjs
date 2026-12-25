export default async (request) => {
  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
      status: 405, headers: { 'Content-Type': 'application/json' }
    });
  }

  const { LINE_CHANNEL_ACCESS_TOKEN, LINE_GROUP_ID, APP_SEND_PIN } = process.env;
  if (!LINE_CHANNEL_ACCESS_TOKEN || !LINE_GROUP_ID || !APP_SEND_PIN) {
    return new Response(JSON.stringify({ error: 'Netlify側のLINE送信設定がまだ完了していません。管理者に確認してください。' }), {
      status: 503, headers: { 'Content-Type': 'application/json' }
    });
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: '送信内容を読み取れませんでした。' }), {
      status: 400, headers: { 'Content-Type': 'application/json' }
    });
  }

  if (typeof payload.pin !== 'string' || payload.pin !== APP_SEND_PIN) {
    return new Response(JSON.stringify({ error: '送信用PINが違います。' }), {
      status: 401, headers: { 'Content-Type': 'application/json' }
    });
  }
  if (typeof payload.text !== 'string' || !payload.text.trim() || payload.text.length > 5000) {
    return new Response(JSON.stringify({ error: '送信する文章が空か、文字数の上限を超えています。' }), {
      status: 400, headers: { 'Content-Type': 'application/json' }
    });
  }

  const lineResponse = await fetch('https://api.line.me/v2/bot/message/push', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${LINE_CHANNEL_ACCESS_TOKEN}`
    },
    body: JSON.stringify({ to: LINE_GROUP_ID, messages: [{ type: 'text', text: payload.text }] })
  });

  if (!lineResponse.ok) {
    const detail = await lineResponse.text();
    console.error('LINE push failed:', lineResponse.status, detail);
    return new Response(JSON.stringify({ error: 'LINEへの送信に失敗しました。LINE設定やグループ参加状態を確認してください。' }), {
      status: 502, headers: { 'Content-Type': 'application/json' }
    });
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200, headers: { 'Content-Type': 'application/json' }
  });
};
