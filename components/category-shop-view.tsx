'use client';

import { isStorefrontProduct } from '@/lib/product-types';

import { brandFromPath, brandSlug, catalogUrl } from '@/lib/catalog-urls';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import axios from 'axios';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, SlidersHorizontal, Heart, ShoppingBag, Grid, 
  List, ChevronRight, ChevronLeft, ShieldCheck, Truck, Headphones, 
  Check, ArrowRight, Smartphone, Laptop, Watch, Battery, 
  Zap, Shield, Camera, Volume2, Mic, Settings, Cpu, 
  Wrench, RefreshCw, Award, Filter, X, ChevronDown, Layers,
  CheckCircle2
} from 'lucide-react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { useRouter } from 'next/navigation';
import { cn, getProductUrl } from '@/lib/utils';
import { useStore } from './store-context';
import { useCurrency } from './currency-context';
import { ProductCard } from './product-card';
import { getLocalizedUrl } from '@/lib/localized-routes';
import { CatalogFilters } from './catalog-filters';
import { catalogFilterOptions, matchesBrand, matchesCategory, matchesModel, matchesPart } from '@/lib/catalog-filters';
import { mapPricingProduct } from '@/lib/catalog-products';
import { 
  STORE_CATEGORIES, 
  SPARE_PARTS_MENU,
  IPHONE_SERIES,
  INITIAL_STORE_PRODUCTS, 
  StoreProduct 
} from '@/lib/store-data';

interface CategoryShopViewProps {
  categorySlug?: string;
  initialBrand?: string;
  initialSearch?: string;
  initialPart?: string;
  initialModel?: string;
  initialCatalog?: StoreProduct[];
  initialItems?: StoreProduct[];
}

