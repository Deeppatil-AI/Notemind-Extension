export function isCapturableUrl(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export interface CapturableTabInfo {
  id: number;
  title: string;
  url: string;
  active: boolean;
  audible: boolean;
  lastAccessed: number;
}

function toCapturableTabInfo(tab: Browser.tabs.Tab): CapturableTabInfo | null {
  if (!tab.id || !isCapturableUrl(tab.url)) return null;
  return {
    id: tab.id,
    title: tab.title || 'Untitled tab',
    url: tab.url ?? '',
    active: Boolean(tab.active),
    audible: Boolean(tab.audible),
    lastAccessed: tab.lastAccessed ?? 0,
  };
}

export async function listCapturableTabs(): Promise<CapturableTabInfo[]> {
  const currentWindow = await browser.windows.getCurrent();
  const tabs = await browser.tabs.query({ windowId: currentWindow.id });

  return tabs
    .map(toCapturableTabInfo)
    .filter((tab): tab is CapturableTabInfo => tab !== null)
    .sort((a, b) => {
      if (a.audible !== b.audible) return a.audible ? -1 : 1;
      if (a.active !== b.active) return a.active ? -1 : 1;
      return b.lastAccessed - a.lastAccessed;
    });
}

export function pickDefaultTabId(
  tabs: CapturableTabInfo[],
  preferredTabId?: number | null,
): number | null {
  if (tabs.length === 0) return null;
  if (preferredTabId && tabs.some((tab) => tab.id === preferredTabId)) {
    return preferredTabId;
  }
  return tabs[0]?.id ?? null;
}

export async function getCapturableTab(preferredTabId?: number | null): Promise<{
  tab: Browser.tabs.Tab;
  autoSelected: boolean;
}> {
  const currentWindow = await browser.windows.getCurrent();
  const tabs = await browser.tabs.query({ windowId: currentWindow.id });
  const capturable = tabs.filter((tab) => tab.id && isCapturableUrl(tab.url));

  if (capturable.length === 0) {
    const activeTab = tabs.find((tab) => tab.active);
    if (activeTab?.url?.startsWith('chrome://')) {
      throw new Error(
        'Cannot record Chrome pages (like chrome://extensions). Open YouTube or a meeting tab in this window.',
      );
    }
    throw new Error(
      'No recordable tab found. Open a website with audio (YouTube, Google Meet, Zoom) in this window.',
    );
  }

  if (preferredTabId) {
    const preferred = capturable.find((tab) => tab.id === preferredTabId);
    if (preferred?.id) {
      return { tab: preferred, autoSelected: !preferred.active };
    }
  }

  const sorted = capturable.sort((a, b) => {
    if (Boolean(a.audible) !== Boolean(b.audible)) return a.audible ? -1 : 1;
    if (Boolean(a.active) !== Boolean(b.active)) return a.active ? -1 : 1;
    return (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0);
  });

  const best = sorted[0];
  if (!best?.id) {
    throw new Error('No recordable tab found.');
  }

  return { tab: best, autoSelected: !best.active };
}
