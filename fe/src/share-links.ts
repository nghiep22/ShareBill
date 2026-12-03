export const shortTokenPattern = /^[A-Za-z0-9_-]{22}$/;
export const inviteTokenPattern = /^(?:[A-Za-z0-9_-]{22}|[A-Za-z0-9_-]{43})$/;
export const paymentTokenPattern = /^(?:[A-Za-z0-9_-]{22}|[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/;

export function paymentRoute(token: string) {
  return (shortTokenPattern.test(token) ? 'p/' : 'thanh-toan/') + token;
}

export function inviteRoute(token: string) {
  return (shortTokenPattern.test(token) ? 'i/' : 'tham-gia/') + token;
}
