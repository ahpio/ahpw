import type { ReactElement } from 'react';

type Bag = Record<string, unknown>;

const isBag = (value: unknown): value is Bag => typeof value === 'object' && value !== null && !Array.isArray(value);
const isPlain = (value: unknown): boolean => !isBag(value) && !Array.isArray(value);

/** What an item of a list of objects is called: its title, name, label or id, else its place. */
export function labelOfItem(item: unknown, index: number): string {
  if (isBag(item)) {
    for (const key of ['title', 'name', 'label', 'id']) {
      const held = item[key];
      if (typeof held === 'string' && held !== '') return held;
    }
  }
  return `#${String(index + 1)}`;
}

/** A value with no object in it, as one line of words. */
const lineOf = (value: unknown): string => {
  if (Array.isArray(value)) return value.map(lineOf).join(', ');
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (value === null || value === undefined) return '';
  return String(value);
};

const quiet = { color: 'var(--oo-color-muted, #888)' } as const;
const inner = { margin: '4px 0 4px 14px', display: 'grid', gap: 4 } as const;

function Entry({ name, value, open }: { name: string; value: unknown; open: boolean }): ReactElement | null {
  if (value === undefined || value === null || value === '') return null;
  if (isPlain(value) || (Array.isArray(value) && value.every(isPlain))) {
    if (Array.isArray(value) && value.length === 0) return null;
    return <div><span style={quiet}>{name}</span>{' '}{lineOf(value)}</div>;
  }
  if (isBag(value) && Object.keys(value).length === 0) return null;
  return (
    <details open={open}>
      <summary><span style={quiet}>{name}</span></summary>
      <ValueTree value={value} />
    </details>
  );
}

/**
 * A value read as a tree: a list of objects is one line for each item, named by its title or name, that opens to
 * its own fields; an object is its fields, the ones that hold more folding under their names. Plain values stay on a
 * line. Read only.
 */
export function ValueTree({ value, open = false }: { value: unknown; open?: boolean }): ReactElement {
  if (Array.isArray(value) && !value.every(isPlain)) {
    return (
      <div style={inner}>
        {value.map((item, index) => (
          <details key={index} open={open}>
            <summary>{labelOfItem(item, index)}</summary>
            <ValueTree value={item} />
          </details>
        ))}
      </div>
    );
  }
  if (isBag(value)) {
    return (
      <div style={inner}>
        {Object.entries(value).map(([name, held]) => <Entry key={name} name={name} value={held} open={false} />)}
      </div>
    );
  }
  return <div style={inner}>{lineOf(value)}</div>;
}
