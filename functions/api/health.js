export async function onRequestGet({ env }) {
  const aiConfigured = Boolean(String(env?.GEMINI_API_KEY || '').trim());
  const d1Bound = Boolean(env?.DB);
  const emailAlertsConfigured = Boolean(
    String(env?.RESEND_API_KEY || '').trim() && String(env?.ALERT_EMAIL || '').trim(),
  );

  return Response.json({
    ok: true,
    runtime: 'cloudflare-pages',
    aiConfigured,
    paymentsConfigured: d1Bound,
    contactConfigured: d1Bound,
    emailAlertsConfigured,
    checkedAt: new Date().toISOString(),
  });
}
