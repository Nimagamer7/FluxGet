import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  FileArchive,
  FileAudio,
  FileBox,
  FileCode2,
  FileImage,
  FileText,
  FileVideo,
  Globe,
  Languages,
  Layers,
  Moon,
  PauseCircle,
  Plus,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import type { ActiveWorkspaceTab, AppLanguage, FileCategory, StatusFilter } from '../types';
import type { Translations } from '../i18n/translations';
import type { DownloadStats } from '../utils/downloadHelpers';

interface SidebarProps {
  stats: DownloadStats;
  activeTab: ActiveWorkspaceTab;
  statusFilter: StatusFilter;
  categoryFilter: FileCategory | 'all';
  language: AppLanguage;
  t: Translations;
  theme: 'light' | 'dark';
  scheduleEnabled: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectTab: (tab: ActiveWorkspaceTab) => void;
  onSelectStatus: (status: StatusFilter) => void;
  onSelectCategory: (category: FileCategory | 'all') => void;
  onOpenAddModal: () => void;
  onOpenTranslator: () => void;
  onOpenScheduler: () => void;
  onOpenSettings: () => void;
  onChangeLanguage: (lang: AppLanguage) => void;
  onToggleTheme: () => void;
}

const STATUS_ITEMS: Array<{ id: StatusFilter; icon: typeof Layers }> = [
  { id: 'all', icon: Layers },
  { id: 'downloading', icon: Download },
  { id: 'paused', icon: PauseCircle },
  { id: 'queued', icon: Clock },
  { id: 'completed', icon: CheckCircle2 },
  { id: 'failed', icon: AlertCircle },
];

const CATEGORY_ITEMS: Array<{ id: FileCategory; icon: typeof FileVideo }> = [
  { id: 'video', icon: FileVideo },
  { id: 'audio', icon: FileAudio },
  { id: 'document', icon: FileText },
  { id: 'archive', icon: FileArchive },
  { id: 'software', icon: FileCode2 },
  { id: 'image', icon: FileImage },
  { id: 'other', icon: FileBox },
];

