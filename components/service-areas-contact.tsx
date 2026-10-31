'use client';

import { ArrowUpRight } from 'lucide-react';
import { useSettings } from '@/components/settings-provider';

export function ServiceAreasContact({ locale }: { locale: string }) {
  const { settings } = useSettings();
  const phone = (settings.whatsapp || '908508401505').replace(/\D/g, '');
  return <a href={`https://wa.me/${phone}`} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground">
    {locale === 'ar' ? 'اطلب الخدمة عبر واتساب' : locale === 'en' ? 'Request a service on WhatsApp' : 'WhatsApp ile servis talebi'}<ArrowUpRight size={18} />
  </a>;
}
