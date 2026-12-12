interface HoneypotFieldProps {
  id: string;
}

export function HoneypotField({ id }: HoneypotFieldProps) {
  return (
    <div className="absolute -left-[9999px] opacity-0 h-0 w-0 overflow-hidden" aria-hidden="true">
      <label htmlFor={id}>Website</label>
      <input
        type="text"
        id={id}
        name="website"
        tabIndex={-1}
        autoComplete="off"
      />
    </div>
  );
}
