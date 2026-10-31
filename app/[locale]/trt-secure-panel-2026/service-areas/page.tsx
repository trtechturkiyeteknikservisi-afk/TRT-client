'use client';

import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useLocale } from 'next-intl';
import toast from 'react-hot-toast';
import {
  MapPin,
  Search,
  Plus,
  Pencil,
  Trash2,
  ExternalLink,
  Save,
  RotateCcw,
  Loader2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Check,
  X,
  Layers,
  Globe2,
  Building2,
  HelpCircle,
  Truck,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  ClipboardPaste,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
} from 'lucide-react';
import { Link } from '@/i18n/routing';
import { getLocalizedPath } from '@/lib/localized-routes';
import {
  areasLabel,
  areaText,
  searchAreaText,
  type AreaText,
  type AreaProvince,
  type AreaGroup,
  type AreaFaq,
  type ServiceAreasContent,
} from '@/lib/service-areas';

const API = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/service-areas/admin`;

const emptyText = (): AreaText => ({ ar: '', tr: '', en: '' });
const newId = () => crypto.randomUUID();

const fieldClass = 'w-full rounded-md border bg-background px-3 py-2 text-xs font-medium outline-hidden transition-all focus:border-primary focus:ring-2 focus:ring-primary/20';

function reorder<T>(items: T[], index: number, delta: number): T[] {
  const next = [...items];
  const target = index + delta;
  if (target < 0 || target >= next.length) return next;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export default function ServiceAreasAdminPage() {
  const locale = useLocale();
  const text = (ar: string, en: string, tr: string) => (locale === 'ar' ? ar : locale === 'en' ? en : tr);

  const [content, setContent] = useState<ServiceAreasContent | null>(null);
  const [version, setVersion] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const [dirty, setDirty] = useState(false);

  // Tabs and filters
  const [tab, setTab] = useState<'provinces' | 'groups' | 'content'>('provinces');
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'visible' | 'hidden'>('all');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  // Province Editor Modal state
  const [draft, setDraft] = useState<AreaProvince | null>(null);
  const [draftLanguage, setDraftLanguage] = useState<keyof AreaText>('tr');
  const [newDistrictInput, setNewDistrictInput] = useState<AreaText>(emptyText);
  const [bulkPasteOpen, setBulkPasteOpen] = useState(false);
  const [bulkPasteText, setBulkPasteText] = useState('');

  // Content tab language
  const [contentLanguage, setContentLanguage] = useState<keyof AreaText>('tr');

  const headers = () => ({ Authorization: `Bearer ${localStorage.getItem('token') || ''}` });

  async function load() {
    if (
      dirty &&
      !window.confirm(
        text(
          'سيؤدي إعادة التحميل إلى تجاهل تعديلاتك غير المحفوظة. متابعة؟',
          'Reloading discards unsaved changes. Continue?',
          'Yenileme kaydedilmemiş değişiklikleri siler. Devam edilsin mi?'
        )
      )
    ) {
      return;
    }
    setLoading(true);
    setError(false);
    try {
      const response = await axios.get(API, { headers: headers() });
      const data = response.data as { content: ServiceAreasContent; version: string };
      setContent(data.content);
      setVersion(data.version);
      setDirty(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    if (dirty) window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function change(update: (previous: ServiceAreasContent) => ServiceAreasContent) {
    setContent(previous => (previous ? update(previous) : previous));
    setDirty(true);
  }

  async function save() {
    if (!content || saving) return;
    setSaving(true);
    try {
      const response = await axios.put(API, { content, version }, { headers: headers() });
      const data = response.data as { content: ServiceAreasContent; version: string };
      setContent(data.content);
      setVersion(data.version);
      setDirty(false);
      toast.success(text('تم حفظ ونشر مناطق الخدمة بنجاح', 'Service areas saved and published', 'Hizmet bölgeleri başarıyla kaydedildi'));
      try {
        const refresh = await fetch('/api/service-areas/revalidate', { method: 'POST', headers: headers() });
        if (!refresh.ok) throw new Error('Cache refresh failed');
      } catch {
        toast(text('تم الحفظ، وقد يستغرق ظهور التعديل حتى دقيقة.', 'Saved. Public changes may take up to one minute to appear.', 'Kaydedildi. Değişiklikler bir dakika içinde görünebilir.'));
      }
    } catch (err: unknown) {
      const failure = err as { response?: { status?: number; data?: { message?: string } } };
      toast.error(
        failure.response?.status === 409
          ? text('تم تعديل الصفحة من جلسة أخرى. انسخ تعديلاتك ثم أعد التحميل قبل الحفظ.', 'This content changed in another session. Copy your changes and reload before saving.', 'İçerik başka bir oturumda değişti. Yeniden yükleyip tekrar deneyin.')
          : failure.response?.data?.message || text('تعذر الحفظ. راجع الحقول وحاول مجددًا.', 'Unable to save. Check the fields and try again.', 'Kaydedilemedi. Alanları kontrol edin.')
      );
    } finally {
      setSaving(false);
    }
  }

  // Quick Province Toggles directly on row
  function toggleProvinceVisibility(provinceId: string, event: React.MouseEvent) {
    event.stopPropagation();
    change(prev => ({
      ...prev,
      provinces: prev.provinces.map(p => (p.id === provinceId ? { ...p, visible: !p.visible } : p)),
    }));
  }

  function toggleProvinceDistricts(provinceId: string, event: React.MouseEvent) {
    event.stopPropagation();
    change(prev => ({
      ...prev,
      provinces: prev.provinces.map(p => (p.id === provinceId ? { ...p, districtsPublished: !p.districtsPublished } : p)),
    }));
  }

  function moveProvince(id: string, delta: number, event: React.MouseEvent) {
    event.stopPropagation();
    change(previous => {
      const selected = previous.provinces.find(p => p.id === id)!;
      const siblings = previous.provinces.filter(p => p.groupId === selected.groupId);
      const currentIndex = siblings.findIndex(p => p.id === id);
      const target = siblings[currentIndex + delta];
      if (!target) return previous;
      const provinces = [...previous.provinces];
      const from = provinces.findIndex(p => p.id === id);
      const to = provinces.findIndex(p => p.id === target.id);
      [provinces[from], provinces[to]] = [provinces[to], provinces[from]];
      return { ...previous, provinces };
    });
  }

  function deleteProvince(provinceId: string, provinceName: string, event: React.MouseEvent) {
    event.stopPropagation();
    if (window.confirm(text(`هل أنت متأكد من حذف ولاية (${provinceName}) من الدليل؟`, `Are you sure you want to remove (${provinceName})?`, `(${provinceName}) ilini kaldırmak istediğinize emin misiniz?`))) {
      change(previous => ({
        ...previous,
        provinces: previous.provinces.filter(p => p.id !== provinceId),
        local: previous.local.provinceId === provinceId ? { ...previous.local, provinceId: '', visible: false } : previous.local,
      }));
      toast.success(text('تم حذف المحافظة بنجاح', 'Province removed', 'İl silindi'));
    }
  }

  // Province Editor functions
  function openProvinceEditor(province: AreaProvince) {
    setDraft(structuredClone(province));
    setDraftLanguage('tr');
    setNewDistrictInput(emptyText());
    setBulkPasteOpen(false);
    setBulkPasteText('');
  }

  function addDistrictToDraft() {
    if (!draft) return;
    const trName = newDistrictInput.tr.trim();
    if (!trName) {
      toast.error(text('يرجى إدخال اسم المنطقة باللغة التركية على الأقل.', 'Enter the Turkish district name at least.', 'En azından Türkçe ilçe adını girin.'));
      return;
    }
    const newDistrict: AreaText = {
      tr: trName,
      ar: newDistrictInput.ar.trim() || trName,
      en: newDistrictInput.en.trim() || trName,
    };
    setDraft({ ...draft, districts: [...draft.districts, newDistrict] });
    setNewDistrictInput(emptyText());
  }

  function removeDistrictFromDraft(index: number) {
    if (!draft) return;
    const next = [...draft.districts];
    next.splice(index, 1);
    setDraft({ ...draft, districts: next });
  }

  function autoFillDraftDistricts() {
    if (!draft || !draft.districts.length) return;
    const next = draft.districts.map(d => ({
      tr: d.tr.trim(),
      ar: d.ar?.trim() || d.tr.trim(),
      en: d.en?.trim() || d.tr.trim(),
    }));
    setDraft({ ...draft, districts: next });
    toast.success(text('تم تعبئة الترجمات الفارغة بالاسم التركي بنجاح', 'Empty translations filled with Turkish names', 'Boş çeviriler Türkçe adlarla dolduruldu'));
  }

  function applyBulkDistricts() {
    if (!draft || !bulkPasteText.trim()) return;
    const lines = bulkPasteText
      .split(/[\n,]+/)
      .map(s => s.trim())
      .filter(Boolean);

    if (lines.length === 0) return;

    const existingTrNames = new Set(draft.districts.map(d => d.tr.toLowerCase()));
    const added: AreaText[] = [];

    for (const name of lines) {
      if (!existingTrNames.has(name.toLowerCase())) {
        existingTrNames.add(name.toLowerCase());
        added.push({ tr: name, ar: name, en: name });
      }
    }

    setDraft({ ...draft, districts: [...draft.districts, ...added] });
    setBulkPasteText('');
    setBulkPasteOpen(false);
    toast.success(text(`تمت إضافة ${added.length} منطقة بنجاح`, `Added ${added.length} districts`, `${added.length} ilçe eklendi`));
  }

  function saveProvinceDraft(event: React.FormEvent) {
    event.preventDefault();
    if (!draft) return;

    if (!draft.name.tr.trim()) {
      toast.error(text('اسم المحافظة باللغة التركية مطلوب.', 'Turkish province name is required.', 'Türkçe il adı zorunludur.'));
      return;
    }

    const nextProvince: AreaProvince = {
      ...draft,
      name: {
        tr: draft.name.tr.trim(),
        ar: draft.name.ar.trim() || draft.name.tr.trim(),
        en: draft.name.en.trim() || draft.name.tr.trim(),
      },
    };

    change(previous => ({
      ...previous,
      provinces: previous.provinces.some(p => p.id === nextProvince.id)
        ? previous.provinces.map(p => (p.id === nextProvince.id ? nextProvince : p))
        : [...previous.provinces, nextProvince],
    }));

    setDraft(null);
    toast.success(text('تم اعتماد بيانات المحافظة (لا تنس الحفظ من الشريط العلوي)', 'Province updated (remember to save changes above)', 'İl güncellendi (üstten kaydetmeyi unutmayın)'));
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-24 text-center">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="mt-4 text-sm font-bold text-muted-foreground">
          {text('جاري تحميل بيانات مناطق الخدمة...', 'Loading service areas...', 'Hizmet bölgeleri yükleniyor...')}
        </p>
      </div>
    );
  }

  if (error || !content) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-destructive" />
        <h2 className="mt-3 text-lg font-black text-foreground">
          {text('تعذر تحميل بيانات مناطق الخدمة', 'Failed to load service areas', 'Hizmet bölgeleri yüklenemedi')}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {text('لن يتم استبدال بياناتك المحفوظة بأي بيانات افتراضية. يرجى التحقق من اتصال الخادم وإعادة المحاولة.', 'Your saved data was not overwritten. Please check server connection and retry.', 'Verileriniz varsayılanlarla değiştirilmedi. Lütfen sunucuyu kontrol edip tekrar deneyin.')}
        </p>
        <button
          type="button"
          onClick={() => void load()}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground"
        >
          <RotateCcw size={15} />
          {text('إعادة المحاولة', 'Retry', 'Tekrar dene')}
        </button>
      </div>
    );
  }

  // Calculate statistics
  const totalProvinces = content.provinces.length;
  const activeProvinces = content.provinces.filter(p => p.visible).length;
  const hiddenProvinces = totalProvinces - activeProvinces;
  const totalDistricts = content.provinces.reduce((sum, p) => sum + p.districts.length, 0);
  const totalGroups = content.groups.length;

  // Filtered provinces
  const filteredProvinces = content.provinces.filter(province => {
    if (groupFilter && province.groupId !== groupFilter) return false;
    if (statusFilter === 'visible' && !province.visible) return false;
    if (statusFilter === 'hidden' && province.visible) return false;
    if (search.trim()) {
      const q = searchAreaText(search);
      const nameMatch = searchAreaText(Object.values(province.name).join(' ')).includes(q);
      const districtMatch = province.districts.some(d => searchAreaText(Object.values(d).join(' ')).includes(q));
      return nameMatch || districtMatch;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Page Title & View Live Link */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
              <MapPin size={22} />
            </div>
            <div>
              <h1 className="text-2xl font-black text-foreground">{areasLabel(locale)}</h1>
              <p className="text-xs text-muted-foreground">
                {text('إدارة متطورة وتنسيق بالبيكسل لكافة الولايات والمدن التركية ومحتوى الصفحة والشحن.', 'Pixel-perfect control of Turkish provinces, districts, cargo, and content.', 'Tüm Türkiye illeri, ilçeleri ve sayfa içeriğinin profesyonel yönetimi.')}
              </p>
            </div>
          </div>
        </div>

        <Link
          target="_blank"
          href={getLocalizedPath('/service-areas', locale)}
          className="inline-flex items-center gap-2 self-start rounded-md border bg-card px-4 py-2 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary shadow-xs"
        >
          <ExternalLink size={15} />
          {text('معاينة الصفحة بالموقع', 'View published page', 'Yayındaki sayfayı gör')}
        </Link>
      </div>

      {/* Floating Save & Status Bar */}
      <div className="sticky top-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card/95 p-3.5 shadow-md backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <span
            className={`relative flex h-3 w-3 ${
              dirty ? 'text-amber-500' : 'text-emerald-500'
            }`}
          >
            {dirty && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75"></span>}
            <span
              className={`relative inline-flex h-3 w-3 rounded-full ${
                dirty ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            ></span>
          </span>
          <p className="text-xs font-bold text-foreground">
            {dirty
              ? text('لديك تعديلات غير محفوظة (انقر على حفظ ونشر)', 'You have unsaved changes', 'Kaydedilmemiş değişiklikler var')
              : text('كافة التعديلات محفوظة ومطابقة للموقع', 'All changes are saved & published', 'Tüm değişiklikler kaydedildi')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-md border bg-background px-3.5 py-2 text-xs font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
          >
            <RotateCcw size={14} />
            {text('إلغاء والتحديث', 'Reload', 'Yenile')}
          </button>
          <button
            type="button"
            onClick={() => void save()}
            disabled={!dirty || saving || Boolean(draft)}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2 text-xs font-black text-primary-foreground shadow-xs transition-all hover:opacity-95 disabled:opacity-40"
          >
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            {text('حفظ ونشر التعديلات', 'Save & Publish', 'Kaydet ve Yayınla')}
          </button>
        </div>
      </div>

      {/* Quick Overview Stats Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted-foreground">{text('إجمالي الولايات', 'Total Provinces', 'Toplam İl')}</span>
            <Building2 size={16} className="text-primary" />
          </div>
          <strong className="mt-2 block text-2xl font-black text-foreground">{totalProvinces}</strong>
          <span className="text-[10px] text-muted-foreground">{activeProvinces} {text('نشطة بالموقع', 'active', 'aktif')}</span>
        </div>

        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted-foreground">{text('المناطق التابعة', 'Districts', 'Toplam İlçe')}</span>
            <MapPin size={16} className="text-primary" />
          </div>
          <strong className="mt-2 block text-2xl font-black text-foreground">{totalDistricts}</strong>
          <span className="text-[10px] text-muted-foreground">{text('موزعة على المحافظات', 'across provinces', 'iller genelinde')}</span>
        </div>

        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted-foreground">{text('الأقاليم التركية', 'Regions', 'Bölgeler')}</span>
            <Layers size={16} className="text-primary" />
          </div>
          <strong className="mt-2 block text-2xl font-black text-foreground">{totalGroups}</strong>
          <span className="text-[10px] text-muted-foreground">{text('أقاليم جغرافية', 'geographical regions', 'coğrafi bölge')}</span>
        </div>

        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted-foreground">{text('محافظات مخفية', 'Hidden', 'Gizli')}</span>
            <EyeOff size={16} className="text-muted-foreground" />
          </div>
          <strong className="mt-2 block text-2xl font-black text-foreground">{hiddenProvinces}</strong>
          <span className="text-[10px] text-muted-foreground">{text('غير منشورة مؤقتاً', 'unpublished', 'yayınlanmamış')}</span>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex gap-1.5 rounded-lg border bg-muted/40 p-1.5">
        {(['provinces', 'groups', 'content'] as const).map(key => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`flex-1 rounded-md py-2 text-xs font-bold transition-all ${
              tab === key
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-muted-foreground hover:bg-background/60 hover:text-foreground'
            }`}
          >
            {key === 'provinces'
              ? text('المحافظات والمناطق (81)', 'Provinces & Districts (81)', 'İller ve İlçeler (81)')
              : key === 'groups'
              ? text('الأقاليم والترتيب (7)', 'Regions & Ordering (7)', 'Bölgeler ve Sıralama (7)')
              : text('محتوى الصفحة والأسئلة', 'Page Content & FAQs', 'Sayfa İçeriği ve SSS')}
          </button>
        ))}
      </div>

      {/* ===================== TAB 1: PROVINCES & DISTRICTS ===================== */}
      {tab === 'provinces' && (
        <section className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-col gap-3 rounded-lg border bg-card p-4 sm:flex-row sm:items-center sm:justify-between shadow-xs">
            <div className="flex flex-1 flex-wrap items-center gap-2">
              {/* Search */}
              <div className="relative min-w-48 flex-1 sm:max-w-xs">
                <Search size={16} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder={text('ابحث عن ولاية أو منطقة...', 'Search province or district...', 'İl veya ilçe ara...')}
                  className="w-full rounded-md border bg-background py-2 ps-9 pe-8 text-xs outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="absolute end-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Group Filter */}
              <select
                value={groupFilter}
                onChange={e => setGroupFilter(e.target.value)}
                className="rounded-md border bg-background px-3 py-2 text-xs outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                <option value="">{text('جميع الأقاليم', 'All Regions', 'Tüm Bölgeler')}</option>
                {content.groups.map(g => (
                  <option key={g.id} value={g.id}>
                    {areaText(g.name, locale)}
                  </option>
                ))}
              </select>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value as any)}
                className="rounded-md border bg-background px-3 py-2 text-xs outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                <option value="all">{text('جميع الحالات', 'All Status', 'Tüm Durumlar')}</option>
                <option value="visible">{text('المعروضة فقط', 'Visible Only', 'Sadece Görünür')}</option>
                <option value="hidden">{text('المخفية فقط', 'Hidden Only', 'Sadece Gizli')}</option>
              </select>
            </div>

            {/* Add Province Button */}
            <button
              type="button"
              disabled={!content.groups.length}
              onClick={() =>
                openProvinceEditor({
                  id: newId(),
                  groupId: groupFilter || content.groups[0].id,
                  name: emptyText(),
                  note: emptyText(),
                  count: null,
                  visible: true,
                  districts: [],
                  districtsPublished: false,
                })
              }
              className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-xs transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              <Plus size={15} />
              {text('إضافة محافظة جديدة', 'Add New Province', 'Yeni İl Ekle')}
            </button>
          </div>

          {/* Results summary */}
          <div className="px-1 text-xs text-muted-foreground">
            <span>
              {text('عرض', 'Showing', 'Gösterilen')}: {filteredProvinces.length} {text('من إجمالي', 'of total', '/')} {totalProvinces} {text('ولاية', 'provinces', 'il')}
            </span>
          </div>

          {/* Provinces List */}
          <div className="space-y-2">
            {filteredProvinces.length === 0 ? (
              <div className="rounded-lg border border-dashed py-12 text-center text-xs text-muted-foreground">
                {text('لا توجد محافظات مطابقة لمعايير البحث الحالية.', 'No matching provinces found.', 'Aramanızla eşleşen il bulunamadı.')}
              </div>
            ) : (
              filteredProvinces.map(province => {
                const group = content.groups.find(g => g.id === province.groupId);
                const isLocal = province.id === content.local.provinceId;
                const siblings = content.provinces.filter(p => p.groupId === province.groupId);
                const provinceIndexInGroup = siblings.findIndex(p => p.id === province.id);

                return (
                  <div
                    key={province.id}
                    className={`flex flex-col gap-3 rounded-lg border bg-card p-4 transition-all hover:border-primary/40 hover:shadow-xs sm:flex-row sm:items-center sm:justify-between ${
                      !province.visible ? 'opacity-60 bg-muted/20' : ''
                    } ${isLocal ? 'border-primary/40 bg-primary/[0.02]' : ''}`}
                  >
                    {/* Province Info */}
                    <div className="flex items-start gap-3">
                      <div
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${
                          province.visible ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        <MapPin size={16} />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-sm font-black text-foreground">
                            {areaText(province.name, locale)}
                          </h2>
                          {province.name.tr !== areaText(province.name, locale) && (
                            <span className="text-xs text-muted-foreground" lang="tr" dir="ltr">
                              ({province.name.tr})
                            </span>
                          )}
                          {isLocal && (
                            <span className="rounded border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                              {text('المركز الرئيسي', 'Headquarters', 'Merkez')}
                            </span>
                          )}
                          {!province.visible && (
                            <span className="rounded border bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                              {text('مخفية', 'Hidden', 'Gizli')}
                            </span>
                          )}
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span>{group ? areaText(group.name, locale) : ''}</span>
                          <span>•</span>
                          <span>
                            {province.districts.length} {text('منطقة تابعة', 'districts', 'ilçe')}
                            {province.districts.length > 0 && (
                              <span className={province.districtsPublished ? ' text-emerald-600 font-bold' : ' text-amber-600'}>
                                {province.districtsPublished ? ` (${text('منشورة', 'published', 'yayında')})` : ` (${text('غير منشورة', 'unpublished', 'taslak')})`}
                              </span>
                            )}
                          </span>
                          {province.count !== null && (
                            <>
                              <span>•</span>
                              <span className="font-bold text-primary">
                                {province.count} {areaText(content.countLabel, locale)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Quick Toggles and Actions */}
                    <div className="flex items-center gap-1.5 self-end sm:self-center">
                      {/* Toggle Visibility */}
                      <button
                        type="button"
                        onClick={e => toggleProvinceVisibility(province.id, e)}
                        title={province.visible ? text('إخفاء من الموقع', 'Hide from site', 'Sitede gizle') : text('عرض بالموقع', 'Show on site', 'Sitede göster')}
                        className={`rounded-md border p-2 transition-colors ${
                          province.visible
                            ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20 hover:bg-emerald-500/20'
                            : 'bg-muted text-muted-foreground hover:bg-muted/80'
                        }`}
                      >
                        {province.visible ? <Eye size={15} /> : <EyeOff size={15} />}
                      </button>

                      {/* Reorder Up / Down */}
                      <button
                        type="button"
                        disabled={provinceIndexInGroup === 0}
                        onClick={e => moveProvince(province.id, -1, e)}
                        className="rounded-md border p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-20"
                        title={text('تحريك لأعلى', 'Move up', 'Yukarı taşı')}
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={provinceIndexInGroup === siblings.length - 1}
                        onClick={e => moveProvince(province.id, 1, e)}
                        className="rounded-md border p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-20"
                        title={text('تحريك لأسفل', 'Move down', 'Aşağı taşı')}
                      >
                        <ArrowDown size={14} />
                      </button>

                      {/* Edit Button */}
                      <button
                        type="button"
                        onClick={() => openProvinceEditor(province)}
                        className="inline-flex items-center gap-1 rounded-md border bg-background px-3 py-2 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
                        title={text('تعديل البيانات والمناطق التابعة', 'Edit province and districts', 'İl ve ilçeleri düzenle')}
                      >
                        <Pencil size={14} />
                        <span>{text('تعديل', 'Edit', 'Düzenle')}</span>
                      </button>

                      {/* Delete Button */}
                      <button
                        type="button"
                        onClick={e => deleteProvince(province.id, areaText(province.name, locale), e)}
                        className="rounded-md border border-destructive/20 p-2 text-destructive transition-colors hover:bg-destructive/10"
                        title={text('حذف المحافظة', 'Delete province', 'İli sil')}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* ===================== TAB 2: GROUPS & ORDERING ===================== */}
      {tab === 'groups' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              {text('الأقاليم الجغرافية لتنظيم وتجميع المحافظات بالموقع.', 'Geographical regions for organizing provinces.', 'İlleri gruplandırmak için coğrafi bölgeler.')}
            </p>
            <button
              type="button"
              onClick={() =>
                change(prev => ({
                  ...prev,
                  groups: [...prev.groups, { id: newId(), name: emptyText(), note: emptyText(), visible: true }],
                }))
              }
              className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-xs"
            >
              <Plus size={15} />
              {text('إضافة إقليم جديد', 'Add Region', 'Yeni Bölge Ekle')}
            </button>
          </div>

          <div className="space-y-4">
            {content.groups.map((group, index) => {
              const assignedProvinces = content.provinces.filter(p => p.groupId === group.id);
              return (
                <div key={group.id} className="rounded-lg border bg-card p-5 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-xs font-black text-primary">
                        {index + 1}
                      </span>
                      <strong className="text-sm font-black text-foreground">{areaText(group.name, locale) || text('إقليم جديد', 'New Region', 'Yeni Bölge')}</strong>
                      <span className="rounded border bg-muted px-2.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                        {assignedProvinces.length} {text('ولاية تابعة', 'provinces', 'il')}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <label className="flex cursor-pointer items-center gap-1.5 text-xs font-bold me-2">
                        <input
                          type="checkbox"
                          checked={group.visible}
                          onChange={e =>
                            change(prev => ({
                              ...prev,
                              groups: prev.groups.map(item => (item.id === group.id ? { ...item, visible: e.target.checked } : item)),
                            }))
                          }
                          className="rounded"
                        />
                        <span>{text('إظهار الإقليم', 'Visible', 'Görünür')}</span>
                      </label>

                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => change(prev => ({ ...prev, groups: reorder(prev.groups, index, -1) }))}
                        className="rounded-md border p-1.5 text-muted-foreground hover:bg-muted disabled:opacity-20"
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={index === content.groups.length - 1}
                        onClick={() => change(prev => ({ ...prev, groups: reorder(prev.groups, index, 1) }))}
                        className="rounded-md border p-1.5 text-muted-foreground hover:bg-muted disabled:opacity-20"
                      >
                        <ArrowDown size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (assignedProvinces.length > 0) {
                            toast.error(text('لا يمكن حذف الإقليم لوجود محافظات تابعة له. يرجى نقل المحافظات أولاً.', 'Cannot delete region with assigned provinces. Move them first.', 'Bağlı iller varken bölge silinemez. Önce illeri taşıyın.'));
                            return;
                          }
                          if (window.confirm(text('حذف هذا الإقليم؟', 'Delete this region?', 'Bu bölge silinsin mi?'))) {
                            change(prev => ({ ...prev, groups: prev.groups.filter(item => item.id !== group.id) }));
                          }
                        }}
                        className="rounded-md border border-destructive/20 p-1.5 text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Multi-language Name Inputs */}
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-bold">
                        <span>{text('الاسم بالتركية (الأساسي)', 'Turkish Name (Required)', 'Türkçe Ad (Zorunlu)')}</span>
                      </label>
                      <input
                        dir="ltr"
                        className={fieldClass}
                        value={group.name.tr}
                        onChange={e =>
                          change(prev => ({
                            ...prev,
                            groups: prev.groups.map(item => (item.id === group.id ? { ...item, name: { ...item.name, tr: e.target.value } } : item)),
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold">
                        <span>{text('الاسم بالعربية', 'Arabic Name', 'Arapça Ad')}</span>
                      </label>
                      <input
                        dir="rtl"
                        className={fieldClass}
                        value={group.name.ar}
                        onChange={e =>
                          change(prev => ({
                            ...prev,
                            groups: prev.groups.map(item => (item.id === group.id ? { ...item, name: { ...item.name, ar: e.target.value } } : item)),
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold">
                        <span>{text('الاسم بالإنجليزية', 'English Name', 'İngilizce Ad')}</span>
                      </label>
                      <input
                        dir="ltr"
                        className={fieldClass}
                        value={group.name.en}
                        onChange={e =>
                          change(prev => ({
                            ...prev,
                            groups: prev.groups.map(item => (item.id === group.id ? { ...item, name: { ...item.name, en: e.target.value } } : item)),
                          }))
                        }
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ===================== TAB 3: PAGE CONTENT & FAQS ===================== */}
      {tab === 'content' && (
        <section className="space-y-6">
          {/* Language Selector for Content */}
          <div className="flex items-center justify-between rounded-lg border bg-card p-4">
            <span className="text-xs font-bold text-foreground">
              {text('لغة التحرير الحالية للنصوص والأسئلة:', 'Current editing language:', 'Düzenleme dili:')}
            </span>
            <div className="flex gap-1.5">
              {(['tr', 'ar', 'en'] as const).map(lang => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setContentLanguage(lang)}
                  className={`rounded-md px-3 py-1.5 text-xs font-bold transition-all ${
                    contentLanguage === lang
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'border bg-background text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {lang === 'tr' ? '🇹🇷 Türkçe' : lang === 'ar' ? '🇸🇦 العربية' : '🇬🇧 English'}
                </button>
              ))}
            </div>
          </div>

          {/* Hero Headings Settings */}
          <div className="rounded-lg border bg-card p-6 shadow-xs space-y-4">
            <h2 className="text-base font-black text-foreground flex items-center gap-2">
              <Globe2 size={18} className="text-primary" />
              {text('نصوص الهيدر والبانر الرئيسي', 'Hero & Header Texts', 'Hero & Başlık Metinleri')}
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold">
                  {text('عنوان الصفحة الرئيسي (H1)', 'Main Page Title (H1)', 'Ana Sayfa Başlığı (H1)')}
                </label>
                <input
                  dir={contentLanguage === 'ar' ? 'rtl' : 'ltr'}
                  className={fieldClass}
                  value={content.title[contentLanguage]}
                  onChange={e =>
                    change(prev => ({
                      ...prev,
                      title: { ...prev.title, [contentLanguage]: e.target.value },
                    }))
                  }
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold">
                  {text('المقدمة والوصف التعريفي', 'Intro Description', 'Giriş Açıklaması')}
                </label>
                <textarea
                  rows={3}
                  dir={contentLanguage === 'ar' ? 'rtl' : 'ltr'}
                  className={fieldClass}
                  value={content.intro[contentLanguage]}
                  onChange={e =>
                    change(prev => ({
                      ...prev,
                      intro: { ...prev.intro, [contentLanguage]: e.target.value },
                    }))
                  }
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">
                  {text('وصف عداد الأجهزة بجانب المحافظة', 'Label for Province Count', 'İl Sayısı Etiketi')}
                </label>
                <input
                  dir={contentLanguage === 'ar' ? 'rtl' : 'ltr'}
                  className={fieldClass}
                  value={content.countLabel[contentLanguage]}
                  onChange={e =>
                    change(prev => ({
                      ...prev,
                      countLabel: { ...prev.countLabel, [contentLanguage]: e.target.value },
                    }))
                  }
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">
                  {text('عنوان قسم الأسئلة الشائعة', 'FAQ Section Heading', 'SSS Bölüm Başlığı')}
                </label>
                <input
                  dir={contentLanguage === 'ar' ? 'rtl' : 'ltr'}
                  className={fieldClass}
                  value={content.faqTitle[contentLanguage]}
                  onChange={e =>
                    change(prev => ({
                      ...prev,
                      faqTitle: { ...prev.faqTitle, [contentLanguage]: e.target.value },
                    }))
                  }
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">
                  {text('عنوان قسم خدمات الصيانة', 'Services Section Heading', 'Hizmetler Bölüm Başlığı')}
                </label>
                <input
                  dir={contentLanguage === 'ar' ? 'rtl' : 'ltr'}
                  className={fieldClass}
                  value={content.servicesTitle[contentLanguage]}
                  onChange={e =>
                    change(prev => ({
                      ...prev,
                      servicesTitle: { ...prev.servicesTitle, [contentLanguage]: e.target.value },
                    }))
                  }
                />
              </div>
            </div>
          </div>

          {/* Local Service Settings (Bursa) */}
          <div className="rounded-lg border bg-card p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <Truck className="text-primary" size={18} />
                <h2 className="text-base font-black text-foreground">
                  {text('قسم الخدمة المحلية (المركز الرئيسي / بورصة)', 'Local Service Section (Headquarters)', 'Yerel Hizmet Bölümü (Merkez)')}
                </h2>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={content.local.visible}
                  onChange={e =>
                    change(prev => ({
                      ...prev,
                      local: { ...prev.local, visible: e.target.checked },
                    }))
                  }
                  className="rounded"
                />
                <span>{text('تفعيل وعرض القسم بالموقع', 'Enable section on site', 'Bölümü sitede göster')}</span>
              </label>
            </div>

            {content.local.visible && (
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-bold">
                    {text('اختر محافظة المركز الرئيسي (بورصة)', 'Headquarters Province', 'Merkez İl Seçimi')}
                  </label>
                  <select
                    className={fieldClass}
                    value={content.local.provinceId}
                    onChange={e =>
                      change(prev => ({
                        ...prev,
                        local: { ...prev.local, provinceId: e.target.value },
                      }))
                    }
                  >
                    <option value="">{text('اختر المحافظة...', 'Choose Province...', 'İl seçin...')}</option>
                    {content.provinces.map(p => (
                      <option key={p.id} value={p.id}>
                        {areaText(p.name, locale)} ({p.name.tr})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold">
                    {text('عنوان الخدمة المحلية', 'Local Service Heading', 'Yerel Hizmet Başlığı')}
                  </label>
                  <input
                    dir={contentLanguage === 'ar' ? 'rtl' : 'ltr'}
                    className={fieldClass}
                    value={content.local.title[contentLanguage]}
                    onChange={e =>
                      change(prev => ({
                        ...prev,
                        local: { ...prev.local, title: { ...prev.local.title, [contentLanguage]: e.target.value } },
                      }))
                    }
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold">
                    {text('وصف وتفاصيل الخدمة المحلية', 'Local Service Description', 'Yerel Hizmet Açıklaması')}
                  </label>
                  <textarea
                    rows={3}
                    dir={contentLanguage === 'ar' ? 'rtl' : 'ltr'}
                    className={fieldClass}
                    value={content.local.description[contentLanguage]}
                    onChange={e =>
                      change(prev => ({
                        ...prev,
                        local: { ...prev.local, description: { ...prev.local.description, [contentLanguage]: e.target.value } },
                      }))
                    }
                  />
                </div>
              </div>
            )}
          </div>

          {/* FAQs Manager */}
          <div className="rounded-lg border bg-card p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <HelpCircle className="text-primary" size={18} />
                <h2 className="text-base font-black text-foreground">
                  {text('إدارة الأسئلة الشائعة حول الشحن والمناطق', 'Manage FAQs', 'SSS Yönetimi')} ({content.faqs.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  change(prev => ({
                    ...prev,
                    faqs: [...prev.faqs, { id: newId(), question: emptyText(), answer: emptyText() }],
                  }))
                }
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground"
              >
                <Plus size={14} />
                {text('إضافة سؤال جديد', 'Add Question', 'Yeni Soru Ekle')}
              </button>
            </div>

            <div className="space-y-4">
              {content.faqs.map((faq, index) => (
                <div key={faq.id} className="rounded-lg border bg-background p-4 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-muted text-xs font-bold text-muted-foreground">
                      {index + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => change(prev => ({ ...prev, faqs: reorder(prev.faqs, index, -1) }))}
                        className="rounded-md border p-1.5 text-muted-foreground hover:bg-muted disabled:opacity-20"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={index === content.faqs.length - 1}
                        onClick={() => change(prev => ({ ...prev, faqs: reorder(prev.faqs, index, 1) }))}
                        className="rounded-md border p-1.5 text-muted-foreground hover:bg-muted disabled:opacity-20"
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => change(prev => ({ ...prev, faqs: prev.faqs.filter(f => f.id !== faq.id) }))}
                        className="rounded-md border border-destructive/20 p-1.5 text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold">
                      {text('السؤال', 'Question', 'Soru')} ({contentLanguage.toUpperCase()})
                    </label>
                    <input
                      dir={contentLanguage === 'ar' ? 'rtl' : 'ltr'}
                      className={fieldClass}
                      value={faq.question[contentLanguage]}
                      onChange={e =>
                        change(prev => ({
                          ...prev,
                          faqs: prev.faqs.map(f => (f.id === faq.id ? { ...f, question: { ...f.question, [contentLanguage]: e.target.value } } : f)),
                        }))
                      }
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold">
                      {text('الإجابة', 'Answer', 'Yanıt')} ({contentLanguage.toUpperCase()})
                    </label>
                    <textarea
                      rows={2}
                      dir={contentLanguage === 'ar' ? 'rtl' : 'ltr'}
                      className={fieldClass}
                      value={faq.answer[contentLanguage]}
                      onChange={e =>
                        change(prev => ({
                          ...prev,
                          faqs: prev.faqs.map(f => (f.id === faq.id ? { ...f, answer: { ...f.answer, [contentLanguage]: e.target.value } } : f)),
                        }))
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ===================== PROVINCE EDITOR MODAL ===================== */}
      {draft && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col rounded-lg border bg-card text-foreground shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b px-6 py-4">
              <div className="flex items-center gap-2">
                <MapPin className="text-primary" size={18} />
                <h2 className="text-base font-black text-foreground">
                  {text('تعديل بيانات المحافظة والمناطق التابعة', 'Edit Province and Districts', 'İl ve İlçe Bilgilerini Düzenle')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={saveProvinceDraft} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {/* Language Selector */}
              <div className="flex items-center justify-between rounded-md border bg-muted/30 p-2.5">
                <span className="text-xs font-bold text-muted-foreground">
                  {text('لغة إدخال اسم المحافظة:', 'Input Language:', 'Giriş Dili:')}
                </span>
                <div className="flex gap-1">
                  {(['tr', 'ar', 'en'] as const).map(lang => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setDraftLanguage(lang)}
                      className={`rounded-md px-3 py-1.5 text-xs font-bold transition-all ${
                        draftLanguage === lang
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'border bg-background text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {lang === 'tr' ? '🇹🇷 Türkçe (الأساسي)' : lang === 'ar' ? '🇸🇦 العربية' : '🇬🇧 English'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Province Name Input */}
              <div>
                <label className="mb-1.5 block text-xs font-bold">
                  {text('اسم المحافظة', 'Province Name', 'İl Adı')} · {draftLanguage.toUpperCase()}
                  {draftLanguage === 'tr' && <span className="text-destructive ms-1">*</span>}
                </label>
                <input
                  required={draftLanguage === 'tr'}
                  dir={draftLanguage === 'ar' ? 'rtl' : 'ltr'}
                  className={fieldClass}
                  value={draft.name[draftLanguage]}
                  onChange={e => setDraft({ ...draft, name: { ...draft.name, [draftLanguage]: e.target.value } })}
                  placeholder={draftLanguage === 'tr' ? 'Örn: Bursa' : draftLanguage === 'ar' ? 'مثال: بورصة' : 'e.g. Bursa'}
                />
              </div>

              {/* Region and Count */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold">
                    {text('الإقليم الجغرافي', 'Region', 'Coğrafi Bölge')}
                  </label>
                  <select
                    required
                    className={fieldClass}
                    value={draft.groupId}
                    onChange={e => setDraft({ ...draft, groupId: e.target.value })}
                  >
                    {content.groups.map(g => (
                      <option key={g.id} value={g.id}>
                        {areaText(g.name, locale)} ({g.name.tr})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold">
                    {text('عدد الأجهزة (اختياري)', 'Device Count (Optional)', 'Cihaz Sayısı (İsteğe bağlı)')}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    className={fieldClass}
                    value={draft.count ?? ''}
                    onChange={e => setDraft({ ...draft, count: e.target.value === '' ? null : Number(e.target.value) })}
                    placeholder={text('اتركه فارغاً لإخفاء العداد', 'Leave blank to hide', 'Gizlemek için boş bırakın')}
                  />
                </div>
              </div>

              {/* Optional Note */}
              <div>
                <label className="mb-1.5 block text-xs font-bold">
                  {text('ملاحظة أو وصف خاص بالولاية (اختياري)', 'Special Note or Description (Optional)', 'Özel Not veya Açıklama (İsteğe bağlı)')} · {draftLanguage.toUpperCase()}
                </label>
                <textarea
                  rows={2}
                  dir={draftLanguage === 'ar' ? 'rtl' : 'ltr'}
                  className={fieldClass}
                  value={draft.note[draftLanguage]}
                  onChange={e => setDraft({ ...draft, note: { ...draft.note, [draftLanguage]: e.target.value } })}
                  placeholder={text('ملاحظة تظهر أسفل اسم الولاية بالموقع...', 'Optional note appearing on card...', 'Kart üzerinde görünecek isteğe bağlı not...')}
                />
              </div>

              {/* ================= DISTRICTS MANAGER ================= */}
              <div className="rounded-lg border bg-muted/20 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                  <div>
                    <h3 className="text-xs font-black text-foreground">
                      {text('المناطق التابعة المغطاة', 'Covered Districts', 'Kapsanan İlçeler')} ({draft.districts.length})
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      {text('أضف مناطق الولاية التابعة، أو استخدم ميزة اللصق المتعدد السريع.', 'Add districts or use smart bulk paste.', 'İlçeleri ekleyin veya toplu yapıştırmayı kullanın.')}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setBulkPasteOpen(!bulkPasteOpen)}
                      className="inline-flex items-center gap-1 rounded-md border bg-background px-2.5 py-1.5 text-[11px] font-bold text-foreground transition-colors hover:border-primary"
                    >
                      <ClipboardPaste size={13} />
                      <span>{bulkPasteOpen ? text('إغلاق اللصق', 'Close Paste', 'Yapıştırmayı Kapat') : text('لصق قائمة متعددة', 'Bulk Paste', 'Toplu Yapıştır')}</span>
                    </button>

                    {draft.districts.length > 0 && (
                      <button
                        type="button"
                        onClick={autoFillDraftDistricts}
                        className="inline-flex items-center gap-1 rounded-md border bg-background px-2.5 py-1.5 text-[11px] font-bold text-primary transition-colors hover:bg-primary/10"
                        title={text('نسخ الأسماء التركية كافتراضية للعربية والإنجليزية للسرعة', 'Copy Turkish names as defaults for other languages', 'Türkçe adları diğer dillere kopyala')}
                      >
                        <Sparkles size={13} />
                        <span>{text('تعبئة الترجمات', 'Fill Translations', 'Çevirileri Doldur')}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Bulk Paste Box */}
                {bulkPasteOpen && (
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-3.5 space-y-2.5">
                    <label className="block text-xs font-bold text-foreground">
                      {text('الصق أسماء المناطق هنا (مفصولة بفواصل أو كل منطقة في سطر):', 'Paste district names (comma or newline separated):', 'İlçe adlarını yapıştırın (virgül veya alt alta):')}
                    </label>
                    <textarea
                      rows={3}
                      dir="ltr"
                      className={`${fieldClass} bg-background font-mono text-xs`}
                      value={bulkPasteText}
                      onChange={e => setBulkPasteText(e.target.value)}
                      placeholder="Nilüfer, Osmangazi, Yıldırım, Mudanya, Gemlik, İnegöl..."
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => { setBulkPasteText(''); setBulkPasteOpen(false); }}
                        className="rounded-md border bg-background px-3 py-1.5 text-xs font-medium"
                      >
                        {text('إلغاء', 'Cancel', 'İptal')}
                      </button>
                      <button
                        type="button"
                        onClick={applyBulkDistricts}
                        className="rounded-md bg-primary px-3.5 py-1.5 text-xs font-bold text-primary-foreground"
                      >
                        {text('استيراد وإضافة المناطق', 'Import Districts', 'İlçeleri İçe Aktar')}
                      </button>
                    </div>
                  </div>
                )}

                {/* Add Single District Bar */}
                <div className="grid gap-2 sm:grid-cols-4">
                  <div className="sm:col-span-2">
                    <input
                      dir="ltr"
                      className="w-full rounded-md border bg-background px-3 py-2 text-xs outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                      placeholder={text('اسم المنطقة (تركي) *', 'District name (Turkish) *', 'İlçe adı (Türkçe) *')}
                      value={newDistrictInput.tr}
                      onChange={e => setNewDistrictInput({ ...newDistrictInput, tr: e.target.value })}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addDistrictToDraft();
                        }
                      }}
                    />
                  </div>
                  <div>
                    <input
                      dir="rtl"
                      className="w-full rounded-md border bg-background px-3 py-2 text-xs outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                      placeholder={text('بالعربية (اختياري)', 'Arabic (optional)', 'Arapça (isteğe bağlı)')}
                      value={newDistrictInput.ar}
                      onChange={e => setNewDistrictInput({ ...newDistrictInput, ar: e.target.value })}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addDistrictToDraft();
                        }
                      }}
                    />
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={addDistrictToDraft}
                      className="inline-flex w-full items-center justify-center gap-1 rounded-md bg-foreground px-3 py-2 text-xs font-bold text-background transition-opacity hover:opacity-90"
                    >
                      <Plus size={14} />
                      <span>{text('إضافة', 'Add', 'Ekle')}</span>
                    </button>
                  </div>
                </div>

                {/* Districts Tags Cloud */}
                {draft.districts.length === 0 ? (
                  <p className="rounded-md border border-dashed py-5 text-center text-xs text-muted-foreground">
                    {text('لم تتم إضافة مناطق تابعة بعد. يمكنك إضافة المناطق أو تركها فارغة.', 'No districts added yet.', 'Henüz ilçe eklenmedi.')}
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto p-1">
                    {draft.districts.map((district, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 rounded-md border bg-background px-2.5 py-1 text-xs font-medium text-foreground shadow-2xs"
                      >
                        <span className="font-bold">{district.tr}</span>
                        {district.ar && district.ar !== district.tr && (
                          <span className="text-[10px] text-muted-foreground">({district.ar})</span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeDistrictFromDraft(idx)}
                          className="rounded-sm p-0.5 text-muted-foreground hover:bg-muted hover:text-destructive"
                          title={text('حذف المنطقة', 'Remove', 'Kaldır')}
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Toggles */}
              <div className="space-y-2 border-t pt-3">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-bold">
                  <input
                    type="checkbox"
                    checked={draft.districtsPublished}
                    onChange={e => setDraft({ ...draft, districtsPublished: e.target.checked })}
                    className="rounded"
                  />
                  <span>{text('عرض ونشر المناطق التابعة في الموقع', 'Show districts on site', 'İlçeleri sitede göster')}</span>
                </label>

                <label className="flex cursor-pointer items-center gap-2 text-xs font-bold">
                  <input
                    type="checkbox"
                    checked={draft.visible}
                    onChange={e => setDraft({ ...draft, visible: e.target.checked })}
                    className="rounded"
                  />
                  <span>{text('عرض المحافظة ككل في الموقع', 'Show province on site', 'İli sitede göster')}</span>
                </label>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-2 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setDraft(null)}
                  className="rounded-md border bg-background px-4 py-2 text-xs font-bold text-muted-foreground hover:bg-muted"
                >
                  {text('إلغاء', 'Cancel', 'İptal')}
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-primary px-5 py-2 text-xs font-bold text-primary-foreground shadow-xs hover:opacity-95"
                >
                  {text('اعتماد التعديل', 'Apply Changes', 'Değişiklikleri Uygula')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
