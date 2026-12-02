import { SelectHTMLAttributes, forwardRef } from 'react';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>((props, ref) => {
  const { label, error, placeholder, className, children, ...rest } = props;

  return (
    <div className="form-group">
      {label && <label className="form-label">{label}</label>}
      <select
        ref={ref}
        className={`form-select ${error ? 'error' : ''} ${className ?? ''}`}
        {...rest}
      >
        {placeholder && <option value="" disabled>{placeholder}</option>}
        {children}
      </select>
      {error && <span className="form-error">{error}</span>}
    </div>
  );
});

Select.displayName = 'Select';
