import type { ReactElement } from 'react';
import { useI18n } from '@softov/scena/react';
import { Pill, TextField, type FormatRenderer, type FormatRendererProps } from '../../ui/index.js';
import { isSecretRef } from '../../bridges/connectors.js';
import { SECRET_FORMAT, SECRET_HELD } from './form.js';
import './secret-input.css';

/** What a secret field holds, as the fields view says it. */
export type SecretState = 'saved' | 'unset' | 'typed' | 'other';

/**
 * What a secret field holds: its own saved secret, as its reference or left
 * empty over one the vault holds; nothing; text, which replaces it; or a
 * reference to another secret, which the form does not send.
 */
export function secretState(value: unknown, held: string | undefined): SecretState {
  if (isSecretRef(value)) return value.$secret === held ? 'saved' : 'other';
  if (typeof value === 'string' && value !== '') return 'typed';
  // `""` keeps what the vault holds; a field left out drops it.
  return value === '' && held !== undefined ? 'saved' : 'unset';
}

/**
 * A secret field, as `adapterSchema` draws it: a password that is empty until
 * a person types, and a tag that says whether the vault holds one. Typing
 * replaces the saved secret, and emptying the field puts its reference back,
 * which keeps it. The field's label and description are drawn around it.
 */
export function SecretInput({ value, onChange, field }: FormatRendererProps): ReactElement {
  const { t } = useI18n();
  const heldName = (field as Record<string, unknown>)[SECRET_HELD];
  const held = typeof heldName === 'string' ? heldName : undefined;
  const state = secretState(value, held);
  const typed = typeof value === 'string' ? value : '';
  const tag = state === 'saved'
    ? <Pill label={t('connectors/form/secret/saved')} title={t('connectors/form/secret/savedHint')} on />
    : state === 'unset'
      ? <Pill label={t('connectors/form/secret/unset')} />
      : state === 'other' && isSecretRef(value)
        ? <Pill label={t('connectors/form/secret/other', { name: value.$secret })} color="var(--oo-color-danger)" />
        : null;
  return (
    <div className="web-secret-input" data-state={state}>
      <TextField
        type="password"
        value={typed}
        placeholder={state === 'saved' ? t('connectors/form/secret/placeholder') : undefined}
        readOnly={field.readOnly === true}
        ariaLabel={typeof field.title === 'string' ? field.title : undefined}
        autoComplete="new-password"
        onChange={(next) => onChange(next === '' && held !== undefined ? { $secret: held } : next)}
      />
      {tag === null ? null : <span className="web-secret-input__tag">{tag}</span>}
    </div>
  );
}

/** The format renderers of a form drawn from `adapterSchema`. */
export const SECRET_RENDERERS: Record<string, FormatRenderer> = { [SECRET_FORMAT]: SecretInput };
