'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft, ChevronDown, Home, Languages } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { translateInterfaceText } from '@/utils/interfaceTranslations';

const translatedTextNodes = new WeakMap<Text, string>();
const translatedAttributes = new WeakMap<Element, Record<string, string>>();
const translatableAttributes = ['placeholder', 'title', 'aria-label'];
const skippedTags = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'INPUT', 'CODE', 'PRE']);

const shouldSkipElement = (element: Element | null) => {
  if (!element) return true;
  if (element.closest('[data-no-translate]')) return true;
  if (skippedTags.has(element.tagName)) return true;
  return false;
};

const translateElementAttributes = (element: Element, language: 'zh' | 'en') => {
  if (element.closest('[data-no-translate]')) return;

  let originals = translatedAttributes.get(element);
  if (!originals) {
    originals = {};
    translatedAttributes.set(element, originals);
  }

  translatableAttributes.forEach(attribute => {
    const currentValue = element.getAttribute(attribute);
    if (!currentValue) return;

    const storedOriginal = originals[attribute];
    const translatedVariants = storedOriginal
      ? [translateInterfaceText(storedOriginal, 'zh'), translateInterfaceText(storedOriginal, 'en')]
      : [];
    const original =
      storedOriginal && currentValue !== storedOriginal && !translatedVariants.includes(currentValue)
        ? currentValue
        : storedOriginal ?? currentValue;

    originals[attribute] = original;
    const nextValue = translateInterfaceText(original, language);
    if (currentValue !== nextValue) {
      element.setAttribute(attribute, nextValue);
    }
  });
};

const translateNode = (node: Node, language: 'zh' | 'en') => {
  if (node.nodeType === Node.TEXT_NODE) {
    const textNode = node as Text;
    const parent = textNode.parentElement;
    if (shouldSkipElement(parent)) return;

    const storedOriginal = translatedTextNodes.get(textNode);
    const currentValue = textNode.data;
    const translatedVariants = storedOriginal
      ? [translateInterfaceText(storedOriginal, 'zh'), translateInterfaceText(storedOriginal, 'en')]
      : [];
    const original =
      storedOriginal && currentValue !== storedOriginal && !translatedVariants.includes(currentValue)
        ? currentValue
        : storedOriginal ?? currentValue;

    translatedTextNodes.set(textNode, original);
    const nextValue = translateInterfaceText(original, language);

    if (textNode.data !== nextValue) {
      textNode.data = nextValue;
    }
    return;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return;

  const element = node as Element;
  if (element.closest('[data-no-translate]')) return;
  translateElementAttributes(element, language);

  element.childNodes.forEach(child => translateNode(child, language));
};

const useInterfaceTranslator = () => {
  const { language } = useLanguage();
  const pathname = usePathname();

  useEffect(() => {
    let animationFrame = 0;

    const runTranslation = () => {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = window.requestAnimationFrame(() => {
        translateNode(document.body, language);
      });
    };

    runTranslation();
    const observer = new MutationObserver(runTranslation);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: translatableAttributes
    });

    return () => {
      window.cancelAnimationFrame(animationFrame);
      observer.disconnect();
    };
  }, [language, pathname]);
};

const getFallbackPath = (pathname: string) => {
  if (pathname === '/') return '';
  if (pathname === '/login' || pathname === '/signup') return '/';
  if (pathname === '/dashboard') return '/';
  if (pathname === '/profile') return '/dashboard';
  if (pathname === '/ielts/reading-guide') return '/dashboard';
  if (pathname === '/ielts/listening-breakdown') return '/dashboard';

  const reviewMatch = pathname.match(/^\/(reading|listening|writing)\/([^/]+)\/([^/]+)\/review$/);
  if (reviewMatch) return `/${reviewMatch[1]}/${reviewMatch[2]}/${reviewMatch[3]}`;

  const practiceMatch = pathname.match(/^\/(reading|listening|writing|speaking)\/([^/]+)\/([^/]+)$/);
  if (practiceMatch) return '/dashboard';

  return '/';
};

export const AppShellControls = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { language, setLanguage } = useLanguage();
  const [hasBrowserHistory, setHasBrowserHistory] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(true);

  useInterfaceTranslator();

  useEffect(() => {
    setHasBrowserHistory(window.history.length > 1);
  }, [pathname]);

  const fallbackPath = useMemo(() => getFallbackPath(pathname), [pathname]);
  const backDisabled = !fallbackPath && !hasBrowserHistory;
  const backLabel = language === 'zh' ? '返回' : 'Back';
  const homeLabel = language === 'zh' ? '首页' : 'Home';
  const collapseLabel = language === 'zh' ? '收起工具栏' : 'Collapse toolbar';
  const expandLabel = language === 'zh' ? '展开工具栏' : 'Expand toolbar';
  const toolbarToggleLabel = controlsOpen ? collapseLabel : expandLabel;
  const chineseLabel = language === 'zh' ? '中文' : 'Chinese';
  const englishLabel = language === 'zh' ? '英文' : 'English';

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
      return;
    }

    if (fallbackPath) {
      router.push(fallbackPath);
    }
  };

  return (
    <div
      data-no-translate
      className="fixed bottom-5 right-5 z-[80] flex flex-col items-end text-slate-900 print:hidden"
    >
      <div className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 bg-white/95 p-1.5 backdrop-blur-xl">
        <button
          type="button"
          onClick={() => setControlsOpen(current => !current)}
          aria-label={toolbarToggleLabel}
          title={toolbarToggleLabel}
          className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-950 text-white transition hover:bg-slate-800"
        >
          {controlsOpen ? <ChevronDown className="h-4 w-4" /> : <Languages className="h-4 w-4" />}
        </button>

        {controlsOpen ? (
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={handleBack}
              disabled={backDisabled}
              aria-label={backLabel}
              title={backLabel}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-slate-300 hover:bg-white disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => router.push('/')}
              aria-label={homeLabel}
              title={homeLabel}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-slate-300 hover:bg-white"
            >
              <Home className="h-4 w-4" />
            </button>

            <div className="my-1 h-px w-7 bg-slate-200" />

            <button
              type="button"
              onClick={() => setLanguage('zh')}
              aria-label={chineseLabel}
              title={chineseLabel}
              className={`h-9 w-10 rounded-lg text-xs font-semibold transition ${
                language === 'zh'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              中
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              aria-label={englishLabel}
              title={englishLabel}
              className={`h-9 w-10 rounded-lg text-xs font-semibold transition ${
                language === 'en'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              EN
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
};
