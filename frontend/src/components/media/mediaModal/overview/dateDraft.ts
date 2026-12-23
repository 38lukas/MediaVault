import { useState } from 'react';

// ISO (YYYY-MM-DD) -> German display (TT.MM.JJJJ).
export function isoToDisplay(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return match ? `${match[3]}.${match[2]}.${match[1]}` : '';
}

// Adds the dots of TT.MM.JJJJ while typing; a typed separator ends a part early (1.3.2026).
function formatTyped(raw: string): string {
  const parts = [''];
  for (let i = 0; i < raw.length; i += 1) {
    const isDigit = /\d/.test(raw[i]);
    const last = parts.length - 1;
    const full = parts[last].length >= (last < 2 ? 2 : 4);
    if (!isDigit) {
      // An emptied day or month keeps its place while something follows it.
      if (last < 2 && (parts[last] || (raw[i] === '.' && /\d/.test(raw.slice(i))))) parts.push('');
    } else if (!full) {
      parts[last] += raw[i];
    } else if (last < 2 && (i + 1 === raw.length || /\d/.test(raw[i + 1]))) {
      // Before a separator the extra digit was typed into a full part and is dropped instead.
      parts.push(raw[i]);
    }
  }
  return parts.join('.');
}

// Complete, real calendar date typed as TT.MM.JJJJ -> ISO, otherwise ''.
function displayToIso(display: string): string {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(display);
  if (!match) return '';
  const [, day, month, year] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  const valid =
    Number(year) >= 1900 &&
    date.getFullYear() === Number(year) &&
    date.getMonth() === Number(month) - 1 &&
    date.getDate() === Number(day);
  return valid ? `${year}-${month}-${day}` : '';
}

// 1.3.26 -> 01.03.2026; two-digit years beyond next year belong to the last century.
function expandShort(display: string): string {
  const match = /^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})$/.exec(display);
  if (!match) return display;
  const [, day, month, year] = match;
  const century = Number(year) <= (new Date().getFullYear() % 100) + 1 ? '20' : '19';
  return `${day.padStart(2, '0')}.${month.padStart(2, '0')}.${year.length === 2 ? century + year : year}`;
}

// Typed text of a date field. onChange only gets a complete, real ISO date or '' for an emptied field.
export function useDateDraft(value: string, onChange: (value: string) => void) {
  const [text, setText] = useState(() => isoToDisplay(value));
  const [syncedValue, setSyncedValue] = useState(value);

  // Follow outside changes (loading an entry, picking from the calendar) but not our own partial typing.
  if (value !== syncedValue) {
    setSyncedValue(value);
    if (displayToIso(text) !== value) setText(isoToDisplay(value));
  }

  const update = (next: string) => {
    setText(next);
    const iso = displayToIso(next);
    if (iso || !next) onChange(iso);
  };

  return {
    text,
    invalid: text !== '' && displayToIso(text) === '',
    type: (input: HTMLInputElement) => {
      const caret = input.selectionStart ?? input.value.length;
      const inMiddle = caret < input.value.length;
      update(formatTyped(input.value));
      // Reformatting moves the caret to the end; put it back when editing in the middle.
      if (inMiddle) requestAnimationFrame(() => input.setSelectionRange(caret, caret));
    },
    // Accepts short input once the user leaves the field or presses Enter.
    commit: () => {
      const full = expandShort(text);
      if (full !== text) update(full);
    },
    pick: (iso: string) => {
      setText(isoToDisplay(iso));
      onChange(iso);
    },
  };
}
