import TextField from './TextField';

/** Web version of DatePicker: a native date input (value 'YYYY-MM-DD'). minDate/maxDate map to min/max. */
export default function DateInput({ minDate, maxDate, ...rest }) {
  return <TextField type="date" min={minDate} max={maxDate} {...rest} />;
}
