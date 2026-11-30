export const context = {
  username: 'preview',
  postId: 'preview',
};

export function requestExpandedMode(_event: Event, entry: string): void {
  window.dispatchEvent(new CustomEvent('cairn-expand', { detail: entry }));
}

export function navigateTo(url: string): void {
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function showToast(message: string): void {
  window.dispatchEvent(new CustomEvent('cairn-toast', { detail: message }));
}
