import { useId, useLayoutEffect, useRef } from 'preact/hooks';
import type { ComponentChildren } from 'preact';

export function ConfirmDialog({ title, children, confirm, onConfirm, onCancel }: { title: string; children: ComponentChildren; confirm: string; onConfirm: () => void; onCancel: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), cancel = useRef<HTMLButtonElement>(null), id = useId();
  useLayoutEffect(() => {
    const previous = document.activeElement as HTMLElement | null, dialog = ref.current;
    dialog?.showModal(); cancel.current?.focus();
    return () => { dialog?.close(); if (previous?.isConnected) previous.focus(); };
  }, []);
  return <dialog ref={ref} aria-labelledby={`${id}-title`} aria-describedby={`${id}-body`} onCancel={event => { event.preventDefault(); onCancel(); }}>
    <h2 id={`${id}-title`}>{title}</h2><div id={`${id}-body`}>{children}</div>
    <div class="study-actions"><button ref={cancel} onClick={onCancel}>Cancel</button><button class="primary" onClick={onConfirm}>{confirm}</button></div>
  </dialog>;
}
