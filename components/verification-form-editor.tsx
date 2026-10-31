'use client';

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { ArrowDown, ArrowUp, Loader2, Plus, Save, Trash2, SlidersHorizontal } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { getLocalizedPath } from '@/lib/localized-routes';
import toast from 'react-hot-toast';
import { CORE_FORM_FIELDS, formText, type FormText, type FormLanguage, type VerificationFormConfig, type FormFieldType } from '@/lib/verification-form';

const API = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/verify/form/admin`;
const empty = (): FormText => ({ ar:'',tr:'',en:'' });
const inputClass = 'w-full rounded-lg border bg-background px-3 py-2.5 text-xs outline-none focus:border-primary';
export function VerificationFormEditor() {
  const locale = useLocale();
  const text = (ar: string,en: string,tr: string) => locale === 'ar' ? ar : locale === 'en' ? en : tr;
  const [content,setContent] = useState<VerificationFormConfig | null>(null);
  const [version,setVersion] = useState('');
  const [ready,setReady] = useState(false);
  const [loading,setLoading] = useState(true);
  const [failed,setFailed] = useState(false);
  const [dirty,setDirty] = useState(false);
  const [saving,setSaving] = useState(false);
  const [language,setLanguage] = useState<FormLanguage>('tr');
  const [newFieldId,setNewFieldId] = useState('');
  const headers = () => ({ Authorization:`Bearer ${localStorage.getItem('token') || ''}`, 'Content-Type':'application/json' });
  async function load() {
    if (dirty && !confirm(text('إعادة التحميل ستتجاهل تعديلات النموذج غير المحفوظة. متابعة؟','Reload and discard unsaved form changes?','Kaydedilmemiş form değişiklikleri silinsin mi?'))) return;
    setLoading(true); setFailed(false);
    try {
      const response = await fetch(API,{headers:headers(),cache:'no-store'});
      if (!response.ok) throw new Error('Unable to load');
      const data = await response.json();
      setContent(data.content); setVersion(data.version); setReady(data.storageReady === true); setDirty(false);
    } catch { setFailed(true); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); },[]);
  useEffect(() => {
    const warn = (event:BeforeUnloadEvent) => { event.preventDefault(); event.returnValue=''; };
    if (dirty) window.addEventListener('beforeunload',warn);
    return () => window.removeEventListener('beforeunload',warn);
  },[dirty]);
  const change = (update:(previous:VerificationFormConfig)=>VerificationFormConfig) => { setContent(previous=>previous?update(previous):previous);setDirty(true); };
  function fieldText(label:string,value:FormText,onChange:(value:FormText)=>void,multiline=false,maxLength=150) {
    const props={className:inputClass,value:value[language],maxLength,dir:language==='ar'?'rtl' as const:'ltr' as const,
      onChange:(event:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>onChange({...value,[language]:event.target.value})};
    return <label className="block space-y-2 text-xs font-bold"><span>{label} · {language.toUpperCase()}</span>{multiline?<textarea {...props} rows={3}/>:<input {...props}/>}</label>;
  }
  async function save() {
    if(!content)return;
    setSaving(true);
    try{
      const response=await fetch(API,{method:'PUT',headers:headers(),body:JSON.stringify({content,version})});
      const data=await response.json();
      if(!response.ok)throw new Error(response.status===409?text('النموذج اتعدل من جلسة أخرى. احتفظ بتعديلاتك وأعد التحميل.','The form changed in another session. Keep your edits and reload.','Form başka oturumda değişti. Değişikliklerinizi saklayıp yenileyin.'):data.message);
      setContent(data.content);setVersion(data.version);setReady(data.storageReady===true);setDirty(false);
      toast.success(text('تم حفظ نموذج الموافقة','Approval form saved','Onay formu kaydedildi'));
    }catch(error){toast.error(error instanceof Error?error.message:text('تعذر الحفظ','Unable to save','Kaydedilemedi'));}
    finally{setSaving(false);}
  }
  return <details className="rounded-xl border bg-card p-5 sm:p-7"><summary className="flex cursor-pointer items-center gap-2 font-black"><SlidersHorizontal size={20} className="text-primary"/>{text('تخصيص نموذج الموافقة الإلكترونية','Customize the electronic approval form','Elektronik onay formunu özelleştir')}{dirty&&<span className="text-xs text-primary">●</span>}</summary>
    <div className="mt-6 space-y-5">
      {loading?<Loader2 className="animate-spin"/>:failed||!content?<div className="space-y-3"><p className="text-sm">{text('تعذر تحميل النموذج. بياناتك المحفوظة لن تستبدل تلقائيًا.','Unable to load the form. Saved content will not be replaced automatically.','Form yüklenemedi. Kayıtlı içerik otomatik değiştirilmez.')}</p><button type="button" onClick={()=>void load()} className="rounded border px-3 py-2 text-xs">{text('إعادة المحاولة','Retry','Tekrar dene')}</button></div>:<>
        <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex gap-2">{(['ar','tr','en'] as const).map(lang=><button type="button" key={lang} onClick={()=>setLanguage(lang)} className={`rounded-lg border px-3 py-2 text-xs font-bold ${language===lang?'border-primary text-primary':''}`}>{lang.toUpperCase()}</button>)}</div><Link href={getLocalizedPath('/verify',locale)} target="_blank" className="text-xs font-bold text-primary underline">{text('معاينة نموذج العميل','Preview customer form','Müşteri formunu gör')}</Link></div>
        <p className="text-xs leading-6 text-muted-foreground">{text('أدخل الاسم التركي لكل حقل؛ الترجمات الفارغة تستخدمه. الاسم مطلوب، ويجب إبقاء وسيلة تواصل واحدة على الأقل. الموافقات الأساسية تظل مطلوبة ولا تُحدد تلقائيًا.','Enter a Turkish label for each field; blank translations use it. Name and at least one contact method are required. The original consent checkboxes remain mandatory and are never preselected.','Her alan için Türkçe etiket girin; boş çeviriler bunu kullanır. Ad ve en az bir iletişim yöntemi gereklidir. Temel onaylar zorunludur ve otomatik seçilmez.')}</p>
        {!ready&&<div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs leading-6">{text('تخزين التفاصيل الإضافية غير جاهز. يشغّل مسؤول السيرفر ميجريشن تفاصيل الموافقة أولًا، ثم أعد التحميل لتفعيل حقول مثل العنوان. النموذج الأساسي والطلبات القديمة يظلان متاحين.','Additional details storage is not ready. Run the verification details migration, then reload to enable fields such as address. The basic form and existing requests remain available.','Ek ayrıntı depolaması hazır değil. Onay ayrıntıları migration işlemini çalıştırıp yenileyin. Temel form ve eski talepler kullanılabilir.')}</div>}
        <fieldset disabled={saving} className="space-y-5 disabled:opacity-60">
          <div className="grid gap-4 rounded-xl border p-4 sm:grid-cols-2">
            {fieldText(text('عنوان النموذج','Form heading','Form başlığı'),content.title,title=>change(previous=>({...previous,title})),false,200)}
            {fieldText(text('نص زر الإرسال','Submit button label','Gönder düğmesi'),content.submitLabel,submitLabel=>change(previous=>({...previous,submitLabel})),false,100)}
            <div className="sm:col-span-2">{fieldText(text('وصف النموذج','Form description','Form açıklaması'),content.description,description=>change(previous=>({...previous,description})),true,1500)}</div>
          </div>
          <div className="space-y-3">{content.fields.map((field,index)=>{
            const core=CORE_FORM_FIELDS.includes(field.id as typeof CORE_FORM_FIELDS[number]);
            const update=(patch:Partial<typeof field>)=>change(previous=>({...previous,fields:previous.fields.map(item=>item.id===field.id?{...item,...patch}:item)}));
            const move=(delta:number)=>change(previous=>{const fields=[...previous.fields];[fields[index],fields[index+delta]]=[fields[index+delta],fields[index]];return{...previous,fields};});
            return <details key={field.id} open={newFieldId===field.id} className="rounded-xl border p-4"><summary className="cursor-pointer text-sm font-bold">{index+1}. {formText(field.label,locale)||text('حقل جديد','New field','Yeni alan')} <span className="text-xs font-normal text-muted-foreground">{field.enabled?'':text('(مخفي)','(Hidden)','(Gizli)')}</span></summary>
              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex gap-4 text-xs"><label className="flex items-center gap-2"><input type="checkbox" checked={field.enabled} disabled={field.id==='name'||(!ready&&!core)} onChange={event=>update({enabled:event.target.checked})}/>{text('ظاهر','Visible','Görünür')}</label><label className="flex items-center gap-2"><input type="checkbox" checked={field.required} disabled={field.id==='name'} onChange={event=>update({required:event.target.checked})}/>{text('إجباري','Required','Zorunlu')}</label></div><div className="flex gap-1"><button type="button" disabled={index===0} onClick={()=>move(-1)} className="rounded border p-2 disabled:opacity-25" aria-label={text('تحريك لأعلى','Move up','Yukarı taşı')}><ArrowUp size={14}/></button><button type="button" disabled={index===content.fields.length-1} onClick={()=>move(1)} className="rounded border p-2 disabled:opacity-25" aria-label={text('تحريك لأسفل','Move down','Aşağı taşı')}><ArrowDown size={14}/></button>{!core&&<button type="button" onClick={()=>{if(confirm(text('حذف الحقل من النموذج؟ إجابات الطلبات السابقة تبقى محفوظة.','Remove this field? Historical answers are retained.','Alan kaldırılsın mı? Eski yanıtlar korunur.')))change(previous=>({...previous,fields:previous.fields.filter(item=>item.id!==field.id)}));}} className="rounded border p-2 text-destructive" aria-label={text('حذف الحقل','Remove field','Alanı kaldır')}><Trash2 size={14}/></button>}</div></div>
                {fieldText(text('اسم الحقل','Field label','Alan etiketi'),field.label,label=>update({label}))}
                {fieldText(text('نص توضيحي داخل الحقل','Placeholder','Yer tutucu'),field.placeholder,placeholder=>update({placeholder}),false,200)}
                <label className="block space-y-2 text-xs font-bold"><span>{text('نوع الحقل','Field type','Alan türü')}</span><select className={inputClass} disabled={core} value={field.type} onChange={event=>update({type:event.target.value as FormFieldType})}>{Object.entries({text:text('نص قصير','Short text','Kısa metin'),textarea:text('نص طويل أو عنوان','Long text or address','Uzun metin veya adres'),tel:text('رقم هاتف','Phone number','Telefon'),email:text('بريد إلكتروني','Email','E-posta'),select:text('قائمة اختيارات','Choice list','Seçenek listesi'),checkbox:text('مربع اختيار','Checkbox','Onay kutusu')}).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
                {field.type==='select'&&<div className="space-y-3">{field.options.map(option=><div key={option.id} className="flex items-end gap-2"><div className="grow">{fieldText(text('الاختيار','Choice','Seçenek'),option.label,label=>update({options:field.options.map(item=>item.id===option.id?{...item,label}:item)}))}</div><button type="button" onClick={()=>update({options:field.options.filter(item=>item.id!==option.id)})} className="rounded border p-2 text-destructive" aria-label={text('حذف الاختيار','Remove choice','Seçeneği kaldır')}><Trash2 size={14}/></button></div>)}<button type="button" disabled={field.options.length>=20} className="text-xs font-bold text-primary" onClick={()=>update({options:[...field.options,{id:`choice-${crypto.randomUUID()}`,label:empty()}]})}>{text('إضافة اختيار','Add choice','Seçenek ekle')}</button></div>}
              </div>
            </details>;
          })}</div>
          <button type="button" disabled={!ready||content.fields.length>=24} onClick={()=>{const id=`field-${crypto.randomUUID()}`;setNewFieldId(id);change(previous=>({...previous,fields:[...previous.fields,{id,type:'text',label:empty(),placeholder:empty(),enabled:true,required:false,options:[]}]}));}} className="inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-bold disabled:opacity-40"><Plus size={15}/>{text('إضافة حقل','Add field','Alan ekle')}</button>
        </fieldset>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4"><span className="text-xs text-muted-foreground">{dirty?text('تعديلات غير محفوظة','Unsaved changes','Kaydedilmemiş değişiklikler'):text('كل التعديلات محفوظة','All changes saved','Tüm değişiklikler kayıtlı')}</span><div className="flex gap-2"><button type="button" disabled={saving} onClick={()=>void load()} className="rounded-lg border px-3 py-2 text-xs">{text('إعادة التحميل','Reload','Yenile')}</button><button type="button" disabled={saving||!dirty} onClick={()=>void save()} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground disabled:opacity-40">{saving?<Loader2 size={15} className="animate-spin"/>:<Save size={15}/>}{text('حفظ النموذج','Save form','Formu kaydet')}</button></div></div>
      </>}
    </div>
  </details>;
}
