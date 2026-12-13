import { useId } from "react";

// Extra props (required, minLength, maxLength, autoComplete...) go to the <input>.
export default function TextField({ label, type, placeholder, value, onChange, ...inputProps }) {
  const id = useId();
  return (
    <div className="input-group">
      {label && <label htmlFor={id}>{label}</label>}
      <input
        id={id}
        type={type || "text"}
        placeholder={placeholder || ""}
        value={value || ""}
        onChange={onChange}
        {...inputProps}
      />
    </div>
  );
}