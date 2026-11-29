import { Fragment, type ReactNode } from 'react';

// Fills {name} placeholders of an already translated text with React nodes (e.g. highlighted values),
// so each language keeps its own word order. Unknown placeholders stay as text.
export function richText(template: string, values: Record<string, ReactNode>): ReactNode {
  return template.split(/(\{\w+\})/).map((part, index) => {
    const name = /^\{(\w+)\}$/.exec(part)?.[1];
    return name && name in values ? <Fragment key={index}>{values[name]}</Fragment> : part;
  });
}
