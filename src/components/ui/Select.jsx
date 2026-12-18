import Field from './Field';
import inputClass from './inputClass';

/**
 * Web version of CustomDropdown: a native <select>.
 * options: [{ label, value }]. Works with register(), or pass value + onChange(value).
 */
export default function Select({
  label,
  error,
  hint,
  required,
  options = [],
  placeholder = 'Select',
  onChange,
  onValueChange,
  className,
  ref,
  ...rest
}) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      {id => (
        <select
          id={id}
          ref={ref}
          aria-invalid={!!error}
          className={inputClass(error)}
          onChange={e => {
            onChange?.(e);
            onValueChange?.(e.target.value);
          }}
          {...rest}>
          {placeholder != null ? <option value="">{placeholder}</option> : null}
          {options.map(o => (
            <option key={String(o.value)} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}
