import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { DEMO_LIBRARY } from '../lib/demoLibrary';
import { customItem } from '../lib/videoLibrary';
import { DemoLibraryContext } from './demoLibraryContext';

export default function DemoLibraryProvider({ children }) {
  const [hidden, setHidden] = useState(() => new Set());
  const [custom, setCustom] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    api('/settings', { signal: controller.signal }).then((settings) => {
      setHidden(new Set(settings.hiddenDemoKeys || []));
      setCustom(Array.isArray(settings.customDemos) ? settings.customDemos : []);
    }).catch((failure) => { if (failure.name !== 'AbortError') setError(failure.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  const value = useMemo(() => {
    const customItems = custom.map(customItem);
    async function save(patch) {
      const settings = await api('/settings', { method: 'PATCH', body: patch });
      setHidden(new Set(settings.hiddenDemoKeys || []));
      setCustom(Array.isArray(settings.customDemos) ? settings.customDemos : []);
    }
    return {
      loading, error, hidden, custom: customItems,
      /** Vídeos disponíveis para escolher: os do site que não foram removidos + os links próprios. */
      available: [...customItems, ...DEMO_LIBRARY.filter((item) => !hidden.has(item.key))],
      byUrl: (url) => customItems.find((item) => item.url === url) || null,
      setHiddenKey: (key, isHidden) => {
        const next = new Set(hidden);
        if (isHidden) next.add(key); else next.delete(key);
        return save({ hiddenDemoKeys: [...next] });
      },
      addCustom: (demo) => save({ customDemos: [...custom, demo] }),
      updateCustom: (id, changes) => save({ customDemos: custom.map((item) => item.id === id ? { ...item, ...changes } : item) }),
      removeCustom: (id) => save({ customDemos: custom.filter((item) => item.id !== id) }),
    };
  }, [hidden, custom, loading, error]);
  return <DemoLibraryContext.Provider value={value}>{children}</DemoLibraryContext.Provider>;
}
