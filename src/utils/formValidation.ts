/**
 * Utilitário para localizar e rolar suavemente até ao primeiro campo inválido de um formulário.
 */
export function scrollToInvalidFormField(
  container: HTMLElement | null | undefined,
  fieldKey?: string
): void {
  if (!fieldKey) return;
  const root: ParentNode = container || document;

  // Procurar por data-field-key primeiro dentro do contentor, depois globalmente
  let target = root.querySelector<HTMLElement>(`[data-field-key="${fieldKey}"]`);
  if (!target && container) {
    target = document.querySelector<HTMLElement>(`[data-field-key="${fieldKey}"]`);
  }
  if (!target) return;

  try {
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch {
    target.scrollIntoView();
  }

  window.setTimeout(() => {
    const focusable = target!.matches('input, select, textarea, button')
      ? target!
      : target!.querySelector<HTMLElement>('input:not([type="hidden"]), select, textarea, button');
    if (focusable && typeof focusable.focus === 'function') {
      try {
        focusable.focus({ preventScroll: true });
      } catch {
        focusable.focus();
      }
    }
  }, 180);
}
