export type FormLanguage = 'ar' | 'en' | 'tr';
export interface FormText { ar: string; en: string; tr: string }
export type FormFieldType = 'text' | 'tel' | 'email' | 'textarea' | 'select' | 'checkbox';
export interface VerificationFormField {
  id: string; label: FormText; placeholder: FormText; type: FormFieldType;
  enabled: boolean; required: boolean; options: Array<{ id: string; label: FormText }>;
}
export interface VerificationFormConfig { title: FormText; description: FormText; submitLabel: FormText; fields: VerificationFormField[] }
export interface VerificationAnswer { id: string; label: FormText; type: FormFieldType; value: string | boolean; optionLabel?: FormText }
export interface VerificationSnapshot {
  version: string; locale: FormLanguage; title: FormText; acceptedAt: string; answers: VerificationAnswer[];
  consent: { agreedToTerms: true; kvkk: boolean | null; terms: boolean | null };
}
export const VERIFICATION_FORM_KEY = 'VERIFICATION_FORM_V1';
export const CORE_FORM_FIELDS = ['name', 'whatsapp', 'phone', 'email'] as const;
const fieldTypes: FormFieldType[] = ['text','tel','email','textarea','select','checkbox'];
const t = (ar: string, tr: string, en: string): FormText => ({ ar, tr, en });
const empty = () => t('','','');
export const DEFAULT_VERIFICATION_FORM: VerificationFormConfig = {
  title: t('الحصول على الوثيقة الرسمية', 'TEKNİK SERVİS ONAY FORMU', 'Get Your Official Document'),
  description: t('يرجى ملء البيانات التالية بدقة لاستلام وثيقتك المختومة عبر البريد الإلكتروني', 'Servis talebinizi oluşturmak ve dijital servis onay sürecini tamamlamak için aşağıdaki bilgileri doldurun', 'Please fill in the following details accurately to receive your sealed document via email'),
  submitLabel: t('إرسال واستلام الوثيقة', 'ONAYLA VE BELGEYİ AL', 'SEND AND RECEIVE DOCUMENT'),
  fields: [
    { id: 'name', type: 'text', label: t('الاسم الكامل','Ad soyad','Full name'), placeholder: empty(), required: true, enabled: true, options: [] },
    { id: 'whatsapp', type: 'tel', label: t('رقم واتساب','WhatsApp numarası','WhatsApp number'), placeholder: empty(), required: false, enabled: true, options: [] },
    { id: 'phone', type: 'tel', label: t('رقم الهاتف','Telefon numarası','Phone number'), placeholder: empty(), required: false, enabled: true, options: [] },
    { id: 'email', type: 'email', label: t('البريد الإلكتروني','E-posta','Email address'), placeholder: empty(), required: false, enabled: true, options: [] },
    { id: 'address', type: 'textarea', label: t('العنوان','Adres','Address'), placeholder: empty(), required: false, enabled: false, options: [] },
  ],
};
export class VerificationFormError extends Error { constructor(message: string, public status = 400) { super(message); } }
export function formText(value: FormText, locale: string): string { return value[locale as FormLanguage]?.trim() || value.tr || value.en || value.ar; }
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new VerificationFormError('Invalid form data');
  return value as Record<string, unknown>;
}
function string(value: unknown, max: number): string {
  if (typeof value !== 'string' || value.length > max) throw new VerificationFormError(`Text exceeds ${max} characters`);
  return value.trim();
}
function localized(value: unknown, max: number, required = false): FormText {
  const data = object(value);
  const result = { ar: string(data.ar,max), en: string(data.en,max), tr: string(data.tr,max) };
  if (required && !result.tr) throw new VerificationFormError('A Turkish label is required');
  return result;
}
function flag(value: unknown): boolean {
  if (typeof value !== 'boolean') throw new VerificationFormError('Invalid field visibility or requirement');
  return value;
}
function id(value: unknown, used: Set<string>): string {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(value) || ['__proto__','constructor','prototype','status','agreedToTerms'].includes(value) || used.has(value)) throw new VerificationFormError('Invalid or duplicate field identifier');
  used.add(value); return value;
}
export function normalizeVerificationForm(value: unknown): VerificationFormConfig {
  const data = object(value);
  if (!Array.isArray(data.fields) || data.fields.length < 4 || data.fields.length > 24) throw new VerificationFormError('The form supports 4 to 24 fields');
  const used = new Set<string>();
  const fields = data.fields.map(value => {
    const item = object(value);
    const fieldId = id(item.id, used);
    if (!fieldTypes.includes(item.type as FormFieldType)) throw new VerificationFormError('Unsupported field type');
    const type = item.type as FormFieldType;
    if ((fieldId === 'name' && type !== 'text') || (['phone','whatsapp'].includes(fieldId) && type !== 'tel') || (fieldId === 'email' && type !== 'email')) throw new VerificationFormError('Core field types cannot be changed');
    if (!Array.isArray(item.options) || item.options.length > 20) throw new VerificationFormError('Invalid choice list');
    const optionIds = new Set<string>();
    const options = type === 'select' ? item.options.map(value => { const option = object(value); return { id: id(option.id,optionIds), label: localized(option.label,150,true) }; }) : [];
    if (type === 'select' && !options.length) throw new VerificationFormError('Add at least one choice');
    return { id: fieldId, label: localized(item.label,150,true), placeholder: localized(item.placeholder,200), type, enabled: flag(item.enabled), required: flag(item.required), options };
  });
  if (CORE_FORM_FIELDS.some(key => !fields.some(field => field.id === key))) throw new VerificationFormError('Core fields cannot be removed; use visibility controls');
  if (!fields.find(field => field.id === 'name')!.enabled || !fields.find(field => field.id === 'name')!.required) throw new VerificationFormError('The name field must remain visible and required');
  if (!fields.some(field => ['phone','whatsapp','email'].includes(field.id) && field.enabled)) throw new VerificationFormError('Keep at least one contact field visible');
  const result = { title: localized(data.title,200,true), description: localized(data.description,1500), submitLabel: localized(data.submitLabel,100,true), fields };
  if (new TextEncoder().encode(JSON.stringify(result)).length > 55_000) throw new VerificationFormError('Form configuration exceeds the storage limit');
  return result;
}
export function hasExtraFormFields(config: VerificationFormConfig): boolean {
  return config.fields.some(field => field.enabled && !CORE_FORM_FIELDS.includes(field.id as typeof CORE_FORM_FIELDS[number]));
}
export function parseVerificationSubmission(config: VerificationFormConfig, version: string, value: unknown, now = new Date()) {
  const body = object(value);
  if (body.formVersion !== undefined && body.formVersion !== version) throw new VerificationFormError('The form changed. Reload before submitting.',409);
  if (hasExtraFormFields(config) && body.formVersion === undefined) throw new VerificationFormError('Reload the form before submitting.',409);
  if (body.agreedToTerms !== true) throw new VerificationFormError('Explicit agreement is required');
  const consents = body.consents === undefined ? null : object(body.consents);
  if ((body.formVersion !== undefined || consents) && (consents?.kvkk !== true || consents?.terms !== true)) throw new VerificationFormError('Both consent checkboxes must be accepted');
  const extra = body.answers === undefined ? {} : object(body.answers);
  const core: Record<string, string | null> = { name: null, phone: null, whatsapp: null, email: null };
  const answers: VerificationAnswer[] = [];
  for (const field of config.fields.filter(field => field.enabled)) {
    const isCore = CORE_FORM_FIELDS.includes(field.id as typeof CORE_FORM_FIELDS[number]);
    const raw = isCore ? body[field.id] : extra[field.id];
    let answer: string | boolean;
    if (field.type === 'checkbox') {
      if (raw !== undefined && typeof raw !== 'boolean') throw new VerificationFormError(`Invalid value for ${field.id}`);
      answer = raw === true;
    } else {
      const max = isCore ? (field.id === 'phone' || field.id === 'whatsapp' ? 64 : 255) : field.type === 'textarea' ? 4000 : 1000;
      answer = raw === undefined || raw === null ? '' : string(raw,max);
    }
    if (field.required && (answer === '' || answer === false)) throw new VerificationFormError(`Required field: ${field.id}`);
    if (answer && field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(answer as string)) throw new VerificationFormError(`Invalid email: ${field.id}`);
    if (answer && field.type === 'tel' && (!/^[+()\d\s.-]+$/.test(answer as string) || (answer as string).replace(/\D/g,'').length < 5)) throw new VerificationFormError(`Invalid phone: ${field.id}`);
    const option = field.type === 'select' && answer ? field.options.find(option => option.id === answer) : undefined;
    if (field.type === 'select' && answer && !option) throw new VerificationFormError(`Invalid choice: ${field.id}`);
    if (isCore) core[field.id] = (answer as string) || null;
    answers.push({ id: field.id, label: { ...field.label }, type: field.type, value: answer, ...(option ? { optionLabel: { ...option.label } } : {}) });
  }
  if (!core.phone && !core.whatsapp && !core.email) throw new VerificationFormError('Provide at least one contact method');
  const snapshot: VerificationSnapshot = { version, locale: ['ar','tr','en'].includes(body.locale as string) ? body.locale as FormLanguage : 'tr', title: { ...config.title }, acceptedAt: now.toISOString(), answers,
    consent: { agreedToTerms: true, kvkk: consents ? true : null, terms: consents ? true : null } };
  if (new TextEncoder().encode(JSON.stringify(snapshot)).length > 55_000) throw new VerificationFormError('Submitted details exceed the storage limit');
  return { core, snapshot };
}
