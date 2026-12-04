// Client-side PayU handoff. PayU is a redirect gateway: after the checkout
// endpoint returns the signed intent, the browser form-POSTs it to PayU's
// hosted page. Kept separate from src/lib/payu.ts because that module pulls
// in crypto and secrets and must never reach the browser bundle.

interface PayuIntentPayload {
  action?: unknown;
  fields?: unknown;
}

/**
 * Starts a PayU payment and navigates the browser to it. Resolves false when
 * the endpoint rejected the request (busy flags can then be cleared); resolves
 * true once the form submit has taken the page away to PayU.
 */
export async function startPayuCheckout(
  body: Record<string, unknown>,
  onError?: (message: string) => void
): Promise<boolean> {
  try {
    const res = await fetch('/api/billing/payu/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as PayuIntentPayload;
    if (!res.ok || typeof data.action !== 'string' || !data.fields || typeof data.fields !== 'object') {
      onError?.((data as { error?: string }).error || 'Could not start checkout');
      return false;
    }

    const form = document.createElement('form');
    form.method = 'POST';
    form.action = data.action;
    form.style.display = 'none';
    for (const [name, value] of Object.entries(data.fields as Record<string, string>)) {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      input.value = value;
      form.appendChild(input);
    }
    document.body.appendChild(form);
    form.submit();
    return true;
  } catch (error) {
    onError?.(error instanceof Error ? error.message : 'Could not start checkout');
    return false;
  }
}
