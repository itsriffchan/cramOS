type Keycap = [code: string, label: string, width?: number];

const functionGroups: Keycap[][] = [
  [['Escape', 'Esc']],
  ...[1, 5, 9].map(start => Array.from({ length: 4 }, (_, index): Keycap => {
    const key = `F${start + index}`;
    return [key, key];
  })),
];

const systemKeys: Keycap[] = [['PrintScreen', 'Prt'], ['ScrollLock', 'Scr'], ['Pause', 'Pse']];

const keyRows: Keycap[][] = [
  [['Backquote', '`'], ['Digit1', '1'], ['Digit2', '2'], ['Digit3', '3'], ['Digit4', '4'], ['Digit5', '5'], ['Digit6', '6'],
    ['Digit7', '7'], ['Digit8', '8'], ['Digit9', '9'], ['Digit0', '0'], ['Minus', '−'], ['Equal', '='], ['Backspace', '⌫', 2]],
  [['Tab', 'Tab', 1.5], ['KeyQ', 'Q'], ['KeyW', 'W'], ['KeyE', 'E'], ['KeyR', 'R'], ['KeyT', 'T'], ['KeyY', 'Y'],
    ['KeyU', 'U'], ['KeyI', 'I'], ['KeyO', 'O'], ['KeyP', 'P'], ['BracketLeft', '['], ['BracketRight', ']'], ['Backslash', '\\', 1.5]],
  [['CapsLock', 'Caps', 1.75], ['KeyA', 'A'], ['KeyS', 'S'], ['KeyD', 'D'], ['KeyF', 'F'], ['KeyG', 'G'], ['KeyH', 'H'],
    ['KeyJ', 'J'], ['KeyK', 'K'], ['KeyL', 'L'], ['Semicolon', ';'], ['Quote', "'"], ['Enter', 'Enter', 2.25]],
  [['ShiftLeft', 'Shift', 2.25], ['KeyZ', 'Z'], ['KeyX', 'X'], ['KeyC', 'C'], ['KeyV', 'V'], ['KeyB', 'B'],
    ['KeyN', 'N'], ['KeyM', 'M'], ['Comma', ','], ['Period', '.'], ['Slash', '/'], ['ShiftRight', 'Shift', 2.75]],
  [['ControlLeft', 'Ctrl', 1.5], ['MetaLeft', '◇', 1.25], ['AltLeft', 'Alt', 1.25], ['Space', '', 7],
    ['AltRight', 'Alt', 1.25], ['ContextMenu', 'Menu', 1.25], ['ControlRight', 'Ctrl', 1.5]],
];

const navigationKeys: Keycap[] = [
  ['Insert', 'Ins'], ['Home', 'Home'], ['PageUp', 'Pg↑'],
  ['Delete', 'Del'], ['End', 'End'], ['PageDown', 'Pg↓'],
  ['ArrowUp', '↑'], ['ArrowLeft', '←'], ['ArrowDown', '↓'], ['ArrowRight', '→'],
];

const numberKeys: Keycap[] = [
  ['NumLock', 'Num'], ['NumpadDivide', '/'], ['NumpadMultiply', '×'], ['NumpadSubtract', '−'],
  ['Numpad7', '7'], ['Numpad8', '8'], ['Numpad9', '9'], ['NumpadAdd', '+'],
  ['Numpad4', '4'], ['Numpad5', '5'], ['Numpad6', '6'],
  ['Numpad1', '1'], ['Numpad2', '2'], ['Numpad3', '3'], ['NumpadEnter', '↵'],
  ['Numpad0', '0'], ['NumpadDecimal', '.'],
];

export function CatalogKeyboard({ pressed }: { pressed: ReadonlySet<string> }) {
  const keycap = ([code, label, width = 1]: Keycap) => <span key={code} class="catalog-keycap" data-key={code}
    data-pressed={pressed.has(code) || undefined} style={{ flexGrow: width }}>{label}</span>;

  return <div class="catalog-keyboard" aria-hidden="true">
    <div class="catalog-keyboard-functions">
      {functionGroups.map(group => <div class="catalog-keyboard-row" key={group[0]![0]}>{group.map(keycap)}</div>)}
    </div>
    <div class="catalog-keyboard-system">{systemKeys.map(keycap)}</div>
    <div class="catalog-keyboard-indicators"><span /><span /><span /></div>
    <div class="catalog-keyboard-main">
      {keyRows.map(row => <div class="catalog-keyboard-row" key={row[0]![0]}>{row.map(keycap)}</div>)}
    </div>
    <div class="catalog-keyboard-nav">{navigationKeys.map(keycap)}</div>
    <div class="catalog-keyboard-numpad">{numberKeys.map(keycap)}</div>
  </div>;
}
