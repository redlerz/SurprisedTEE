Deno.serve((req) => {
  const url = new URL(req.url);
  const orderId = url.searchParams.get('order_id') ?? '';
  const result = url.searchParams.get('result') === 'cancel' ? 'cancel' : 'success';
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) {
    return new Response('Unknown order.', { status: 400 });
  }
  const deepLink = `surprisetee://checkout?order_id=${orderId}&result=${result}`;
  const html = `<!doctype html>
<html lang="en">
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Return to SURPRISE tee</title>
<body style="font-family: sans-serif; background:#0a0a0a; color:#fff; padding:32px;">
  <h1>${result === 'success' ? 'Payment received' : 'Payment cancelled'}</h1>
  <p><a href="${deepLink}" style="color:#FF3366;">Open the SURPRISE tee app</a></p>
  <script>location.replace(${JSON.stringify(deepLink)});</script>
</body>
</html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
});
