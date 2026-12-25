import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { ArrowUpRight, Instagram } from 'lucide-react';
import type { PublicView } from './types';
import { useLeaderboardStore } from './hooks/useLeaderboardStore';
import { formatInstagramHandle, getInstagramUrl } from './utils/social';
import { Header } from './components/Header';
import { CircleHome } from './components/CircleHome';
import { WargaView } from './components/WargaView';
import { LeaderboardView } from './components/LeaderboardView';
import { AdminPage } from './components/AdminPage';
import { Toast } from './components/Toast';

type AppRoute = PublicView | 'admin';

function parseRouteFromLocation(): { route: AppRoute; catParam: string | null } {
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  const params = new URLSearchParams(window.location.search);
  const catParam = params.get('cat');

  if (path === '/admin') return { route: 'admin', catParam: null };
  if (path === '/warga') return { route: 'warga', catParam: null };
  if (path === '/klasemen') return { route: 'leaderboard', catParam };
  return { route: 'home', catParam: null };
}

function routeToPath(route: AppRoute, categoryId?: string): string {
  if (route === 'admin') return '/admin';
  if (route === 'warga') return '/warga';
  if (route === 'leaderboard') {
    return categoryId ? `/klasemen?cat=${encodeURIComponent(categoryId)}` : '/klasemen';
  }
  return '/';
}

const INTRO_SESSION_KEY = 'penjajaha1_intro_seen_v2';

