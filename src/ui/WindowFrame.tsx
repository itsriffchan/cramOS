import { useLayoutEffect, useRef } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { Icon, type IconName } from './Icon';
import type { WindowAction, WindowId, WindowState } from '../features/desktop/windows';

export function WindowFrame(props: {
  id: WindowId; title: string; icon: IconName; state: WindowState; focused: boolean; level: number;
  focusTicket: number; children: ComponentChildren; onAction: (action: WindowAction) => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => { if (props.focusTicket > 0) heading.current?.focus(); }, [props.focusTicket]);
  const { id, title, state, onAction } = props;
  return <section class={`window window-${id} snap-${state.snap} ${state.maximized ? 'maximized' : ''} ${props.focused ? 'focused' : ''}`} style={{ zIndex: props.level + 2 }} aria-labelledby={`${id}-title`}
    onPointerDown={() => onAction({ type: 'focus', id })} onFocusIn={() => { if (!props.focused) onAction({ type: 'focus', id }); }}>
    <header class="window-bar"><h2 ref={heading} id={`${id}-title`} tabIndex={-1}><Icon name={props.icon} />{title}</h2><div class="window-controls">
      <button title="Minimize" aria-label={`Minimize ${title}`} onClick={() => onAction({ type: 'minimize', id })}><Icon name="minimize" /></button>
      <button title={state.maximized ? 'Restore' : 'Maximize'} aria-label={`${state.maximized ? 'Restore' : 'Maximize'} ${title}`} onClick={() => onAction({ type: 'maximize', id })}><Icon name="maximize" /></button>
      <button title="Close" aria-label={`Close ${title}`} onClick={() => onAction({ type: 'close', id })}><Icon name="close" /></button>
    </div></header>
    <div class="window-layout" aria-label={`Position ${title}`}><span>Position</span>{(['left', 'center', 'right'] as const).map(snap => <button aria-pressed={!state.maximized && state.snap === snap} onClick={() => onAction({ type: 'snap', id, snap })}>{snap[0]!.toUpperCase() + snap.slice(1)}</button>)}</div>
    <div class="window-content">{props.children}</div>
  </section>;
}
