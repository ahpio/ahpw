import type { KeyboardEvent, Ref } from 'react';

/**
 * The field for a sign-in code: a password input React does not control, so
 * the code is never in React's state or in the input's `value` attribute.
 * Only `sendCode` reads it, through `inputRef`, and empties it. The browser
 * is asked not to fill, keep, correct or capitalise it. Drawn with the
 * classes of ahpw's `TextField`.
 */
export function CodeInput({ id, label, inputRef, disabled, onFilled, onEnter }: {
  id: string;
  label: string;
  inputRef: Ref<HTMLInputElement>;
  disabled: boolean;
  /** Whether the field holds anything, never what. */
  onFilled: (filled: boolean) => void;
  onEnter: () => void;
}) {
  const keyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    onEnter();
  };
  return (
    <label className="oo-field" htmlFor={id}>
      <span className="oo-field__label">{label}</span>
      <div className="oo-control">
        <input
          id={id}
          ref={inputRef}
          className="oo-input"
          type="password"
          name="sign-in-code"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="send"
          disabled={disabled}
          onInput={(event) => onFilled(event.currentTarget.value !== '')}
          onKeyDown={keyDown}
        />
      </div>
    </label>
  );
}
