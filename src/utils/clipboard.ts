export function showToast(message: string): void {
  const root = document.getElementById('toast-root');
  if (!root) return;

  const toast = document.createElement('div');
  toast.className =
    'pointer-events-auto flex items-center gap-2 rounded-lg border border-teal-200/90 dark:border-emerald-500/30 bg-white/95 dark:bg-zinc-900/95 text-slate-800 dark:text-zinc-100 px-3.5 py-2 text-xs font-mono shadow-lg ring-1 ring-slate-900/5 dark:ring-0 backdrop-blur transition-all duration-200 translate-y-1 opacity-0';
  toast.innerHTML = `<span class="inline-block h-2 w-2 rounded-full bg-teal-500 dark:bg-emerald-400"></span><span></span>`;
  toast.querySelector('span:last-child')!.textContent = message;

  root.appendChild(toast);
  requestAnimationFrame(() => {
    toast.classList.remove('translate-y-1', 'opacity-0');
  });

  setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-1');
    setTimeout(() => toast.remove(), 200);
  }, 2000);
}

export async function copyToClipboard(text: string, label = 'Copied to clipboard'): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    showToast(label);
    return true;
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      showToast(label);
      return true;
    } catch {
      showToast('Copy failed — please copy manually');
      return false;
    } finally {
      textarea.remove();
    }
  }
}