export function CategoryShopView({ 
  categorySlug = 'all', 
  initialBrand = 'all',
  initialSearch = '',
  initialPart = 'all',
  initialModel = 'all',
  initialCatalog,
  initialItems = []
}: CategoryShopViewProps) {
  const locale = useLocale();
  const router = useRouter();
  const { addToCart, toggleFavorite, isFavorite } = useStore();
  const { formatPrice, convertPrice, currentCurrency, currencySymbol } = useCurrency();

  // Active filter states
  const [selectedCategory, setSelectedCategory] = useState<string>(categorySlug || 'all');
  const [selectedPart, setSelectedPart] = useState<string>(initialPart || 'all');
  const [selectedBrand, setSelectedBrand] = useState<string>(initialBrand || 'all');
  const [selectedSeries, setSelectedSeries] = useState<string>('Tüm Modeller');
  const [selectedModel, setSelectedModel] = useState<string>(initialModel || 'all');
  const [selectedTypeFilters, setSelectedTypeFilters] = useState<string[]>(['all']);
  const [selectedQuality, setSelectedQuality] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [minPrice, setMinPrice] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(75000);
  const [priceSlider, setPriceSlider] = useState<number>(75000);
  const [searchVal, setSearchVal] = useState<string>(initialSearch || '');
  const [sortOrder, setSortOrder] = useState<string>('popular');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState<boolean>(false);
  const [showAllTypes, setShowAllTypes] = useState<boolean>(false);
  const [categories, setCategories] = useState<typeof STORE_CATEGORIES>(STORE_CATEGORIES);
  const [liveProducts, setLiveProducts] = useState<StoreProduct[]>(initialCatalog || []);
  const [catalogLoading, setCatalogLoading] = useState(!initialCatalog);
  const [catalogError, setCatalogError] = useState(false);
  const [pageProducts, setPageProducts] = useState<StoreProduct[]>(initialItems);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState(false);
  const [loadedPageIds, setLoadedPageIds] = useState(initialItems.map(item => item.id.replace(/^db-/, '')).join(','));
  const [reloadKey, setReloadKey] = useState(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(16);
  const productsGridRef = useRef<HTMLDivElement>(null);

  // Dynamic Category Banners (Attached directly per category in Admin Panel)
  const categoryBanners = useMemo(() => {
    // If a specific category is selected, prioritize its custom banner
    if (selectedCategory !== 'all') {
      const sel = selectedCategory.toLowerCase();
      const cat: any = categories.find(c => c.id.toLowerCase() === sel) 
        || STORE_CATEGORIES.find(c => c.id.toLowerCase() === sel)
        || categories.find(c => (c.id === 'telefon' && sel === 'phone') || (c.id === 'laptop' && sel === 'computer'))
        || STORE_CATEGORIES.find(c => (c.id === 'telefon' && sel === 'phone'));
      if (cat) {
        const title = (locale === 'ar' ? cat.banner_title_ar : locale === 'en' ? cat.banner_title_en : cat.banner_title_tr) 
          || (locale === 'ar' ? (cat.title_ar || cat.name_ar) : locale === 'en' ? (cat.title_en || cat.name_en) : (cat.title_tr || cat.name_tr));
        const desc = (locale === 'ar' ? cat.banner_desc_ar : locale === 'en' ? cat.banner_desc_en : cat.banner_desc_tr) 
          || (locale === 'ar' ? 'قطع غيار وإكسسوارات معتمدة بأعلى معايير الجودة مع ضمان المنتج وشحن وتوصيل سريع.' : locale === 'en' ? 'Certified spare parts and accessories with product warranty and fast delivery.' : 'Orijinal ve A+ kalite parçalar. Resmi ürün garantisi ve hızlı teslimat.');
        const cta = (locale === 'ar' ? cat.banner_cta_ar : locale === 'en' ? cat.banner_cta_en : cat.banner_cta_tr) 
          || (locale === 'ar' ? 'استعراض المنتجات' : locale === 'en' ? 'Browse Products' : 'Ürünleri İncele');
        const img = cat.banner_image || cat.image || '/images/shop-hero.jpg';
        return [{
          categoryId: cat.id,
          title,
          description: desc,
          image: img,
          cta
        }];
      } else {
        return [{
          categoryId: selectedCategory,
          title: locale === 'ar' ? `قسم ${selectedCategory}` : `${selectedCategory} Kategorisi`,
          description: locale === 'ar' ? 'استعراض أحدث الأجهزة وقطع الغيار الأصلية المضمونة بأفضل الأسعار.' : 'Orijinal ve garantili ürünler en iyi fiyat avantajıyla.',
          image: '/images/shop-hero.jpg',
          cta: locale === 'ar' ? 'استعراض المنتجات' : 'Ürünleri İncele'
        }];
      }
    }

    // When "all" categories are shown, rotate through all categories that have banners
    const list = categories
      .filter(c => c.banner_image || c.image)
      .map((cat: any) => {
        const title = (locale === 'ar' ? cat.banner_title_ar : locale === 'en' ? cat.banner_title_en : cat.banner_title_tr) || (locale === 'ar' ? (cat.title_ar || cat.name_ar) : locale === 'en' ? (cat.title_en || cat.name_en) : (cat.title_tr || cat.name_tr));
        const desc = (locale === 'ar' ? cat.banner_desc_ar : locale === 'en' ? cat.banner_desc_en : cat.banner_desc_tr) || (locale === 'ar' ? 'قطع غيار وإكسسوارات معتمدة بأعلى معايير الجودة مع ضمان المنتج وشحن وتوصيل سريع.' : locale === 'en' ? 'Certified spare parts and accessories with product warranty and fast delivery.' : 'Orijinal ve A+ kalite parçalar. Resmi ürün garantisi ve hızlı teslimat.');
        const catName = locale === 'ar' ? (cat.title_ar || cat.name_ar) : locale === 'en' ? (cat.title_en || cat.name_en) : (cat.title_tr || cat.name_tr);
        const cta = (locale === 'ar' ? cat.banner_cta_ar : locale === 'en' ? cat.banner_cta_en : cat.banner_cta_tr) || (locale === 'ar' ? `استعراض ${catName || 'المنتجات'}` : locale === 'en' ? `Browse ${catName || 'Products'}` : `${catName} Ürünlerini İncele`);
        return {
          categoryId: cat.id,
          title,
          description: desc,
          image: cat.banner_image || cat.image,
          cta
        };
      });

    return list;
  }, [categories, selectedCategory, locale]);

  const [currentBannerIdx, setCurrentBannerIdx] = useState<number>(0);

  // Reset banner index when category selection changes
  useEffect(() => {
    setCurrentBannerIdx(0);
  }, [selectedCategory]);

  // Auto-rotate category banners every 6 seconds when multiple exist
  useEffect(() => {
    if (categoryBanners.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentBannerIdx(prev => (prev + 1) % categoryBanners.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [categoryBanners.length]);

  const handleBannerCtaClick = (bannerCatId?: string) => {
    if (bannerCatId && selectedCategory !== bannerCatId) {
      handleCategorySelect(bannerCatId);
      return;
    }
    productsGridRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [
    selectedCategory,
    selectedPart,
    selectedBrand,
    selectedSeries,
    selectedModel,
    selectedTypeFilters,
    selectedQuality,
    selectedColors,
    minPrice,
    maxPrice,
    priceSlider,
    searchVal,
    sortOrder
  ]);

  // Comprehensive, shallow URL updater reflecting all active filters in the browser URL
  const updateUrlWithFilters = (updated: {
    category?: string;
    part?: string;
    brand?: string;
    series?: string;
    model?: string;
    types?: string[];
    quality?: string[];
    q?: string;
    sort?: string;
  }, replace = false) => {
    if (typeof window === 'undefined') return;

    const nextCat = updated.category !== undefined ? updated.category : selectedCategory;
    const nextPart = updated.part !== undefined ? updated.part : selectedPart;
    const nextBrand = updated.brand !== undefined ? updated.brand : selectedBrand;
    const nextSeries = updated.series !== undefined ? updated.series : selectedSeries;
    const nextModel = updated.model !== undefined ? updated.model : selectedModel;
    const nextTypes = updated.types !== undefined ? updated.types : selectedTypeFilters;
    const nextQuality = updated.quality !== undefined ? updated.quality : selectedQuality;
    const nextQ = updated.q !== undefined ? updated.q : searchVal;
    const nextSort = updated.sort !== undefined ? updated.sort : sortOrder;

    const params = new URLSearchParams();

    // 1. Category (Always add to URL whenever a category is selected)
    if (nextCat && nextCat !== 'all') {
      params.set('category', nextCat);
    }

    // 2. Part (e.g. part=ekran, part=batarya)
    if (nextPart && nextPart !== 'all') {
      params.set('part', nextPart);
    }

    // 3. Brand (e.g. brand=Apple)
    if (nextBrand && nextBrand !== 'all') {
      params.set('brand', nextBrand);
    }

    // 4. Series (e.g. series=iPhone 15)
    if (nextSeries && nextSeries !== 'all' && nextSeries !== 'Tüm Modeller' && nextSeries !== 'All Models' && nextSeries !== 'كافة الموديلات') {
      params.set('series', nextSeries);
    }
    if (nextModel && nextModel !== 'all') params.set('model', nextModel);

    // 5. Types (e.g. type=yedek_parca)
    if (nextTypes && nextTypes.length > 0 && !nextTypes.includes('all')) {
      params.set('type', nextTypes.join(','));
    }

    // 6. Quality (e.g. quality=Orijinal)
    if (nextQuality && nextQuality.length > 0) {
      params.set('quality', nextQuality.join(','));
    }

    // 7. Search query
    if (nextQ && nextQ.trim()) {
      params.set('q', nextQ.trim());
    }

    // 8. Sort
    if (nextSort && nextSort !== 'popular') {
      params.set('sort', nextSort);
    }

    const finalUrl = catalogUrl(locale, params);

    // Brand landings have their own server-rendered content and metadata.
    // Navigate through Next when changing brands instead of retaining another brand's page title.
    const nextBrandPath = nextBrand && nextBrand !== 'all' ? brandSlug(nextBrand) : null;
    if (brandFromPath(window.location.pathname) !== nextBrandPath) {
      if (replace) router.replace(finalUrl, { scroll: false });
      else router.push(finalUrl, { scroll: false });
      return;
    }

    if (replace) {
      window.history.replaceState({
        category: nextCat,
        part: nextPart,
        brand: nextBrand,
        series: nextSeries,
        model: nextModel,
        types: nextTypes,
        quality: nextQuality,
        q: nextQ,
        sort: nextSort
      }, '', finalUrl);
    } else {
      window.history.pushState({
        category: nextCat,
        part: nextPart,
        brand: nextBrand,
        series: nextSeries,
        model: nextModel,
        types: nextTypes,
        quality: nextQuality,
        q: nextQ,
        sort: nextSort
      }, '', finalUrl);
    }
  };

  // In-page category selection handler with SEO-friendly shallow URL update
  const handleCategorySelect = (catId: string) => {
    setSelectedCategory(catId);
    setSelectedPart('all');
    setSelectedBrand('all');
    setSelectedModel('all');
    setSelectedSeries('all');
    setCurrentPage(1);
    updateUrlWithFilters({ category: catId, part: 'all', brand: 'all', model: 'all', series: 'all' });
    productsGridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // In-page part selection handler (e.g. ekran, batarya, etc.)
  const handlePartSelect = (partId: string) => {
    setSelectedPart(partId);
    setSelectedModel('all');
    setSelectedSeries('all');
    setCurrentPage(1);
    updateUrlWithFilters({ part: partId, model: 'all', series: 'all' });
  };

  // In-page brand selection handler (e.g. Apple, Samsung, etc.)
  const handleBrandSelect = (brandId: string) => {
    setSelectedBrand(brandId);
    setSelectedModel('all');
    setSelectedSeries('all');
    setCurrentPage(1);
    updateUrlWithFilters({ brand: brandId, model: 'all', series: 'all' });
  };

  // In-page series selection handler (e.g. iPhone 15, etc.)
  const handleModelSelect = (model: string) => {
    setSelectedModel(model);
    setSelectedSeries('all');
    setCurrentPage(1);
    updateUrlWithFilters({ model, series: 'all' });
  };

  const clearDeviceSelection = () => {
    setSelectedPart('all');
    setSelectedBrand('all');
    setSelectedModel('all');
    setSelectedSeries('all');
    setCurrentPage(1);
    updateUrlWithFilters({ part: 'all', brand: 'all', model: 'all', series: 'all' });
  };

  // Sync when URL query parameter changes (popstate or direct URL visit)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const syncFromUrl = () => {
        const params = new URLSearchParams(window.location.search);
        const urlCat = params.get('category');
        const urlPart = params.get('part');
        const pathBrand = brandFromPath(window.location.pathname);
        const urlBrand = params.get('brand') || (pathBrand ? pathBrand === brandSlug(initialBrand) ? initialBrand : pathBrand.replace(/-/g, ' ') : null);
        const urlSeries = params.get('series');
        const urlType = params.get('type');
        const urlQuality = params.get('quality');
        const urlQ = params.get('q');
        const urlSort = params.get('sort');

        if (urlCat) {
          setSelectedCategory(urlCat);
        } else if (categorySlug) {
          setSelectedCategory(window.history.state?.category || categorySlug);
        }

        setSelectedPart(urlPart || 'all');
        setSelectedBrand(urlBrand || 'all');
        setSelectedModel(params.get('model') || 'all');
        setSelectedSeries(urlSeries || 'all');
        const types = urlType?.split(',').filter(type => type && isStorefrontProduct({ item_type: type })) || [];
        setSelectedTypeFilters(types.length ? types : ['all']);
        setSelectedQuality(urlQuality ? urlQuality.split(',').filter(Boolean) : []);
        setSearchVal(urlQ || '');
        setSortOrder(urlSort || 'popular');
      };

      syncFromUrl();

      const handlePopState = () => {
        syncFromUrl();
      };

      window.addEventListener('popstate', handlePopState);
      return () => window.removeEventListener('popstate', handlePopState);
    } else if (categorySlug) {
      setSelectedCategory(categorySlug);
    }
  }, [categorySlug, initialBrand, initialPart]);

  // Debounced search query sync to URL (replaces state so it doesn't pollute history)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (typeof window !== 'undefined') {
        const currentUrlQ = new URLSearchParams(window.location.search).get('q') || '';
        if (searchVal.trim() !== currentUrlQ.trim()) {
          updateUrlWithFilters({ q: searchVal }, true);
        }
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [searchVal, selectedCategory, selectedPart, selectedBrand, selectedSeries, selectedModel, selectedTypeFilters, selectedQuality, sortOrder]);

  // Fetch live products, dynamic categories & real service banners from backend
  useEffect(() => {
    let isMounted = true;
    if (!initialCatalog) setCatalogLoading(true);
    setCatalogError(false);
    const fetchData = async () => {
      try {
        const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

        // 1. Fetch dynamic categories (with their custom banners) from settings
        try {
          const sRes: any = await axios.get(`${API_URL}/settings`);
          if (isMounted && sRes.data?.shop_categories) {
            const parsed = typeof sRes.data.shop_categories === 'string'
              ? JSON.parse(sRes.data.shop_categories)
              : sRes.data.shop_categories;
            if (Array.isArray(parsed) && parsed.length > 0) {
              const merged = parsed.map((cat: any) => {
                const fallback = STORE_CATEGORIES.find(c => c.id === cat.id);
                return {
                  ...fallback,
                  ...cat,
                  banner_image: cat.banner_image || fallback?.banner_image || cat.image || '',
                  banner_title_tr: cat.banner_title_tr || fallback?.banner_title_tr || cat.name_tr || fallback?.title_tr || '',
                  banner_title_en: cat.banner_title_en || fallback?.banner_title_en || cat.name_en || fallback?.title_en || '',
                  banner_title_ar: cat.banner_title_ar || fallback?.banner_title_ar || cat.name_ar || fallback?.title_ar || '',
                  banner_desc_tr: cat.banner_desc_tr || fallback?.banner_desc_tr || '',
                  banner_desc_en: cat.banner_desc_en || fallback?.banner_desc_en || '',
                  banner_desc_ar: cat.banner_desc_ar || fallback?.banner_desc_ar || '',
                  banner_cta_tr: cat.banner_cta_tr || fallback?.banner_cta_tr || '',
                  banner_cta_en: cat.banner_cta_en || fallback?.banner_cta_en || '',
                  banner_cta_ar: cat.banner_cta_ar || fallback?.banner_cta_ar || '',
                  desc_ar: cat.desc_ar || fallback?.desc_ar || '',
                  desc_tr: cat.desc_tr || fallback?.desc_tr || '',
                  desc_en: cat.desc_en || fallback?.desc_en || '',
                  specs_ar: cat.specs_ar || (fallback as any)?.specs_ar || '',
                  specs_tr: cat.specs_tr || (fallback as any)?.specs_tr || '',
                  specs_en: cat.specs_en || (fallback as any)?.specs_en || '',
                };
              });
              setCategories(merged);
            }
          }
        } catch (e) {}

        const res = await axios.get(`${API_URL}/pricing/catalog`);
        if (isMounted) {
          if (Array.isArray(res.data) && res.data.length > 0) {
            const mapped = res.data.filter(isStorefrontProduct).map((item: any) => mapPricingProduct(item, locale));
            setLiveProducts(mapped);
          } else {
            // User deleted all templates or table is empty -> show empty!
            setLiveProducts([]);
          }
        }
      } catch (e) {
        if (isMounted && !initialCatalog) { setLiveProducts([]); setCatalogError(true); }
      } finally {
        if (isMounted) setCatalogLoading(false);
      }
    };
    fetchData();
    return () => { isMounted = false; };
  }, [locale, reloadKey]);

  // SINGLE SOURCE OF TRUTH: Only display actual products from database
  const allAvailableProducts = useMemo(() => {
    return liveProducts;
  }, [liveProducts]);

  const filterOptions = useMemo(() =>
    catalogFilterOptions(allAvailableProducts, selectedCategory, selectedPart, selectedBrand),
    [allAvailableProducts, selectedCategory, selectedPart, selectedBrand]);
  const contextualProducts = useMemo(() => allAvailableProducts.filter(item =>
    matchesCategory(item, selectedCategory) && matchesPart(item, selectedPart) &&
    matchesBrand(item, selectedBrand) && matchesModel(item, selectedModel)),
    [allAvailableProducts, selectedCategory, selectedPart, selectedBrand, selectedModel]);

  // Min & Max prices derived strictly from actual products in database
  const minAvailablePrice = useMemo(() => {
    if (allAvailableProducts.length === 0) return 0;
    return Math.floor(Math.min(...allAvailableProducts.map(p => convertPrice(p.price, undefined, p.currency))));
  }, [allAvailableProducts, convertPrice]);

  const maxAvailablePrice = useMemo(() => {
    if (allAvailableProducts.length === 0) return 75000;
    const highest = Math.max(...allAvailableProducts.map(p => convertPrice(p.price, undefined, p.currency)));
    const step = currentCurrency === 'USD' ? 10 : currentCurrency === 'SYP' ? 1000 : 100;
    return Math.ceil(highest / step) * step || step;
  }, [allAvailableProducts, convertPrice, currentCurrency]);

  // Sync price slider range when products load
  useEffect(() => {
    if (allAvailableProducts.length > 0) {
      setMinPrice(minAvailablePrice);
      setMaxPrice(maxAvailablePrice);
      setPriceSlider(maxAvailablePrice);
    }
  }, [minAvailablePrice, maxAvailablePrice, allAvailableProducts.length]);

  // Dynamic spare parts list strictly derived from actual products in database
  const dynamicPartsMenu = useMemo(() => {
    if (allAvailableProducts.length === 0) return [];

    const distinctParts = filterOptions.parts.map(option => option.id);

    if (distinctParts.length === 0) return [];

    const partsList = distinctParts.map(id => {
      const known = SPARE_PARTS_MENU.find(m => m.id.toLowerCase() === id.toLowerCase());
      return {
        id,
        label_tr: known?.label_tr || id,
        label_en: known?.label_en || id,
        label_ar: known?.label_ar || id,
      };
    });

    return [
      { id: 'all', label_tr: 'Tüm Parçalar & Ürünler', label_en: 'All Parts & Products', label_ar: 'كافة المنتجات والقطع' },
      ...partsList
    ];
  }, [allAvailableProducts, filterOptions.parts]);

  // Dynamic Quality filter options strictly derived from actual products in database
  const qualityOptions = useMemo(() => {
    if (contextualProducts.length === 0) return [];

    const distinctQualities = Array.from(
      new Set(contextualProducts.map(p => p.quality?.trim()).filter(Boolean))
    ) as string[];

    if (distinctQualities.length === 0) return [];

    const qualityLabels: Record<string, { tr: string; ar: string; en: string }> = {
      'Orijinal': { tr: 'Orijinal', ar: 'أصلي', en: 'Original' },
      'OEM': { tr: 'OEM (Yüksek Kalite)', ar: 'OEM (نخب أول عالي الجودة)', en: 'OEM (High Quality)' },
      'Muadil': { tr: 'Muadil', ar: 'معادل / متوافق', en: 'Compatible' },
      'Çıkma': { tr: 'Çıkma (Orijinal)', ar: 'مستعمل أصلي (مفكوك)', en: 'Original Used / Pull' }
    };

    return distinctQualities.map(q => ({
      id: q,
      label_tr: qualityLabels[q]?.tr || q,
      label_ar: qualityLabels[q]?.ar || q,
      label_en: qualityLabels[q]?.en || q
    }));
  }, [contextualProducts]);

  // Dynamic Color options strictly derived from actual products in database
  const colorOptions = useMemo(() => {
    if (contextualProducts.length === 0) return [];

    const distinctColors = Array.from(
      new Set(contextualProducts.map(p => p.color?.trim()).filter(Boolean))
    ) as string[];

    if (distinctColors.length === 0) return [];

    const colorLabels: Record<string, { tr: string; ar: string; en: string }> = {
      'Siyah': { tr: 'Siyah', ar: 'أسود', en: 'Black' },
      'Beyaz': { tr: 'Beyaz', ar: 'أبيض', en: 'White' },
      'Mavi': { tr: 'Mavi', ar: 'أزرق', en: 'Blue' },
      'Pembe': { tr: 'Pembe', ar: 'وردي', en: 'Pink' },
      'Gri': { tr: 'Gri', ar: 'رمادي', en: 'Gray' },
      'Kırmızı': { tr: 'Kırmızı', ar: 'أحمر', en: 'Red' },
      'Yeşil': { tr: 'Yeşil', ar: 'أخضر', en: 'Green' },
      'Altın': { tr: 'Altın', ar: 'ذهبي', en: 'Gold' },
      'Gümüş': { tr: 'Gümüş', ar: 'فضي', en: 'Silver' },
      'Diğer': { tr: 'Diğer Renkler', ar: 'ألوان أخرى', en: 'Other Colors' }
    };

    return distinctColors.map(c => ({
      id: c,
      label_tr: colorLabels[c]?.tr || c,
      label_ar: colorLabels[c]?.ar || c,
      label_en: colorLabels[c]?.en || c
    }));
  }, [contextualProducts]);

  // Dynamic Type filter options strictly derived from actual products in database
  const dynamicTypeOptions = useMemo(() => {
    if (allAvailableProducts.length === 0) return [];

    const distinctTypes = new Set<string>();
    contextualProducts.forEach(p => {
      if (p.item_type && p.item_type.trim()) distinctTypes.add(p.item_type.trim());
    });
    // Preserve old bookmarked type filters, while part selection lives above.
    selectedTypeFilters.filter(type => type !== 'all' && isStorefrontProduct({ item_type: type })).forEach(type => distinctTypes.add(type));

    if (distinctTypes.size === 0) return [];

    const fallbackLabels: Record<string, { tr: string; ar: string; en: string }> = {
      cihaz: { tr: 'Cihaz', ar: 'أجهزة', en: 'Devices' },
      yedek_parca: { tr: 'Yedek Parça', ar: 'قطع غيار', en: 'Spare Parts' },
      aksesuar: { tr: 'Aksesuar ve Kılıf', ar: 'إكسسوارات وكفرات', en: 'Accessories' },
      ekran: { tr: 'Ekran', ar: 'شاشات', en: 'Screen' },
      batarya: { tr: 'Batarya', ar: 'بطاريات', en: 'Battery' },
      kamera: { tr: 'Kamera', ar: 'كاميرات', en: 'Camera' },
      sarj_soketi: { tr: 'Şarj Soketi', ar: 'منافذ الشحن', en: 'Charging Port' },
      arka_kapak: { tr: 'Arka Kapak', ar: 'أغطية خلفية', en: 'Back Cover' },
      hoparlor: { tr: 'Hoparlör', ar: 'سماعات خارجية', en: 'Speaker' },
      mikrofon: { tr: 'Mikrofon', ar: 'ميكروفون', en: 'Microphone' },
      yan_tuslar: { tr: 'Yan Tuşlar', ar: 'أزرار جانبية', en: 'Side Buttons' },
      flex: { tr: 'Flex Kablo', ar: 'فلاتات وكيابل', en: 'Flex Cable' },
      anakart: { tr: 'Anakart', ar: 'لوحة أم', en: 'Motherboard' },
      diger: { tr: 'Diğer', ar: 'أخرى', en: 'Other' }
    };

    return Array.from(distinctTypes).map(t => {
      const part = SPARE_PARTS_MENU.find(option => option.id.toLowerCase() === t.toLowerCase());
      return {
        id: t,
        label_tr: fallbackLabels[t.toLowerCase()]?.tr || part?.label_tr || t,
        label_ar: fallbackLabels[t.toLowerCase()]?.ar || part?.label_ar || t,
        label_en: fallbackLabels[t.toLowerCase()]?.en || part?.label_en || t,
      };
    });
  }, [allAvailableProducts, contextualProducts, selectedTypeFilters]);

  // Whether any sidebar filters are applicable
  const hasSidebarFilters = useMemo(() => {
    return allAvailableProducts.length > 0 && (
      filterOptions.parts.length > 0 ||
      filterOptions.brands.length > 0 ||
      dynamicTypeOptions.length > 0 || 
      qualityOptions.length > 0 || 
      colorOptions.length > 0 ||
      maxAvailablePrice > minAvailablePrice
    );
  }, [allAvailableProducts.length, filterOptions.parts.length, filterOptions.brands.length, dynamicTypeOptions.length, qualityOptions.length, colorOptions.length, maxAvailablePrice, minAvailablePrice]);

  const toggleTypeFilter = (id: string) => {
    setSelectedTypeFilters(prev => {
      let next: string[];
      if (prev.includes(id)) {
        const filtered = prev.filter(x => x !== id);
        next = filtered.length === 0 ? ['all'] : filtered;
      } else {
        const filtered = prev.filter(x => x !== 'all');
        next = [...filtered, id];
      }
      updateUrlWithFilters({ types: next });
      return next;
    });
  };

  const toggleQuality = (id: string) => {
    setSelectedQuality(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
      updateUrlWithFilters({ quality: next });
      return next;
    });
  };

  const toggleColor = (id: string) => {
    setSelectedColors(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const resetAllFilters = () => {
    setSelectedCategory('all');
    setSelectedPart('all');
    setSelectedBrand('all');
    setSelectedSeries('all');
    setSelectedModel('all');
    setSortOrder('popular');
    setSelectedTypeFilters(['all']);
    setSelectedQuality([]);
    setSelectedColors([]);
    setMinPrice(minAvailablePrice);
    setPriceSlider(maxAvailablePrice);
    setSearchVal('');
    setCurrentPage(1);
    updateUrlWithFilters({
      category: 'all',
      part: 'all',
      brand: 'all',
      series: 'all',
      model: 'all',
      types: ['all'],
      quality: [],
      q: '',
      sort: 'popular'
    });
  };

  // Main filtering logic
  const filteredProducts = useMemo(() => {
    return allAvailableProducts.filter((item) => {
      if (!matchesCategory(item, selectedCategory) || !matchesPart(item, selectedPart) ||
          !matchesBrand(item, selectedBrand) || !matchesModel(item, selectedModel)) return false;

      // 4. Series match
      if (selectedSeries !== 'all' && selectedSeries !== 'Tüm Modeller' && selectedSeries !== 'All Models' && selectedSeries !== 'كافة الموديلات') {
        const itemSeries = (item.series || '').toLowerCase();
        const itemModel = (item.model || '').toLowerCase();
        const itemTitle = (item.title_tr || '').toLowerCase();
        const sKey = selectedSeries.replace(/Serisi|Series|سلسلة/gi, '').trim().toLowerCase();
        if (!itemSeries.includes(sKey) && !itemModel.includes(sKey) && !itemTitle.includes(sKey)) {
          return false;
        }
      }

      // 5. Type filter checklist
      if (!selectedTypeFilters.includes('all')) {
        const matchesType = selectedTypeFilters.some((f) => {
          if (f === 'cihaz') return item.item_type === 'cihaz';
          if (f === 'yedek_parca') return item.item_type === 'yedek_parca';
          if (f === 'aksesuar') return item.item_type === 'aksesuar';
          if (item.part_type === f) return true;
          return false;
        });
        if (!matchesType) return false;
      }

      // 6. Quality checklist
      if (selectedQuality.length > 0) {
        const q = (item.quality || '').toLowerCase();
        const matchesQ = selectedQuality.some(sq => q.includes(sq.toLowerCase()));
        if (!matchesQ) return false;
      }

      // 7. Color checklist
      if (selectedColors.length > 0) {
        const c = ((item.color || '') + ' ' + item.title_tr + ' ' + item.specs_tr).toLowerCase();
        const matchesC = selectedColors.some(sc => c.includes(sc.toLowerCase()));
        if (!matchesC) return false;
      }

      // 8. Price slider
      const displayedPrice = convertPrice(item.price, undefined, item.currency);
      if (displayedPrice < minPrice || displayedPrice > priceSlider) {
        return false;
      }

      // 9. Search text
      if (searchVal.trim()) {
        const q = searchVal.toLowerCase().trim();
        const fullText = (
          (item.title_tr || '') + ' ' + 
          (item.title_ar || '') + ' ' + 
          (item.title_en || '') + ' ' + 
          (item.brand || '') + ' ' + 
          (item.model || '') + ' ' + 
          (item.catalog_search_text || '') + ' ' +
          (item.specs_tr || '') + ' ' + 
          (item.specs_ar || '') + ' ' + 
          (item.specs_en || '')
        ).toLowerCase();
        if (!fullText.includes(q)) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortOrder === 'price-asc') return convertPrice(a.price, undefined, a.currency) - convertPrice(b.price, undefined, b.currency);
      if (sortOrder === 'price-desc') return convertPrice(b.price, undefined, b.currency) - convertPrice(a.price, undefined, a.currency);
      if (sortOrder === 'newest') return Number(b.id.replace(/^db-/, '')) - Number(a.id.replace(/^db-/, ''));
      return (b.is_popular ? 1 : 0) - (a.is_popular ? 1 : 0);
    });
  }, [allAvailableProducts, selectedCategory, selectedPart, selectedBrand, selectedSeries, selectedModel, selectedTypeFilters, selectedQuality, selectedColors, minPrice, priceSlider, searchVal, sortOrder, convertPrice]);

  const activeCategoryObj = categories.find(c => c.id === selectedCategory) || STORE_CATEGORIES.find(c => c.id === selectedCategory);
  const activePartObj = dynamicPartsMenu.find(p => p.id === selectedPart);

  // Dynamic hero banner title & description
  const bannerTitle = useMemo(() => {
    if (selectedPart !== 'all' && activePartObj) {
      const partName = locale === 'ar' ? activePartObj.label_ar : locale === 'en' ? activePartObj.label_en : activePartObj.label_tr;
      const brandName = selectedBrand !== 'all' ? selectedBrand : '';
      return { main: brandName || (locale === 'ar' ? 'قطع غيار' : 'Yedek Parça'), highlight: partName };
    }
    if (selectedCategory !== 'all' && activeCategoryObj) {
      const catName = locale === 'ar' ? activeCategoryObj.title_ar : locale === 'en' ? activeCategoryObj.title_en : activeCategoryObj.title_tr;
      return { main: locale === 'ar' ? 'قسم' : 'Kategori', highlight: catName };
    }
    return { 
      main: locale === 'ar' ? 'المنتجات والأسعار' : locale === 'en' ? 'Products & Pricing' : 'Ürünler ve Parçalar', 
      highlight: locale === 'ar' ? 'الأصلية والمضمونة' : locale === 'en' ? 'Original & Guaranteed' : 'TR TECH' 
    };
  }, [selectedPart, activePartObj, selectedCategory, activeCategoryObj, selectedBrand, locale]);

  const bannerImage = useMemo(() => {
    if (selectedPart === 'ekran' || selectedPart === 'batarya') return '/images/spare-parts-screen.jpg';
    if (selectedCategory === 'laptop') return '/images/laptops-banner.jpg';
    if (selectedCategory === 'yedek_parca') return '/images/parts-banner.jpg';
    if (selectedCategory === 'telefon') return '/images/phones-category.jpg';
    return '/images/shop-hero.jpg';
  }, [selectedPart, selectedCategory]);

  // Pagination Calculations
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / itemsPerPage));
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredProducts.slice(start, start + itemsPerPage);
  }, [filteredProducts, currentPage, itemsPerPage]);
  const pageIds = paginatedProducts.map(product => product.id.replace(/^db-/, '')).join(',');

  useEffect(() => {
    setProductsError(false);
    if (!pageIds) {
      setPageProducts([]);
      setLoadedPageIds('');
      setProductsLoading(false);
      return;
    }
    let active = true;
    const controller = new AbortController();
    setProductsLoading(true);
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    const loadPage = async () => {
      try {
        const response = await fetch(API_URL + '/pricing/catalog/items?' + new URLSearchParams({ ids: pageIds }),
          { signal: controller.signal });
        if (!response.ok) throw new Error('Catalog request failed');
        const data = await response.json();
        if (!Array.isArray(data)) throw new Error('Invalid catalog response');
        if (data.length !== pageIds.split(',').length) throw new Error('Catalog changed; refresh the filter index');
        if (active) {
          setPageProducts(data.filter(isStorefrontProduct).map(item => mapPricingProduct(item, locale)));
          setLoadedPageIds(pageIds);
        }
      } catch {
        if (active) setProductsError(true);
      } finally {
        if (active) setProductsLoading(false);
      }
    };
    void loadPage();
    return () => { active = false; controller.abort(); };
  }, [pageIds, locale, reloadKey]);

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    setCurrentPage(newPage);
    productsGridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push('...');
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (currentPage < totalPages - 2) pages.push('...');
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div className="w-full min-h-screen bg-background text-foreground selection:bg-[#E11D48] selection:text-white pb-20 transition-colors">
      <div className="w-full mx-auto px-4 sm:px-6 lg:max-w-5xl xl:max-w-7xl 2xl:max-w-[1536px] py-6 space-y-6">
        {/* 2. TOP IN-PAGE SEARCH BAR */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <input
              type="text"
              value={searchVal}
              onChange={(e) => setSearchVal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  updateUrlWithFilters({ q: searchVal });
                }
              }}
              placeholder={
                locale === 'ar' 
                  ? 'ابحث عن منتج، موديل أو قطعة غيار... (مثال: شاشة آيفون 15، بطارية سامسونج S23)' 
                  : 'Ürün, model veya parça ara... (örnek: iPhone 15 ekran, Samsung batarya)'
              }
              className="w-full px-4 py-3 pl-11 rounded-md bg-card border border-border text-xs sm:text-sm font-bold text-foreground placeholder:text-muted-foreground focus:border-[#E11D48] outline-hidden shadow-xs transition-colors"
            />
            <Search size={18} className="absolute left-4 top-3.5 text-muted-foreground" />
            {searchVal && (
              <button
                onClick={() => {
                  setSearchVal('');
                  updateUrlWithFilters({ q: '' });
                }}
                className="absolute right-3.5 top-3.5 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <button
            onClick={() => updateUrlWithFilters({ q: searchVal })}
            className="w-full sm:w-auto px-7 py-3 rounded-md bg-[#E11D48] hover:bg-[#be123c] text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-red-500/20 transition-all active:scale-95"
          >
            <Search size={15} />
            <span>{locale === 'ar' ? 'بحث' : 'Ara'}</span>
          </button>
        </div>

        {/* 3. BREADCRUMBS */}
        <div className="flex items-center gap-2 text-[11px] font-black text-muted-foreground uppercase tracking-wider overflow-x-auto no-scrollbar py-1">
          <Link href="/" className="hover:text-foreground whitespace-nowrap">
            {locale === 'ar' ? 'الرئيسية' : locale === 'en' ? 'Home' : 'Ana Sayfa'}
          </Link>
          <ChevronRight size={12} className="rtl:rotate-180 shrink-0" />
          <Link href="/urunler" className="hover:text-foreground whitespace-nowrap">
            {locale === 'ar' ? 'المنتجات والأسعار' : locale === 'en' ? 'Products & Pricing' : 'Ürünler ve Fiyatlar'}
          </Link>
          {selectedCategory !== 'all' && (
            <>
              <ChevronRight size={12} className="rtl:rotate-180 shrink-0" />
              <span className="text-[#E11D48] whitespace-nowrap font-black">
                {locale === 'ar' ? (activeCategoryObj?.title_ar || activeCategoryObj?.title_tr) : locale === 'en' ? (activeCategoryObj?.title_en || activeCategoryObj?.title_tr) : activeCategoryObj?.title_tr}
              </span>
            </>
          )}
          {selectedPart !== 'all' && (
            <>
              <ChevronRight size={12} className="rtl:rotate-180 shrink-0" />
              <span className="text-foreground whitespace-nowrap">
                {locale === 'ar' ? (activePartObj?.label_ar || activePartObj?.label_tr) : locale === 'en' ? (activePartObj?.label_en || activePartObj?.label_tr) : activePartObj?.label_tr}
              </span>
            </>
          )}
          {selectedBrand !== 'all' && (
            <>
              <ChevronRight size={12} className="rtl:rotate-180 shrink-0" />
              <span className="text-foreground whitespace-nowrap">{selectedBrand}</span>
            </>
          )}
        </div>

        {/* 4. DYNAMIC CATEGORY HERO BANNER (Managed in Admin Panel with Categories) */}
        {categoryBanners.length > 0 && categoryBanners[currentBannerIdx] && (
          <div className="relative rounded-lg overflow-hidden border border-border bg-card shadow-lg">
            <div 
              onClick={() => handleBannerCtaClick(categoryBanners[currentBannerIdx]?.categoryId)}
              className="relative w-full cursor-pointer overflow-hidden group select-none"
            >
              {/* Clean, Full-Opacity Category Banner Image */}
              <img
                src={categoryBanners[currentBannerIdx]?.image}
                alt={categoryBanners[currentBannerIdx]?.title || 'Category Banner'}
                className="w-full h-auto min-h-[160px] sm:min-h-[220px] max-h-[380px] object-cover object-center group-hover:scale-[1.01] transition-transform duration-500 block"
              />

              {/* Banner Carousel Controls (Side Arrows + Dots) if multiple */}
              {categoryBanners.length > 1 && (
                <>
                  <div className="absolute top-1/2 -translate-y-1/2 left-3 z-20">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrentBannerIdx(prev => (prev === 0 ? categoryBanners.length - 1 : prev - 1));
                      }}
                      aria-label="Previous banner"
                      className="w-8 h-8 rounded-md bg-black/60 hover:bg-[#E11D48] text-white flex items-center justify-center border border-zinc-700/80 backdrop-blur-md transition-all cursor-pointer shadow-md"
                    >
                      <ChevronLeft size={16} />
                    </button>
                  </div>

                  <div className="absolute top-1/2 -translate-y-1/2 right-3 z-20">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrentBannerIdx(prev => (prev + 1) % categoryBanners.length);
                      }}
                      aria-label="Next banner"
                      className="w-8 h-8 rounded-md bg-black/60 hover:bg-[#E11D48] text-white flex items-center justify-center border border-zinc-700/80 backdrop-blur-md transition-all cursor-pointer shadow-md"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>

                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-black/40 px-2 py-1 rounded-full backdrop-blur-xs">
                    {categoryBanners.map((_, bIdx) => (
                      <button
                        key={bIdx}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCurrentBannerIdx(bIdx);
                        }}
                        aria-label={`Go to slide ${bIdx + 1}`}
                        className={cn(
                          "h-1.5 rounded-full transition-all cursor-pointer",
                          bIdx === currentBannerIdx ? "w-6 bg-[#E11D48]" : "w-1.5 bg-white/60 hover:bg-white"
                        )}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* 5. CATEGORY CARDS (ALWAYS AVAILABLE ON THE SAME PAGE WITH DEDICATED LINKS) */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <h2 className="text-sm sm:text-base font-black text-foreground uppercase tracking-tight flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#E11D48]" />
              <span>{locale === 'ar' ? 'الأقسام والمنتجات الرئيسية' : locale === 'en' ? 'Main Categories' : 'Kategoriler'}</span>
            </h2>

            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => handleCategorySelect('all')}
                className="text-xs font-black text-[#E11D48] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>{locale === 'ar' ? '✕ عرض كافة الأقسام' : locale === 'en' ? '✕ View All Categories' : '✕ Tüm Kategorileri Göster'}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3 sm:gap-4">
            {/* All Categories Card */}
            <a
              href={getLocalizedUrl('/urunler', locale)}
              onClick={(e) => {
                e.preventDefault();
                handleCategorySelect('all');
              }}
              className={cn(
                "group relative h-40 sm:h-44 rounded-xl border transition-all duration-300 cursor-pointer overflow-hidden flex flex-col justify-end p-3.5 shadow-xs hover:shadow-md",
                selectedCategory === 'all'
                  ? "border-[#E11D48] ring-2 ring-[#E11D48]/50 shadow-md shadow-red-500/20 scale-[1.02] bg-card"
                  : "border-border hover:border-[#E11D48]/60 bg-card/60"
              )}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-zinc-800 to-zinc-950 flex items-center justify-center">
                <Layers size={36} className={cn("transition-transform duration-300 group-hover:scale-110", selectedCategory === 'all' ? "text-[#E11D48]" : "text-zinc-500")} />
              </div>

              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none" />

              {selectedCategory === 'all' && (
                <div className="absolute top-2.5 left-2.5 rtl:left-auto rtl:right-2.5 z-10 px-2 py-0.5 rounded bg-[#E11D48] text-white text-[9px] font-black uppercase shadow-xs">
                  {locale === 'ar' ? 'الكل' : 'Tümü'}
                </div>
              )}

              <div className="relative z-10 space-y-0.5">
                <h3 className={cn("text-xs sm:text-sm font-black transition-colors leading-tight", selectedCategory === 'all' ? "text-[#E11D48]" : "text-white group-hover:text-[#E11D48]")}>
                  {locale === 'ar' ? 'كافة الأقسام' : locale === 'en' ? 'All Categories' : 'Tüm Kategoriler'}
                </h3>
                <p className="text-[10px] sm:text-[11px] text-zinc-300 font-bold leading-snug line-clamp-1">
                  {allAvailableProducts.length} {locale === 'ar' ? 'منتج متاح' : 'ürün'}
                </p>
              </div>
            </a>

            {/* Individual Category Cards */}
            {categories.map((cat) => {
              const isSelected = selectedCategory.toLowerCase() === cat.id.toLowerCase();
              const base = getLocalizedUrl('/urunler', locale);
              const catLink = `${base}?category=${cat.id}`;

              return (
                <a
                  key={cat.id}
                  href={catLink}
                  onClick={(e) => {
                    e.preventDefault();
                    handleCategorySelect(cat.id);
                  }}
                  className={cn(
                    "group relative h-40 sm:h-44 rounded-xl border transition-all duration-300 cursor-pointer overflow-hidden flex flex-col justify-end p-3.5 shadow-xs hover:shadow-md",
                    isSelected
                      ? "border-[#E11D48] ring-2 ring-[#E11D48]/50 shadow-md shadow-red-500/20 scale-[1.02]"
                      : "border-border hover:border-[#E11D48]/60 hover:scale-[1.02]"
                  )}
                >
                  {/* Category Image - Fills 100% of the Box */}
                  <img
                    src={cat.image}
                    alt={cat.title_tr}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />

                  {/* Dark Gradient Overlay for Maximum Readability */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none" />

                  {/* Active Badge if Selected */}
                  {isSelected ? (
                    <div className="absolute top-2.5 left-2.5 rtl:left-auto rtl:right-2.5 z-10 px-2 py-0.5 rounded bg-[#E11D48] text-white text-[9px] font-black uppercase shadow-xs flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      <span>{locale === 'ar' ? 'محدد' : 'Seçili'}</span>
                    </div>
                  ) : (
                    <div className="absolute top-2.5 right-2.5 z-10 w-7 h-7 rounded-full flex items-center justify-center shadow-md transition-all bg-black/50 backdrop-blur-xs text-white border border-white/20 group-hover:bg-[#E11D48] group-hover:border-[#E11D48] group-hover:scale-110">
                      <ArrowRight size={13} className="rtl:rotate-180" />
                    </div>
                  )}

                  {/* Text Info Overlay at Bottom */}
                  <div className="relative z-10 space-y-0.5">
                    <h3 className={cn("text-xs sm:text-sm font-black transition-colors leading-tight drop-shadow-sm", isSelected ? "text-[#E11D48]" : "text-white group-hover:text-[#E11D48]")}>
                      {locale === 'ar' ? cat.title_ar : locale === 'en' ? cat.title_en : cat.title_tr}
                    </h3>
                    <p className="text-[10px] sm:text-[11px] text-zinc-300 font-bold leading-snug line-clamp-1 drop-shadow-xs">
                      {locale === 'ar' ? cat.desc_ar : locale === 'en' ? cat.desc_en : cat.desc_tr}
                    </p>
                  </div>
                </a>
              );
            })}
          </div>

          {/* Active Category Status Bar if a specific category is selected */}
          {selectedCategory !== 'all' && (
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-[#E11D48]/30 bg-card/90 shadow-xs mt-3">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#E11D48] animate-pulse" />
                <span className="text-xs sm:text-sm font-black text-foreground">
                  {locale === 'ar' 
                    ? `تصفح منتجات قسم: ${activeCategoryObj?.title_ar || activeCategoryObj?.title_tr || selectedCategory}` 
                    : locale === 'en' 
                      ? `Browsing category: ${activeCategoryObj?.title_en || activeCategoryObj?.title_tr || selectedCategory}` 
                      : `Kategori Ürünleri: ${activeCategoryObj?.title_tr || selectedCategory}`}
                </span>
                <span className="text-[11px] font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                  {filteredProducts.length} {locale === 'ar' ? 'منتج' : 'ürün'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleCategorySelect('all')}
                className="text-xs font-black text-[#E11D48] hover:text-[#be123c] px-3 py-1 rounded-md bg-[#E11D48]/10 hover:bg-[#E11D48]/20 transition-all cursor-pointer flex items-center gap-1.5 self-end sm:self-auto"
              >
                <span>✕</span>
                <span>{locale === 'ar' ? 'إلغاء التحديد وعرض الكل' : locale === 'en' ? 'Clear & View All' : 'Filtreyi Kaldır'}</span>
              </button>
            </div>
          )}

          {/* Active Category Description & Rich Specifications */}
          {selectedCategory !== 'all' && activeCategoryObj && (() => {
            const catDesc = locale === 'ar' 
              ? (activeCategoryObj.desc_ar || activeCategoryObj.desc_tr) 
              : locale === 'en' 
                ? (activeCategoryObj.desc_en || activeCategoryObj.desc_tr) 
                : activeCategoryObj.desc_tr;
            const catSpecs = locale === 'ar' 
              ? ((activeCategoryObj as any).specs_ar || (activeCategoryObj as any).specs_tr) 
              : locale === 'en' 
                ? ((activeCategoryObj as any).specs_en || (activeCategoryObj as any).specs_tr) 
                : (activeCategoryObj as any).specs_tr;

            if (!catDesc && !catSpecs) return null;

            return (
              <div className="p-4 sm:p-5 rounded-xl border border-border bg-card/80 shadow-xs space-y-3.5 mt-2">
                {catDesc && (
                  <div className="space-y-1">
                    <h4 className="text-xs font-black uppercase text-foreground flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#E11D48]" />
                      <span>{locale === 'ar' ? 'عن هذا القسم' : locale === 'en' ? 'About this Category' : 'Bu Kategori Hakkında'}</span>
                    </h4>
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed font-medium">
                      {catDesc}
                    </p>
                  </div>
                )}

                {catSpecs && (
                  <div className="space-y-1.5 pt-1">
                    <h4 className="text-xs font-black uppercase text-foreground flex items-center gap-2">
                      <Wrench size={13} className="text-[#E11D48]" />
                      <span>{locale === 'ar' ? 'المواصفات والمعايير الفنية للقسم' : locale === 'en' ? 'Category Specifications' : 'Kategori Teknik Özellikleri'}</span>
                    </h4>
                    <div className="overflow-x-auto p-4 rounded-xl bg-muted/15 border border-border/60">
                      <div 
                        className="specs-html-content text-xs sm:text-sm"
                        dangerouslySetInnerHTML={{ __html: catSpecs }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* MOBILE TOGGLE FOR SIDEBAR FILTERS */}
        {hasSidebarFilters && (
          <div className="lg:hidden flex items-center justify-between p-3 rounded-md bg-card border border-border">
            <button
              onClick={() => setIsMobileFiltersOpen(!isMobileFiltersOpen)}
              className="flex items-center gap-2 text-xs font-black text-white bg-[#E11D48] hover:bg-[#be123c] px-4 py-2.5 rounded-md cursor-pointer shadow-md shadow-red-500/20"
            >
              <SlidersHorizontal size={14} />
              <span>{isMobileFiltersOpen ? (locale === 'ar' ? 'إخفاء الفلاتر' : 'Filtreleri Gizle') : (locale === 'ar' ? 'عرض الفلاتر' : 'Filtreleri Göster')}</span>
              {(selectedBrand !== 'all' || selectedPart !== 'all' || selectedModel !== 'all' || selectedQuality.length > 0 || selectedColors.length > 0) && (
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              )}
            </button>

            <span className="text-xs font-black text-muted-foreground">
              {filteredProducts.length} {locale === 'ar' ? 'منتج متاح' : 'ürün listelendi'}
            </span>
          </div>
        )}

        {/* 6. MAIN TWO-COLUMN SPLIT: LEFT SIDEBAR FILTERS & RIGHT PRODUCT GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* ======================================================== */}
          {/* THE LEFT SIDEBAR FILTERS (Only when filters are available) */}
          {/* ======================================================== */}
          {hasSidebarFilters && (
            <div className={cn(
              "lg:col-span-3 space-y-5",
              isMobileFiltersOpen ? "block" : "hidden lg:block"
            )}>
              <CatalogFilters
                locale={locale} part={selectedPart} brand={selectedBrand} model={selectedModel}
                parts={filterOptions.parts.map(option => {
                  const part = SPARE_PARTS_MENU.find(item => item.id.toLowerCase() === option.id.toLowerCase());
                  return { ...option, label: (locale === 'ar' ? part?.label_ar : locale === 'en' ? part?.label_en : part?.label_tr) || option.label };
                })}
                brands={filterOptions.brands} models={filterOptions.models}
                brandHref={brand => catalogUrl(locale, new URLSearchParams({ ...(selectedCategory !== 'all' ? { category: selectedCategory } : {}), ...(selectedPart !== 'all' ? { part: selectedPart } : {}), brand }))}
                onPart={handlePartSelect} onBrand={handleBrandSelect} onModel={handleModelSelect}
                onClear={clearDeviceSelection} loading={catalogLoading}
              />

              {/* Block 3: Filtrele (Quality, Types, Colors, Price Range Slider) */}
              {(qualityOptions.length > 0 || dynamicTypeOptions.length > 0 || colorOptions.length > 0 || maxAvailablePrice > minAvailablePrice) && (
                <div className="p-4 rounded-lg bg-card border border-border space-y-4 shadow-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-border">
                    <h3 className="text-xs font-black text-foreground uppercase tracking-wider flex items-center gap-1.5">
                      <SlidersHorizontal size={14} className="text-[#E11D48]" />
                      <span>{locale === 'ar' ? 'تصفية إضافية' : 'Filtrele'}</span>
                    </h3>
                    <button
                      onClick={() => {
                        setSelectedQuality([]);
                        setSelectedColors([]);
                        setSelectedTypeFilters(['all']);
                        setMinPrice(minAvailablePrice);
                        setPriceSlider(maxAvailablePrice);
                        updateUrlWithFilters({ quality: [], types: ['all'] });
                      }}
                      className="text-[10px] font-bold text-muted-foreground hover:text-foreground flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw size={10} />
                      <span>{locale === 'ar' ? 'إعادة ضبط' : 'Temizle'}</span>
                    </button>
                  </div>

                  {/* 3.1 Product Quality Checkboxes */}
                  {qualityOptions.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-[11px] font-black text-muted-foreground block uppercase">
                        {locale === 'ar' ? 'درجة الجودة' : 'Ürün Kalitesi'}
                      </span>
                      <div className="space-y-1.5">
                        {qualityOptions.map((q) => {
                          const isChecked = selectedQuality.includes(q.id);
                          return (
                            <label
                              key={q.id}
                              className="flex items-center gap-2 text-xs font-bold text-foreground/80 hover:text-foreground cursor-pointer select-none"
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleQuality(q.id)}
                                className="w-3.5 h-3.5 rounded bg-background border-border text-[#E11D48] accent-[#E11D48] cursor-pointer"
                              />
                              <span>{locale === 'ar' ? q.label_ar : locale === 'en' ? q.label_en : q.label_tr}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 3.2 Item Type Checkboxes */}
                  {dynamicTypeOptions.length > 0 && (
                    <div className="space-y-2 pt-3 border-t border-border">
                      <span className="text-[11px] font-black text-muted-foreground block uppercase">
                        {locale === 'ar' ? 'نوع المعروض' : 'Kategori / Tür'}
                      </span>
                      <div className="space-y-1.5">
                        {dynamicTypeOptions.slice(0, showAllTypes ? undefined : 6).map((t) => {
                          const isChecked = selectedTypeFilters.includes(t.id);
                          return (
                            <label
                              key={t.id}
                              className="flex items-center gap-2 text-xs font-bold text-foreground/80 hover:text-foreground cursor-pointer select-none"
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleTypeFilter(t.id)}
                                className="w-3.5 h-3.5 rounded bg-background border-border text-[#E11D48] accent-[#E11D48] cursor-pointer"
                              />
                              <span>{locale === 'ar' ? t.label_ar : locale === 'en' ? t.label_en : t.label_tr}</span>
                            </label>
                          );
                        })}
                      </div>
                      {dynamicTypeOptions.length > 6 && (
                        <button
                          type="button"
                          onClick={() => setShowAllTypes(!showAllTypes)}
                          className="w-full mt-2 pt-2 border-t border-border flex items-center justify-center gap-1.5 text-xs font-black text-muted-foreground hover:text-[#E11D48] transition-colors cursor-pointer"
                        >
                          <span>{showAllTypes ? (locale === 'ar' ? 'عرض أقل' : 'Daha Az Göster') : (locale === 'ar' ? `عرض المزيد (+${dynamicTypeOptions.length - 6})` : `Daha Fazla Göster (+${dynamicTypeOptions.length - 6})`)}</span>
                          <ChevronDown size={14} className={cn("transition-transform duration-200", showAllTypes && "rotate-180")} />
                        </button>
                      )}
                    </div>
                  )}

                  {/* 3.3 Color Checkboxes */}
                  {colorOptions.length > 0 && (
                    <div className="space-y-2 pt-3 border-t border-border">
                      <span className="text-[11px] font-black text-muted-foreground block uppercase">
                        {locale === 'ar' ? 'اللون' : 'Renk'}
                      </span>
                      <div className="space-y-1.5">
                        {colorOptions.map((c) => {
                          const isChecked = selectedColors.includes(c.id);
                          return (
                            <label
                              key={c.id}
                              className="flex items-center gap-2 text-xs font-bold text-foreground/80 hover:text-foreground cursor-pointer select-none"
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleColor(c.id)}
                                className="w-3.5 h-3.5 rounded bg-background border-border text-[#E11D48] accent-[#E11D48] cursor-pointer"
                              />
                              <span>{locale === 'ar' ? c.label_ar : locale === 'en' ? c.label_en : c.label_tr}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 3.4 Price Range Filter & Slider */}
                  {maxAvailablePrice > minAvailablePrice && (
                    <div className="space-y-2.5 pt-3 border-t border-border">
                      <div className="flex justify-between items-baseline text-[11px] font-black">
                        <span className="text-muted-foreground uppercase">
                          {locale === 'ar' ? 'نطاق السعر' : 'Fiyat Aralığı'}
                        </span>
                        <span className="text-[#E11D48] font-bold">{formatPrice(priceSlider, undefined, undefined, currentCurrency)}</span>
                      </div>

                      {/* Min & Max Inputs */}
                      <div className="flex items-center gap-2 text-xs">
                        <div className="flex-1 bg-background border border-border rounded-lg px-2.5 py-1.5 flex items-center">
                          <span className="text-muted-foreground text-[10px] mr-1">Min</span>
                          <input
                            type="number"
                            value={minPrice}
                            onChange={(e) => setMinPrice(Number(e.target.value))}
                            className="w-full bg-transparent text-foreground font-bold outline-hidden text-xs"
                          />
                          <span className="text-muted-foreground text-[10px]">{currencySymbol}</span>
                        </div>
                        <span className="text-muted-foreground">-</span>
                        <div className="flex-1 bg-background border border-border rounded-lg px-2.5 py-1.5 flex items-center">
                          <span className="text-muted-foreground text-[10px] mr-1">Max</span>
                          <input
                            type="number"
                            value={priceSlider}
                            onChange={(e) => setPriceSlider(Number(e.target.value))}
                            className="w-full bg-transparent text-foreground font-bold outline-hidden text-xs"
                          />
                          <span className="text-muted-foreground text-[10px]">{currencySymbol}</span>
                        </div>
                      </div>

                      <input
                        type="range"
                        min={minAvailablePrice}
                        max={maxAvailablePrice}
                        step={currentCurrency === 'USD' ? 1 : currentCurrency === 'SYP' ? 1000 : 10}
                        value={priceSlider}
                        onChange={(e) => setPriceSlider(Number(e.target.value))}
                        className="w-full accent-[#E11D48] cursor-pointer"
                      />

                      <button
                        onClick={() => {}}
                        className="w-full py-2.5 rounded-md bg-[#E11D48] hover:bg-[#be123c] text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-md shadow-red-500/20 cursor-pointer active:scale-95"
                      >
                        <Filter size={13} />
                        <span>{locale === 'ar' ? 'تطبيق الفلترة' : 'Filtrele'}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* THE RIGHT PRODUCT GRID AREA                              */}
          {/* ======================================================== */}
          <div ref={productsGridRef} className={cn("space-y-5", hasSidebarFilters ? "lg:col-span-9" : "lg:col-span-12")}>
            {/* Header: Products Count & Sort & Grid/List view */}
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h2 className="text-base sm:text-lg font-black text-foreground uppercase tracking-tight">
                  {locale === 'ar' ? 'المنتجات المعروضة' : 'Ürünler'}{' '}
                  <span className="text-muted-foreground text-sm font-bold">({filteredProducts.length})</span>
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <select
                    value={sortOrder}
                    onChange={(e) => {
                      const newSort = e.target.value;
                      setSortOrder(newSort);
                      updateUrlWithFilters({ sort: newSort });
                    }}
                    className="px-3 py-1.5 rounded-md bg-card border border-border text-xs font-bold text-foreground outline-hidden focus:border-[#E11D48] cursor-pointer"
                  >
                    <option value="popular">{locale === 'ar' ? 'الأكثر طلباً' : 'En Popüler'}</option>
                    <option value="price-asc">{locale === 'ar' ? 'السعر: الأقل' : 'Fiyat: Artan'}</option>
                    <option value="price-desc">{locale === 'ar' ? 'السعر: الأعلى' : 'Fiyat: Azalan'}</option>
                    <option value="newest">{locale === 'ar' ? 'الأحدث' : 'En Yeniler'}</option>
                  </select>
                </div>

                {/* Grid / List view toggle */}
                <div className="flex items-center gap-1 bg-card border border-border p-1 rounded-md">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={cn(
                      "p-1.5 rounded-lg transition-colors cursor-pointer",
                      viewMode === 'grid' ? "bg-[#E11D48] text-white" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Grid size={14} />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={cn(
                      "p-1.5 rounded-lg transition-colors cursor-pointer",
                      viewMode === 'list' ? "bg-[#E11D48] text-white" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <List size={14} />
                  </button>
                </div>
              </div>
            </div>

            {/* Product Cards Grid */}
            {catalogError || productsError ? (
              <div role="alert" className="rounded-lg border border-border bg-card p-10 text-center">
                <p className="text-sm font-bold">{locale === 'ar' ? 'تعذر تحميل المنتجات. حاول مرة أخرى.' : locale === 'en' ? 'Could not load products. Please try again.' : 'Ürünler yüklenemedi. Lütfen tekrar deneyin.'}</p>
                <button type="button" onClick={() => setReloadKey(value => value + 1)} className="mt-4 rounded-lg bg-[#E11D48] px-5 py-2.5 text-xs font-bold text-white">
                  {locale === 'ar' ? 'إعادة المحاولة' : locale === 'en' ? 'Try again' : 'Tekrar dene'}
                </button>
              </div>
            ) : catalogLoading || productsLoading || (pageIds && loadedPageIds !== pageIds) ? (
              <div role="status" aria-live="polite" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                <span className="sr-only">{locale === 'ar' ? 'جاري تحميل المنتجات' : locale === 'en' ? 'Loading products' : 'Ürünler yükleniyor'}</span>
                {Array.from({ length: Math.min(itemsPerPage, 8) }, (_, index) => <div key={index} className="animate-pulse rounded-lg border border-border bg-card p-4"><div className="aspect-square rounded-lg bg-muted" /><div className="mt-4 h-4 rounded bg-muted" /><div className="mt-2 h-4 w-2/3 rounded bg-muted" /></div>)}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="p-16 text-center rounded-lg bg-card border border-border space-y-4">
                <ShoppingBag size={42} className="mx-auto text-muted-foreground" />
                <h3 className="text-base font-black text-foreground">
                  {allAvailableProducts.length === 0
                    ? (locale === 'ar' ? 'لا توجد منتجات متوفرة حالياً' : locale === 'en' ? 'No products currently available.' : 'Şu anda listelenen ürün bulunmuyor.')
                    : (locale === 'ar' ? 'لا توجد منتجات مطابقة لهذا البحث أو الفلتر' : locale === 'en' ? 'No products match this filter or search.' : 'Bu filtrelere uygun ürün bulunamadı.')}
                </h3>
                <p className="text-xs text-muted-foreground font-bold max-w-sm mx-auto">
                  {allAvailableProducts.length === 0
                    ? (locale === 'ar' ? 'يرجى التواصل معنا مباشرة للاستفسار والطلب.' : locale === 'en' ? 'Please contact us directly for inquiries and orders.' : 'Bilgi ve sipariş için lütfen bizimle doğrudan iletişime geçin.')
                    : (locale === 'ar' ? 'جرّب إعادة ضبط الفلاتر أو استخدام كلمات بحث مختلفة.' : locale === 'en' ? 'Try resetting filters or using different keywords.' : 'Filtreleri sıfırlayarak tüm ürünleri görüntüleyebilirsiniz.')}
                </p>
                {allAvailableProducts.length === 0 ? (
                  <a
                    href="https://wa.me/905067006677"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-md bg-[#25D366] hover:bg-[#20ba5a] text-white text-xs font-black cursor-pointer shadow-md shadow-emerald-500/20 transition-colors"
                  >
                    {locale === 'ar' ? 'تواصل معنا عبر واتساب' : locale === 'en' ? 'Contact us via WhatsApp' : 'WhatsApp ile İletişime Geçin'}
                  </a>
                ) : (
                  <button
                    onClick={resetAllFilters}
                    className="px-6 py-2.5 rounded-md bg-[#E11D48] hover:bg-[#be123c] text-white text-xs font-black cursor-pointer shadow-md shadow-red-500/20"
                  >
                    {locale === 'ar' ? 'إعادة ضبط كافة الفلاتر' : 'Tüm Filtreleri Sıfırla'}
                  </button>
                )}
              </div>
            ) : (
              <div className={cn(
                "grid gap-4",
                viewMode === 'grid'
                  ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                  : "grid-cols-1"
              )}>
                {pageProducts.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    viewMode={viewMode}
                  />
                ))}
              </div>
            )}

            {/* Pagination Controls */}
            {filteredProducts.length > 0 && totalPages > 1 && (
              <div className="pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4">
                {/* Showing Range Info */}
                <div className="text-xs font-bold text-muted-foreground">
                  {locale === 'ar' ? (
                    <span>
                      عرض <span className="text-foreground font-black">{((currentPage - 1) * itemsPerPage) + 1}</span> - <span className="text-foreground font-black">{Math.min(currentPage * itemsPerPage, filteredProducts.length)}</span> من أصل <span className="text-[#E11D48] font-black">{filteredProducts.length}</span> منتج
                    </span>
                  ) : locale === 'en' ? (
                    <span>
                      Showing <span className="text-foreground font-black">{((currentPage - 1) * itemsPerPage) + 1}</span> - <span className="text-foreground font-black">{Math.min(currentPage * itemsPerPage, filteredProducts.length)}</span> of <span className="text-[#E11D48] font-black">{filteredProducts.length}</span> products
                    </span>
                  ) : (
                    <span>
                      <span className="text-[#E11D48] font-black">{filteredProducts.length}</span> üründen <span className="text-foreground font-black">{((currentPage - 1) * itemsPerPage) + 1}</span> - <span className="text-foreground font-black">{Math.min(currentPage * itemsPerPage, filteredProducts.length)}</span> arası gösteriliyor
                    </span>
                  )}
                </div>

                {/* Page Navigation Buttons */}
                <div className="flex items-center gap-1.5">
                  {/* Prev Button */}
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className={cn(
                      "px-3 py-2 rounded-md text-xs font-black transition-all flex items-center gap-1 border",
                      currentPage === 1
                        ? "border-border text-muted-foreground/40 cursor-not-allowed bg-muted/20"
                        : "border-border text-foreground hover:border-[#E11D48] bg-card cursor-pointer active:scale-95"
                    )}
                  >
                    <ChevronLeft size={14} className="rtl:rotate-180" />
                    <span className="hidden sm:inline">{locale === 'ar' ? 'السابق' : locale === 'en' ? 'Prev' : 'Önceki'}</span>
                  </button>

                  {/* Page Numbers */}
                  {getPageNumbers().map((pNum, idx) => {
                    if (pNum === '...') {
                      return (
                        <span key={`dots-${idx}`} className="px-2 py-1 text-xs text-muted-foreground font-bold select-none">
                          ...
                        </span>
                      );
                    }
                    const isCurrent = currentPage === pNum;
                    return (
                      <button
                        key={`page-${pNum}`}
                        onClick={() => handlePageChange(pNum as number)}
                        className={cn(
                          "w-9 h-9 rounded-md text-xs font-black transition-all cursor-pointer border flex items-center justify-center",
                          isCurrent
                            ? "bg-[#E11D48] text-white border-[#E11D48] shadow-md scale-105"
                            : "bg-card border-border text-muted-foreground hover:text-foreground hover:border-[#E11D48]/50"
                        )}
                      >
                        {pNum}
                      </button>
                    );
                  })}

                  {/* Next Button */}
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className={cn(
                      "px-3 py-2 rounded-md text-xs font-black transition-all flex items-center gap-1 border",
                      currentPage === totalPages
                        ? "border-border text-muted-foreground/40 cursor-not-allowed bg-muted/20"
                        : "border-border text-foreground hover:border-[#E11D48] bg-card cursor-pointer active:scale-95"
                    )}
                  >
                    <span className="hidden sm:inline">{locale === 'ar' ? 'التالي' : locale === 'en' ? 'Next' : 'Sonraki'}</span>
                    <ChevronRight size={14} className="rtl:rotate-180" />
                  </button>
                </div>

                {/* Items Per Page Selector */}
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="hidden md:inline">{locale === 'ar' ? 'لكل صفحة:' : 'Sayfa Başı:'}</span>
                  <select
                    value={itemsPerPage}
                    onChange={(e) => {
                      setItemsPerPage(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="px-2.5 py-1.5 rounded-md bg-card border border-border text-xs font-bold text-foreground outline-hidden focus:border-[#E11D48] cursor-pointer"
                  >
                    <option value={12}>12</option>
                    <option value={16}>16</option>
                    <option value={24}>24</option>
                    <option value={32}>32</option>
                    <option value={48}>48</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
