export function isTelegramWebApp(): boolean {
  return Boolean(window.Telegram?.WebApp?.initData);
}
