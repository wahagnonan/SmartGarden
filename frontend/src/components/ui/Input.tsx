interface InputProps {
  label?: string;
  type?: string;
  placeholder?: string;
  value?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  onChange?: (value: string) => void;
}

export function Input({
  label,
  type = "text",
  placeholder,
  value,
  error,
  required = false,
  disabled = false,
  className = "",
  onChange,
}: InputProps) {
  return (
    <div className={`form-control w-full ${className}`}>
      {label && (
        <label className="label">
          <span className="label-text font-medium">{label}</span>
          {required && <span className="label-text-alt text-error">*</span>}
        </label>
      )}
      <input
        type={type}
        placeholder={placeholder}
        defaultValue={value}
        required={required}
        disabled={disabled}
        className={`input input-bordered w-full ${error ? "input-error" : ""}`}
        onChange={(e) => onChange?.(e.target.value)}
      />
      {error && (
        <label className="label">
          <span className="label-text-alt text-error">{error}</span>
        </label>
      )}
    </div>
  );
}