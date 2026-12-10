import { useLayoutEffect, useRef } from 'preact/hooks';
export function InfoDialog({ title, text, onClose }: { title: string; text: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.showModal();
    return () => { dialog.current?.close(); if (previous?.isConnected) previous.focus(); };
  }, []);
  return <dialog ref={dialog} onClose={onClose} aria-labelledby="info-title" aria-describedby="info-text"><h2 id="info-title">{title}</h2><p id="info-text">{text}</p><form method="dialog"><button class="primary" onClick={event => { event.preventDefault(); onClose(); }}>Got it</button></form></dialog>;
}
