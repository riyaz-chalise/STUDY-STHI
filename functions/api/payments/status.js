export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const cleanEmail = String(url.searchParams.get('email') || '').trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || !env?.DB) {
    return Response.json({
      isPro: false,
      proPlan: null,
      pendingCount: 0,
      latestStatus: null,
    });
  }

  try {
    const userRow = await env.DB.prepare('SELECT is_pro, pro_plan FROM users WHERE email = ?')
      .bind(cleanEmail)
      .first();
    const pendingRow = await env.DB.prepare(
      "SELECT COUNT(*) AS cnt FROM payment_submissions WHERE user_email = ? AND status = 'pending'",
    )
      .bind(cleanEmail)
      .first();
    const latestRow = await env.DB.prepare(
      'SELECT status FROM payment_submissions WHERE user_email = ? ORDER BY created_at DESC LIMIT 1',
    )
      .bind(cleanEmail)
      .first();

    return Response.json({
      isPro: Boolean(userRow?.is_pro),
      proPlan: userRow?.pro_plan ?? null,
      pendingCount: Number(pendingRow?.cnt || 0),
      latestStatus: latestRow?.status ?? null,
    });
  } catch {
    return Response.json({
      isPro: false,
      proPlan: null,
      pendingCount: 0,
      latestStatus: null,
    });
  }
}
