import React, {useId, useState} from 'react';

interface OutlinedInputProps {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  maxLength?: number;
  hint?: string;
  suffix?: string;
  mono?: boolean;
  alwaysFloat?: boolean;
  className?: string;
}

export const OutlinedInput: React.FC<OutlinedInputProps> = ({
  label,
  value,
  onChange,
  type = 'text',
  inputMode,
  maxLength,
  hint,
  suffix,
  mono = false,
  alwaysFloat = false,
  className = '',
}) => {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const hasValue = String(value ?? '').length > 0;
  const isFloated = focused || hasValue || alwaysFloat || type === 'date';

  return (
    <div className={`relative mt-1.5 ${className}`}>
      <input
        id={id}
        type={type}
        inputMode={inputMode}
        maxLength={maxLength}
        value={value}
        onChange={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={focused && hint ? hint : ''}
        className={`w-full min-h-[50px] px-3.5 py-2.5 text-sm text-slate-900 bg-white rounded-xl transition-all duration-150 focus:outline-none caret-violet-500 ${
          suffix ? 'pr-13' : ''
        } ${mono ? 'font-mono tabular-nums' : ''} ${
          focused
            ? 'border-2 border-violet-400 shadow-[0_0_0_1px_rgba(167,139,250,0.2)]'
            : 'border-[1.5px] border-slate-300 hover:border-slate-400'
        }`}
      />
      <label
        htmlFor={id}
        className={`pointer-events-none absolute left-3 transition-all duration-150 ease-out leading-tight select-none max-w-[calc(100%-24px)] truncate ${
          isFloated
            ? `top-0 -translate-y-1/2 text-xs font-medium px-1.5 bg-white ${
                focused ? 'text-violet-500' : 'text-slate-600'
              }`
            : 'top-1/2 -translate-y-1/2 text-sm text-slate-500 px-1'
        }`}
      >
        {label}
      </label>
      {suffix && (focused || hasValue) && (
        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500">
          {suffix}
        </span>
      )}
    </div>
  );
};

interface OutlinedSelectProps {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  children: React.ReactNode;
  className?: string;
}

export const OutlinedSelect: React.FC<OutlinedSelectProps> = ({
  label,
  value,
  onChange,
  children,
  className = '',
}) => {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const hasValue = String(value ?? '').length > 0;
  const isFloated = focused || hasValue;

  return (
    <div className={`relative mt-1.5 ${className}`}>
      <select
        id={id}
        value={value}
        onChange={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className={`w-full min-h-[50px] px-3.5 py-2.5 text-sm bg-white rounded-xl transition-all duration-150 focus:outline-none [&>option]:text-slate-900 [&>option]:bg-white ${
          hasValue ? 'text-slate-900' : 'text-transparent'
        } ${
          focused
            ? 'border-2 border-violet-400 shadow-[0_0_0_1px_rgba(167,139,250,0.2)]'
            : 'border-[1.5px] border-slate-300 hover:border-slate-400'
        }`}
      >
        {children}
      </select>
      <label
        htmlFor={id}
        className={`pointer-events-none absolute left-3 transition-all duration-150 ease-out leading-tight select-none max-w-[calc(100%-36px)] truncate ${
          isFloated
            ? `top-0 -translate-y-1/2 text-xs font-medium px-1.5 bg-white ${
                focused ? 'text-violet-500' : 'text-slate-600'
              }`
            : 'top-1/2 -translate-y-1/2 text-sm text-slate-500 px-1'
        }`}
      >
        {label}
      </label>
    </div>
  );
};

interface OutlinedTextareaProps {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  rows?: number;
  hint?: string;
  className?: string;
}

export const OutlinedTextarea: React.FC<OutlinedTextareaProps> = ({
  label,
  value,
  onChange,
  rows = 3,
  hint,
  className = '',
}) => {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const hasValue = String(value ?? '').length > 0;
  const isFloated = focused || hasValue;

  return (
    <div className={`relative mt-1.5 ${className}`}>
      <textarea
        id={id}
        rows={rows}
        value={value}
        onChange={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={focused && hint ? hint : ''}
        className={`w-full px-3.5 py-3 text-sm text-slate-900 bg-white rounded-xl transition-all duration-150 focus:outline-none caret-violet-500 ${
          focused
            ? 'border-2 border-violet-400 shadow-[0_0_0_1px_rgba(167,139,250,0.2)]'
            : 'border-[1.5px] border-slate-300 hover:border-slate-400'
        }`}
      />
      <label
        htmlFor={id}
        className={`pointer-events-none absolute left-3 transition-all duration-150 ease-out leading-tight select-none max-w-[calc(100%-24px)] truncate ${
          isFloated
            ? `top-0 -translate-y-1/2 text-xs font-medium px-1.5 bg-white ${
                focused ? 'text-violet-500' : 'text-slate-600'
              }`
            : 'top-3.5 text-sm text-slate-500 px-1'
        }`}
      >
        {label}
      </label>
    </div>
  );
};