export default function App() {
  const store = useLeaderboardStore();
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromLocation().route);
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const initialRoute = parseRouteFromLocation().route;
    if (initialRoute === 'admin') return false;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
    try {
      return !window.sessionStorage.getItem(INTRO_SESSION_KEY);
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!showIntro) return;
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }
    const timer = window.setTimeout(() => setShowIntro(false), 780);
    return () => window.clearTimeout(timer);
  }, [showIntro]);

  useEffect(() => {
    const { catParam } = parseRouteFromLocation();
    if (catParam && store.categories.some((c) => c.id === catParam)) {
      store.setActiveCategoryId(catParam);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { categories, setActiveCategoryId } = store;

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseRouteFromLocation();
      setRoute(parsed.route);
      if (parsed.catParam && categories.some((c) => c.id === parsed.catParam)) {
        setActiveCategoryId(parsed.catParam);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [categories, setActiveCategoryId]);

  useEffect(() => {
    const base = store.circle.name || 'penjajaha1';
    if (route === 'admin') document.title = `Admin — ${base}`;
    else if (route === 'warga') document.title = `Warga — ${base}`;
    else if (route === 'leaderboard') document.title = `Klasemen Resmi — ${base}`;
    else document.title = `${base} — ${store.circle.school} · ${store.circle.established}`;
  }, [route, store.circle.name, store.circle.school, store.circle.established]);

  const navigate = useCallback((nextRoute: AppRoute, categoryId?: string) => {
    const nextPath = routeToPath(nextRoute, categoryId);
    const currentFull = window.location.pathname + window.location.search;
    if (currentFull !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleGoToLeaderboard = useCallback(
    (categoryId?: string) => {
      const targetCat = categoryId ?? store.activeCategoryId;
      if (categoryId) {
        store.setActiveCategoryId(categoryId);
      }
      navigate('leaderboard', targetCat);
    },
    [navigate, store]
  );

  const handleSelectCategory = useCallback(
    (categoryId: string) => {
      store.setActiveCategoryId(categoryId);
      if (route === 'leaderboard') {
        const nextPath = routeToPath('leaderboard', categoryId);
        window.history.replaceState({}, '', nextPath);
      }
    },
    [route, store]
  );

  if (route === 'admin') {
    return (
      <MotionConfig reducedMotion="user">
        <AdminPage
          appData={store.data}
          circle={store.circle}
          gallery={store.gallery}
          members={store.members}
          categories={store.categories}
          archives={store.archives}
          scores={store.data.scores}
          adminEmail={store.data.adminEmail}
          adminPassword={store.data.adminPassword}
          storageBytes={store.storageBytes}
          isSyncing={store.isSyncing}
          onExitToPublic={() => navigate('home')}
          onRefreshCloud={() => store.refreshFromCloud(false)}
          onEnsureCloudSeeded={store.ensureCloudSeeded}
          onUploadPreparedMedia={store.uploadPreparedMedia}
          onSaveCategoryScores={store.saveCategoryScores}
          onArchiveCategory={store.archiveCategorySnapshot}
          onDeleteArchive={store.deleteArchiveEdition}
          onAddGallerySlide={store.addGallerySlide}
          onUpdateGallerySlide={store.updateGallerySlide}
          onDeleteGallerySlide={store.deleteGallerySlide}
          onMoveGallerySlide={store.moveGallerySlide}
          onAddMember={store.addMember}
          onUpdateMember={store.updateMember}
          onDeleteMember={store.deleteMember}
          onAddCategory={store.addCategory}
          onUpdateCategory={store.updateCategory}
          onDeleteCategory={store.deleteCategory}
          onMoveCategory={store.moveCategory}
          onReorderCategories={store.reorderCategories}
          onUpdateCircle={store.updateCircleProfile}
          onUpdateCredentials={store.updateAdminCredentials}
          onImportJson={store.importAppData}
          onResetAll={store.resetAllData}
        />
        <Toast toast={store.toast} />
      </MotionConfig>
    );
  }

  const activePublicView: PublicView = route;
  const circleIgUrl = getInstagramUrl(store.circle.instagram);
  const circleIgHandle = formatInstagramHandle(store.circle.instagram);

  return (
    <MotionConfig reducedMotion="user">
      <div className="surface-print flex min-h-screen flex-col text-[#193326]">
        {/* Brief once-per-session editorial print intro (~0.78s) */}
        <AnimatePresence>
          {showIntro && (
            <motion.div
              key="session-intro"
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#193326]"
              aria-hidden="true"
            >
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col items-center gap-2.5"
              >
                {store.circle.logoUrl && (
                  <img
                    src={store.circle.logoUrl}
                    alt=""
                    className="h-16 w-16 object-contain sm:h-20 sm:w-20"
                  />
                )}
                <span className="font-display text-xl font-extrabold tracking-[-0.03em] text-[#FAF4E6]">
                  {store.circle.name || 'penjajaha1'}
                </span>
                <span className="font-mono-label text-[10px] font-semibold tracking-[0.24em] text-[#C6923A] uppercase">
                  {store.circle.established || 'EST. 2022'}
                </span>
                <div className="mt-1.5 h-[3px] w-32 overflow-hidden rounded-full bg-[#2C523E]">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full w-full origin-left bg-[#C6923A]"
                  />
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <Header
          circleName={store.circle.name}
          logoUrl={store.circle.logoUrl}
          activeView={activePublicView}
          onChangeView={(view) =>
            view === 'leaderboard' ? handleGoToLeaderboard() : navigate(view)
          }
          memberCount={store.members.length}
        />

        <main className="w-full flex-1">
          <AnimatePresence mode="wait">
            {activePublicView === 'home' && (
              <motion.div
                key="view-home"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
              >
                <CircleHome
                  circle={store.circle}
                  gallery={store.gallery}
                  members={store.members}
                  categories={store.categories}
                  memberTitles={store.memberTitles}
                  getRankedMembers={store.getRankedMembers}
                  onGoToLeaderboard={handleGoToLeaderboard}
                  onGoToWarga={() => navigate('warga')}
                />
              </motion.div>
            )}

            {activePublicView === 'warga' && (
              <motion.div
                key="view-warga"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                <WargaView
                  circle={store.circle}
                  members={store.members}
                  categories={store.categories}
                  memberTitles={store.memberTitles}
                  getRankedMembers={store.getRankedMembers}
                  onGoToLeaderboard={handleGoToLeaderboard}
                />
              </motion.div>
            )}

            {activePublicView === 'leaderboard' && (
              <motion.div
                key="view-leaderboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                <LeaderboardView
                  circle={store.circle}
                  categories={store.categories}
                  activeCategoryId={store.activeCategoryId}
                  activeCategory={store.activeCategory}
                  rankedMembers={store.rankedMembers}
                  archives={store.archives}
                  onSelectCategory={handleSelectCategory}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Deep Forest Editorial Print Footer */}
        <footer className="border-t-2 border-[#10241A] bg-[#193326] pb-24 text-[#FAF4E6] md:pb-0">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs sm:flex-row sm:px-8">
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:justify-start">
              {store.circle.logoUrl && (
                <img
                  src={store.circle.logoUrl}
                  alt={store.circle.name}
                  className="h-8 w-8 object-contain"
                />
              )}
              <span className="font-display text-sm font-extrabold tracking-tight text-[#FAF4E6]">
                {store.circle.name}
              </span>
              <span className="text-[#C7D6CD]">
                — {store.circle.school} · {store.circle.established}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4">
              {circleIgUrl && (
                <a
                  href={circleIgUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono-label inline-flex items-center gap-1.5 border-b-2 border-dotted border-[#C6923A] pb-0.5 text-[11px] font-semibold text-[#FAF4E6] transition hover:border-solid hover:text-[#C6923A]"
                >
                  <Instagram className="h-3.5 w-3.5 text-[#C6923A]" />
                  <span>{circleIgHandle}</span>
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              )}
              <span className="font-mono-label text-[11px] text-[#9CB8A8]">
                {store.members.length} Warga · {store.gallery.length} Momen
              </span>
            </div>
          </div>
        </footer>

        <Toast toast={store.toast} />
      </div>
    </MotionConfig>
  );
}
