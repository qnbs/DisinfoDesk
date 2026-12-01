import React from 'react';
import { useTranslation } from 'react-i18next';
import { EFFORT_BUDGETS, effortFor, type Effort } from '../../config/aiModels';

interface EffortPickerProps {
  /** The stored number of tokens, which selects one of three levels. */
  budget: number;
  onChange: (budget: number) => void;
}

const LEVELS = Object.keys(EFFORT_BUDGETS) as Effort[];

export const EffortPicker: React.FC<EffortPickerProps> = ({ budget, onChange }) => {
  const { t } = useTranslation();
  const selected = effortFor(budget);
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-bold text-slate-300">{t('settings.labels.reasoningEffort')}</legend>
      <div className="grid grid-cols-3 gap-2">
        {LEVELS.map((level) => (
          <label
            key={level}
            className={`cursor-pointer rounded-lg border px-3 py-2 text-center text-xs ${
              level === selected ? 'border-accent-purple bg-accent-purple/20 text-white' : 'border-slate-700 bg-slate-900 text-slate-300'
            } focus-within:ring-2 focus-within:ring-accent-cyan`}
          >
            <input
              type="radio"
              name="reasoning-effort"
              className="sr-only"
              checked={level === selected}
              onChange={() => onChange(EFFORT_BUDGETS[level])}
            />
            {t(`settings.neural.effort.${level}`)}
          </label>
        ))}
      </div>
    </fieldset>
  );
};
