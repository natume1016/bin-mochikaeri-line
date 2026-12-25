import { createHmac, timingSafeEqual } from 'node:crypto';

export default async (request) => {
  if (request.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const channelSecret = process.env.LINE_CHANNEL_SECRET;
  if (!channelSecret) {
    console.error('Missing LINE_CHANNEL_SECRET environment variable.');
    return new Response('Server configuration error', { status: 500 });
  }

  const body = await request.text();
  const signature = request.headers.get('x-line-signature') || '';
  const expected = createHmac('sha256', channelSecret).update(body).digest('base64');
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return new Response('Unauthorized', { status: 401 });
  }

  try {
    const payload = JSON.parse(body);
    for (const event of payload.events || []) {
      const source = event.source || {};
      if (source.type === 'group' && source.groupId) {
        // Copy this ID from Netlify function logs into LINE_GROUP_ID environment variable.
        console.log(`LINE_GROUP_ID_FOUND=${source.groupId}`);
      } else if (source.type === 'room' && source.roomId) {
        console.log(`LINE_ROOM_ID_FOUND=${source.roomId}`);
      }
    }
  } catch (error) {
    console.error('Invalid webhook payload:', error.message);
    return new Response('Bad Request', { status: 400 });
  }

  return new Response('OK', { status: 200 });
};
