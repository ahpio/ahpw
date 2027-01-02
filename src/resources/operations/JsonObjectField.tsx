import { createContext, useContext, useEffect, useId, useRef, useState, type ReactElement } from 'react';
import { TextField, type FormatRenderer, type FormatRendererProps } from '../../ui/index.js';
import { JSON_OBJECT_FORMAT, jsonTextOf, parseJsonObject } from './json-object.js';

/** Where a JSON object field says whether its text parses, so the form holding it can hold back its submit. */
export const JsonObjectValidity = createContext<((id: string, valid: boolean) => void) | null>(null);

/**
 * A free object field as JSON text. It holds the text it shows, so a draft
 * that does not parse stays on screen with its error and is not sent; a
 * value it did not send replaces the text, as a reset.
 */
export function JsonObjectField({ value, onChange, field, error }: FormatRendererProps): ReactElement {
  const id = useId();
  const report = useContext(JsonObjectValidity);
  const shown = JSON.stringify(value ?? {});
  const [text, setText] = useState(() => jsonTextOf(value));
  const [problem, setProblem] = useState<string | null>(null);
  const sent = useRef(shown);
  useEffect(() => {
    if (shown === sent.current) return;
    sent.current = shown;
    setText(jsonTextOf(value));
    setProblem(null);
  }, [shown, value]);
  useEffect(() => {
    report?.(id, problem === null);
  }, [report, id, problem]);
  useEffect(() => () => report?.(id, true), [report, id]);
  const edit = (next: string): void => {
    setText(next);
    const parsed = parseJsonObject(next);
    setProblem(parsed.error);
    if (parsed.error !== null) return;
    sent.current = JSON.stringify(parsed.value);
    onChange(parsed.value);
  };
  return (
    <TextField
      value={text}
      multiline
      rows={14}
      mono
      spellCheck={false}
      placeholder="{ }"
      readOnly={field.readOnly === true}
      ariaLabel={typeof field.title === 'string' ? field.title : 'JSON'}
      invalid={problem !== null}
      error={problem ?? error}
      onChange={edit}
    />
  );
}

/** The renderers a form draws its free object fields with. */
export const JSON_OBJECT_RENDERERS: Record<string, FormatRenderer> = { [JSON_OBJECT_FORMAT]: JsonObjectField };
