export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const name = String(body?.name || '').trim().slice(0, 80);
  const email = String(body?.email || '').trim().toLowerCase().slice(0, 160);
  const subject = String(body?.subject || 'General Inquiry').trim().slice(0, 120);
  const message = String(body?.message || '').trim().slice(0, 2000);

  if (name.length < 2) {
    return Response.json({ error: 'Please enter your name (at least 2 characters).' }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }
  if (message.length < 10) {
    return Response.json({ error: 'Please write a message of at least 10 characters.' }, { status: 400 });
  }

  if (!env?.DB) {
    return Response.json(
      { error: 'Contact storage is not configured yet. Bind a Cloudflare D1 database as DB.' },
      { status: 503 },
    );
  }

  try {
    const id = crypto.randomUUID();
    await env.DB.prepare(
      'INSERT INTO contact_messages (id, name, email, subject, message) VALUES (?, ?, ?, ?, ?)',
    )
      .bind(id, name, email, subject, message)
      .run();

    return Response.json({ ok: true, id }, { status: 201 });
  } catch {
    return Response.json({ error: 'Could not save your message right now. Please try again.' }, { status: 500 });
  }
}