export function Sidebar({
  stats,
  activeTab,
  statusFilter,
  categoryFilter,
  language,
  t,
  theme,
  scheduleEnabled,
  mobileOpen,
  onCloseMobile,
  onSelectTab,
  onSelectStatus,
  onSelectCategory,
  onOpenAddModal,
  onOpenTranslator,
  onOpenScheduler,
  onOpenSettings,
  onChangeLanguage,
  onToggleTheme,
}: SidebarProps) {
  const getStatusCount = (id: StatusFilter): number => {
    switch (id) {
      case 'all':
        return stats.total;
      case 'downloading':
        return stats.active;
      case 'paused':
        return stats.paused;
      case 'queued':
        return stats.queued;
      case 'completed':
        return stats.completed;
      case 'failed':
        return stats.failed;
    }
  };

  const getStatusLabel = (id: StatusFilter): string =>
    id === 'all' ? t.allDownloadsLabel : t.statusLabels[id];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-e border-slate-200 dark:border-slate-800">
      {/* Brand header */}
      <div className="flex items-center justify-between px-5 h-16 shrink-0 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-teal-700 dark:bg-teal-600 flex items-center justify-center text-white shrink-0">
            <svg viewBox="0 0 24 24" className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 4v11" />
              <path d="m7.5 11.5 4.5 4.5 4.5-4.5" />
              <path d="M5 19.5h14" />
            </svg>
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
            {t.appName}
          </span>
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label={t.closeMenu}
          className="lg:hidden p-2 -me-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary Action + Quick Browser Tab */}
      <div className="px-4 pt-4 pb-2 shrink-0 space-y-2">
        <button
          type="button"
          onClick={() => {
            onOpenAddModal();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 whitespace-nowrap"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.newDownload}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onSelectTab('browser');
            onCloseMobile();
          }}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm border transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'browser'
              ? 'bg-teal-50 border-teal-200 text-teal-800 font-semibold dark:bg-teal-950/60 dark:border-teal-800 dark:text-teal-300'
              : 'border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <Globe
              className={`w-4 h-4 shrink-0 ${
                activeTab === 'browser'
                  ? 'text-teal-700 dark:text-teal-400'
                  : 'text-slate-400 dark:text-slate-500'
              }`}
              aria-hidden="true"
            />
            <span>{t.browserTitle}</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenTranslator();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:border-teal-400/70 transition-colors cursor-pointer whitespace-nowrap"
        >
          <span className="flex items-center gap-2.5">
            <Languages className="w-4 h-4 shrink-0 text-teal-600 dark:text-teal-400" aria-hidden="true" />
            <span>{t.translatorSidebarBtn}</span>
          </span>
        </button>
      </div>

      {/* Navigation Filters */}
      <nav className="flex-1 overflow-y-auto px-3 py-1.5 space-y-2.5" aria-label={t.filtersNavLabel}>
        <div>
          <h2 className="px-3 mb-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {t.statusesHeading}
          </h2>
          <ul className="space-y-0.5">
            {STATUS_ITEMS.map(({ id, icon: Icon }) => {
              const isActive = activeTab === 'downloads' && statusFilter === id && categoryFilter === 'all';
              const count = getStatusCount(id);
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTab('downloads');
                      onSelectStatus(id);
                      onSelectCategory('all');
                      onCloseMobile();
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-teal-50 text-teal-800 font-semibold dark:bg-teal-950/60 dark:text-teal-300'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive
                            ? 'text-teal-700 dark:text-teal-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{getStatusLabel(id)}</span>
                    </span>
                    <span
                      dir="ltr"
                      className={`text-xs font-mono tabular-nums shrink-0 ${
                        isActive
                          ? 'text-teal-700 dark:text-teal-300'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80">
          <h2 className="px-3 mb-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {t.categoriesHeading}
          </h2>
          <ul className="space-y-0.5">
            {CATEGORY_ITEMS.map(({ id, icon: Icon }) => {
              const isActive = activeTab === 'downloads' && categoryFilter === id;
              const count = stats.byCategory[id];
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTab('downloads');
                      onSelectStatus('all');
                      onSelectCategory(isActive ? 'all' : id);
                      onCloseMobile();
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-slate-100 text-slate-900 font-semibold dark:bg-slate-800 dark:text-slate-100'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive
                            ? 'text-teal-700 dark:text-teal-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{t.categoryLabels[id]}</span>
                    </span>
                    <span
                      dir="ltr"
                      className="text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500 shrink-0"
                    >
                      {count}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Bottom Utility Actions */}
      <div className="px-3 py-2.5 border-t border-slate-100 dark:border-slate-800/80 space-y-1 shrink-0">
        {/* Quick Language Switcher */}
        <div className="flex items-center justify-between gap-2 px-3 py-1">
          <span className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.languageLabel}</span>
          </span>
          <div
            className="flex items-center p-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            role="group"
            aria-label={t.languageLabel}
          >
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              aria-pressed={language === 'en'}
              className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                language === 'en'
                  ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('fa')}
              aria-pressed={language === 'fa'}
              className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                language === 'fa'
                  ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
              style={{ fontFamily: '"Vazirmatn", system-ui, sans-serif' }}
            >
              فارسی
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onOpenScheduler();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-[13px] text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
        >
          <span className="flex items-center gap-2.5">
            <CalendarClock
              className={`w-4 h-4 shrink-0 ${
                scheduleEnabled
                  ? 'text-teal-600 dark:text-teal-400'
                  : 'text-slate-400 dark:text-slate-500'
              }`}
              aria-hidden="true"
            />
            <span>{t.schedulerBtn}</span>
          </span>
          {scheduleEnabled && (
            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-teal-100 text-teal-800 dark:bg-teal-950/80 dark:text-teal-300">
              {t.schedulerActiveBadge}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            onCloseMobile();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[13px] text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Settings className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" aria-hidden="true" />
          <span>{t.settings}</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? t.switchToLight : t.switchToDark}
          className="w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-[13px] text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
        >
          <span className="flex items-center gap-2.5">
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
            )}
            <span>{theme === 'dark' ? t.lightMode : t.darkMode}</span>
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <button
            type="button"
            aria-label={t.closeBackdrop}
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
          />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
