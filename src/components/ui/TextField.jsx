import Field from './Field';
import inputClass from './inputClass';

/**
 * Web version of CustomTextInput. Works with react-hook-form's register():
 *   <TextField label="Email" {...register('email')} error={errors.email?.message} />
 * `multiline` renders a textarea.
 */
export default function TextField({ label, error, hint, required, icon: Icon, multiline, rows = 3, className, ref, ...rest }) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      {id => (
        <div className="relative">
          {Icon ? <Icon className="pointer-events-none absolute left-3 top-2.5 size-4 text-ink-muted" /> : null}
          {multiline ? (
            <textarea id={id} ref={ref} rows={rows} aria-invalid={!!error} className={inputClass(error, Icon)} {...rest} />
          ) : (
            <input id={id} ref={ref} aria-invalid={!!error} className={inputClass(error, Icon)} {...rest} />
          )}
        </div>
      )}
    </Field>
  );
}
