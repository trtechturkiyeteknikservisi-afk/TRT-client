'use client';

import { CORE_FORM_FIELDS, formText, type VerificationFormConfig } from '@/lib/verification-form';

export function VerificationFields({ config, locale, core, answers, onCoreChange, onAnswerChange }: {
  config: VerificationFormConfig; locale: string; core: Record<string,string>; answers: Record<string,string | boolean>;
  onCoreChange: (id: string, value: string) => void; onAnswerChange: (id: string, value: string | boolean) => void;
}) {
  const inputClass = 'w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-sm font-bold text-white outline-none focus:border-red-600/60';
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{config.fields.filter(field => field.enabled).map(field => {
    const isCore = CORE_FORM_FIELDS.includes(field.id as typeof CORE_FORM_FIELDS[number]);
    const value = isCore ? core[field.id] || '' : answers[field.id] ?? (field.type === 'checkbox' ? false : '');
    const change = (value: string | boolean) => isCore ? onCoreChange(field.id, String(value)) : onAnswerChange(field.id,value);
    const label = formText(field.label, locale);
    const props = { id: `verification-${field.id}`, name: field.id, required: field.required, placeholder: formText(field.placeholder,locale),
      className: inputClass, maxLength: isCore ? (field.type === 'tel' ? 64 : 255) : field.type === 'textarea' ? 4000 : 1000 };
    return <div key={field.id} className={`space-y-1.5 ${field.type === 'tel' ? '' : 'sm:col-span-2'}`}>
      {field.type === 'checkbox' ? <label className="flex items-start gap-3 text-xs font-bold leading-6 text-gray-300"><input id={props.id} name={field.id} type="checkbox" required={field.required} checked={value === true} onChange={event => change(event.target.checked)} className="mt-1 accent-red-600" />{label}{field.required ? ' *' : ''}</label> : <>
        <label htmlFor={props.id} className="block text-[11px] font-black text-red-500">{label}{field.required ? ' *' : ''}</label>
        {field.type === 'textarea' ? <textarea {...props} rows={3} value={String(value)} onChange={event => change(event.target.value)} autoComplete={field.id === 'address' ? 'street-address' : undefined} /> :
          field.type === 'select' ? <select id={props.id} name={field.id} required={field.required} className={`${inputClass} [&>option]:bg-black`} value={String(value)} onChange={event => change(event.target.value)}>
            <option value="">{locale === 'ar' ? 'اختر...' : locale === 'en' ? 'Choose...' : 'Seçin...'}</option>{field.options.map(option => <option key={option.id} value={option.id}>{formText(option.label,locale)}</option>)}
          </select> : <input {...props} type={field.type} value={String(value)} onChange={event => change(event.target.value)} autoComplete={field.id === 'name' ? 'name' : field.type === 'email' ? 'email' : field.type === 'tel' ? 'tel' : undefined} />}
      </>}
    </div>;
  })}</div>;
}
