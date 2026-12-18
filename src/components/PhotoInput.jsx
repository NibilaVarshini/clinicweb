/**
 * Hidden image file input; the web stand-in for the mobile photo picker.
 * Call `ref.current.click()` to open it; `onPick(file)` receives a browser File.
 */
export default function PhotoInput({ ref, onPick, accept = 'image/*' }) {
  return (
    <input
      ref={ref}
      type="file"
      accept={accept}
      className="hidden"
      onChange={e => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (file) onPick(file);
      }}
    />
  );
}
