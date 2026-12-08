import React, {useMemo, useState} from 'react';
import {BANGLADESH_BANKS} from '../data/banks';
import {Search, X} from 'lucide-react';
import {OutlinedInput, OutlinedSelect} from './OutlinedField';

interface BankSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export const BankSelect: React.FC<BankSelectProps> = ({label, value, onChange}) => {
  const [search, setSearch] = useState('');
  const [openSearch, setOpenSearch] = useState(false);

  const filteredBanks = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return BANGLADESH_BANKS;
    return BANGLADESH_BANKS.filter((bank) => bank.toLowerCase().includes(q));
  }, [search]);

  return (
    <div className="space-y-2">
      <OutlinedSelect
        label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{label}</option>
        <option value="নাই">নাই</option>
        {value && value !== 'নাই' && !BANGLADESH_BANKS.includes(value) && (
          <option value={value}>{value}</option>
        )}
        {filteredBanks.map((bank) => (
          <option key={bank} value={bank}>
            {bank}
          </option>
        ))}
      </OutlinedSelect>

      {openSearch && (
        <OutlinedInput
          label="ব্যাংকের ইংরেজি নাম খুঁজুন"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      )}

      <div className="flex items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={() => setOpenSearch((prev) => !prev)}
          className="text-xs font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 inline-flex items-center gap-1"
        >
          <Search className="w-3 h-3" />
          খুঁজুন
        </button>
        <button
          type="button"
          onClick={() => onChange('নাই')}
          className={`text-xs font-medium px-2.5 py-1 rounded-md border transition-colors ${
            value === 'নাই'
              ? 'bg-slate-800 text-white border-slate-800'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
        >
          নাই
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            title="খালি করুন"
            className="text-xs text-slate-500 hover:text-slate-800 p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
