'use client';

import { useEffect, useRef } from 'react';
import { useLocale } from 'next-intl';
import { X } from 'lucide-react';
import { formText, type VerificationSnapshot } from '@/lib/verification-form';

export function VerificationSubmissionDetails({ lead, onClose }: { lead: { id:number; name:string; agreedToTerms?:boolean; formDetails?:VerificationSnapshot|null }; onClose:()=>void }) {
  const locale=useLocale();
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{dialog.current?.showModal();},[]);
  const text=(ar:string,en:string,tr:string)=>locale==='ar'?ar:locale==='en'?en:tr;
  const details=lead.formDetails;
  const yes=text('نعم','Yes','Evet'), no=text('لا','No','Hayır');
  return <dialog ref={dialog} onCancel={onClose} aria-labelledby="verification-details-title" className="m-auto w-[calc(100%_-_1.5rem)] max-w-2xl rounded-2xl border bg-card p-0 text-foreground backdrop:bg-black/60"><div className="max-h-[90dvh] space-y-5 overflow-y-auto p-6" dir={locale==='ar'?'rtl':'ltr'}>
    <div className="flex items-center justify-between gap-3"><h2 id="verification-details-title" className="text-xl font-black">{text('تفاصيل الموافقة','Approval details','Onay ayrıntıları')} #{lead.id}</h2><button type="button" onClick={onClose} className="rounded-lg p-2" aria-label={text('إغلاق','Close','Kapat')}><X size={20}/></button></div>
    <p className="text-sm font-bold">{lead.name}</p>
    {details&&Array.isArray(details.answers)?<>
      <p className="text-xs text-muted-foreground">{text('البيانات كما أرسلها العميل وقت تقديم الطلب','The fields and answers as submitted by the customer','Müşterinin gönderim anındaki alan ve yanıtları')}</p>
      <dl className="divide-y rounded-xl border px-4">{details.answers.map(answer=><div key={answer.id} className="space-y-2 py-4"><dt className="text-xs font-bold text-muted-foreground">{formText(answer.label,locale)}</dt><dd className="whitespace-pre-wrap break-words text-sm">{answer.optionLabel?formText(answer.optionLabel,locale):typeof answer.value==='boolean'?(answer.value?yes:no):answer.value||'—'}</dd></div>)}</dl>
      <div className="space-y-2 rounded-xl border p-4 text-xs"><p>{text('وقت الاستلام','Received at','Alınma zamanı')}: {new Date(details.acceptedAt).toLocaleString(locale)}</p><p>KVKK: {details.consent.kvkk===null?'—':details.consent.kvkk?yes:no}</p><p>{text('شروط الخدمة','Service terms','Servis şartları')}: {details.consent.terms===null?'—':details.consent.terms?yes:no}</p></div>
    </>:<p className="rounded-xl border p-4 text-sm text-muted-foreground">{text('هذا طلب قديم أو أُرسل قبل تفعيل تخزين التفاصيل الإضافية؛ بياناته الأساسية موجودة في القائمة.','This request predates additional details storage. Its original contact information remains in the list.','Bu talep ek ayrıntı depolaması etkinleştirilmeden önce gönderildi. Temel bilgiler listede korunur.')}</p>}
  </div></dialog>;
}
