/**
 * Makes every lab popup easier to use on a phone. Popups open as a bottom sheet that leaves the lab visible above it,
 * and each one gets a Hide button that shrinks it to a bar, so the student can look at the bench and then bring it back.
 * Works on any runtime's overlay container (#ov) without changing the runtime's own popups.
 */
import { t } from '../i18n';

export function enhanceSheets(container: HTMLElement): () => void {
  const decorate = () => {
    const ov = container.querySelector<HTMLElement>('.ov');
    const card = ov?.querySelector<HTMLElement>('.card');
    if (!ov || !card || card.querySelector(':scope > .sheet-bar')) return;
    ov.classList.remove('min');
    const title = card.querySelector('h2')?.textContent ?? 'Open popup';
    const bar = document.createElement('div');
    bar.className = 'sheet-bar';
    bar.innerHTML = `<span class="sheet-grip" aria-hidden="true"></span><span class="sheet-title"></span><button type="button" class="sheet-toggle" aria-expanded="true">${t('sheet.hide')}</button>`;
    bar.querySelector('.sheet-title')!.textContent = title;
    card.prepend(bar);
  };
  const onClick = (e: Event) => {
    const el = (e.target as Element).closest('.sheet-toggle, .ov.min .sheet-bar');
    if (!el) return;
    const ov = container.querySelector<HTMLElement>('.ov');
    if (!ov) return;
    const min = !ov.classList.contains('min');
    ov.classList.toggle('min', min);
    const btn = ov.querySelector<HTMLButtonElement>('.sheet-toggle');
    if (btn) { btn.textContent = min ? t('sheet.show') : t('sheet.hide'); btn.setAttribute('aria-expanded', String(!min)); }
    e.stopPropagation();
  };
  const mo = new MutationObserver(decorate);
  mo.observe(container, { childList: true, subtree: true });
  container.addEventListener('click', onClick, true);
  decorate();
  return () => { mo.disconnect(); container.removeEventListener('click', onClick, true); };
}
