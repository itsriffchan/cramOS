import { useLayoutEffect, useRef } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { Icon, type IconName } from './Icon';
import type { WindowAction, WindowId, WindowState } from '../features/desktop/windows';
import type { ResizeEdge } from '../features/desktop/geometry';
import { useWindowGeometry } from './useWindowGeometry';

const resizeEdges: readonly ResizeEdge[] = ['n', 's', 'e', 'w', 'nw', 'ne', 'sw', 'se'];

export function WindowFrame(props: {
  id: WindowId; title: string; icon: IconName; state: WindowState; focused: boolean; level: number;
  focusTicket: number; focusTarget?: string | undefined; children: ComponentChildren; onAction: (action: WindowAction) => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    if (props.focusTicket <= 0) return;
    const target = props.focusTarget ? document.getElementById(props.focusTarget) : null;
    (target ?? heading.current)?.focus();
  }, [props.focusTicket, props.focusTarget]);
  const { id, title, state, onAction } = props;
  const geometry = useWindowGeometry(id, state, onAction);
  return <section ref={geometry.frame} class={`window window-${id} snap-${state.snap} ${state.bounds ? 'custom-layout' : ''} ${state.maximized ? 'maximized' : ''} ${props.focused ? 'focused' : ''}`} style={{ zIndex: props.level + 2 }} aria-labelledby={`${id}-title`}
    onPointerDown={event => { if (!event.defaultPrevented && !props.focused) onAction({ type: 'focus', id }); }} onFocusIn={() => { if (!props.focused) onAction({ type: 'focus', id }); }} onKeyDown={geometry.escape}>
    <header class="window-bar" onPointerDown={event => geometry.begin(event, 'move')} {...geometry.pointer}><h2 ref={heading} id={`${id}-title`} tabIndex={-1}><Icon name={props.icon} />{title}</h2><div class="window-controls">
      <button title="Minimize" aria-label={`Minimize ${title}`} onClick={() => onAction({ type: 'minimize', id })}><Icon name="minimize" /></button>
      <button title={state.maximized ? 'Restore' : 'Maximize'} aria-label={`${state.maximized ? 'Restore' : 'Maximize'} ${title}`} onClick={() => onAction({ type: 'maximize', id })}><Icon name="maximize" /></button>
      <button title="Close" aria-label={`Close ${title}`} onClick={() => onAction({ type: 'close', id })}><Icon name="close" /></button>
    </div></header>
    <div class="window-content">{props.children}</div>
    {!state.maximized && resizeEdges.map(edge => <div key={edge} aria-hidden="true" class={`window-resize window-resize-${edge}`} onPointerDown={event => geometry.begin(event, `resize-${edge}`)} {...geometry.pointer} />)}
  </section>;
}
