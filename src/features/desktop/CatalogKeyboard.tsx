type Keycap = [code: string, label: string, width?: number];

const keyRows: Keycap[][] = [
  [['Escape', 'Esc'], ['Backquote', '`'], ['Digit1', '1'], ['Digit2', '2'], ['Digit3', '3'], ['Digit4', '4'], ['Digit5', '5'], ['Digit6', '6'], ['Digit7', '7'], ['Digit8', '8'], ['Digit9', '9'], ['Digit0', '0'], ['Minus', '−'], ['Equal', '='], ['Backspace', '⌫', 1.7]],
  [['Tab', 'Tab', 1.4], ['KeyQ', 'Q'], ['KeyW', 'W'], ['KeyE', 'E'], ['KeyR', 'R'], ['KeyT', 'T'], ['KeyY', 'Y'], ['KeyU', 'U'], ['KeyI', 'I'], ['KeyO', 'O'], ['KeyP', 'P'], ['BracketLeft', '['], ['BracketRight', ']'], ['Backslash', '\\']],
  [['CapsLock', 'Caps', 1.75], ['KeyA', 'A'], ['KeyS', 'S'], ['KeyD', 'D'], ['KeyF', 'F'], ['KeyG', 'G'], ['KeyH', 'H'], ['KeyJ', 'J'], ['KeyK', 'K'], ['KeyL', 'L'], ['Semicolon', ';'], ['Quote', "'"], ['Enter', 'Enter', 2]],
  [['ShiftLeft', 'Shift', 2.2], ['KeyZ', 'Z'], ['KeyX', 'X'], ['KeyC', 'C'], ['KeyV', 'V'], ['KeyB', 'B'], ['KeyN', 'N'], ['KeyM', 'M'], ['Comma', ','], ['Period', '.'], ['Slash', '/'], ['ShiftRight', 'Shift', 2.55]],
  [['ControlLeft', 'Ctrl', 1.4], ['MetaLeft', '◇'], ['AltLeft', 'Alt'], ['Space', '', 4.4], ['AltRight', 'Alt'], ['ControlRight', 'Ctrl', 1.4], ['Home', 'Home'], ['End', 'End'], ['Delete', 'Del'], ['ArrowLeft', '←'], ['ArrowUp', '↑'], ['ArrowDown', '↓'], ['ArrowRight', '→']],
];

export function CatalogKeyboard({ pressed }: { pressed: ReadonlySet<string> }) {
  return <div class="catalog-keyboard" aria-hidden="true">
    {keyRows.map(row => <div class="catalog-keyboard-row" key={row[0]![0]}>
      {row.map(([code, label, width = 1]) => <span key={code} class="catalog-keycap" data-key={code}
        data-pressed={pressed.has(code) || undefined} style={{ flexGrow: width }}>{label}</span>)}
    </div>)}
  </div>;
}
