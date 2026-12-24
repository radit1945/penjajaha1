import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Instagram } from 'lucide-react';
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

export default function App() {
  const store = useLeaderboardStore();
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromLocation().route);

  // Sync initial ?cat= query param if someone opens /klasemen?cat=... directly
  useEffect(() => {
    const { catParam } = parseRouteFromLocation();
    if (catParam && store.categories.some((c) => c.id === catParam)) {
      store.setActiveCategoryId(catParam);
    }
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Support browser Back / Forward buttons natively
  useEffect(() => {
    const onPopState = () => {
      const parsed = parseRouteFromLocation();
      setRoute(parsed.route);
      if (parsed.catParam && store.categories.some((c) => c.id === parsed.catParam)) {
        store.setActiveCategoryId(parsed.catParam);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [store]);

  // Keep page title clean per route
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
      <>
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
          onExitToPublic={() => navigate('home')}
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
          onUpdateCircle={store.updateCircleProfile}
          onUpdateCredentials={store.updateAdminCredentials}
          onImportJson={store.importAppData}
          onResetAll={store.resetAllData}
        />
        <Toast toast={store.toast} />
      </>
    );
  }

  const activePublicView: PublicView = route;
  const circleIgUrl = getInstagramUrl(store.circle.instagram);
  const circleIgHandle = formatInstagramHandle(store.circle.instagram);

  return (
    <div className="surface-paper flex min-h-screen flex-col text-[#181816]">
      <Header
        circleName={store.circle.name}
        logoUrl={store.circle.logoUrl}
        activeView={activePublicView}
        onChangeView={(view) =>
          view === 'leaderboard'
            ? handleGoToLeaderboard()
            : navigate(view)
        }
        memberCount={store.members.length}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 sm:px-8 sm:pt-10 md:pb-16">
        <AnimatePresence mode="wait">
          {activePublicView === 'home' && (
            <motion.div
              key="view-home"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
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
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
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
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <LeaderboardView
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

      {/* Clean Minimal Editorial Footer with official IG + discrete Admin link */}
      <footer className="border-t border-[#E4E4DE] bg-[#F4F4F0] pb-20 md:pb-0">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-[#7A7A73] sm:flex-row sm:px-8">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            {store.circle.logoUrl && (
              <img
                src={store.circle.logoUrl}
                alt={store.circle.name}
                className="h-7 w-7 object-contain mix-blend-multiply"
              />
            )}
            <span className="font-display font-bold text-[#181816]">{store.circle.name}</span>
            <span>
              — {store.circle.school} · {store.circle.established}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            {circleIgUrl && (
              <a
                href={circleIgUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono-label inline-flex items-center gap-1 text-[11px] font-medium text-[#181816] underline decoration-[#C8C8C0] underline-offset-4 transition hover:decoration-[#181816]"
              >
                <Instagram className="h-3.5 w-3.5" />
                {circleIgHandle}
              </a>
            )}
            <span className="font-mono-label text-[11px]">
              {store.members.length} Warga · {store.gallery.length} Slide
            </span>
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="font-mono-label text-[11px] underline decoration-[#C8C8C0] underline-offset-4 transition hover:text-[#181816] hover:decoration-[#181816]"
            >
              Admin
            </button>
          </div>
        </div>
      </footer>

      <Toast toast={store.toast} />
    </div>
  );
}
