import { Suspense, useMemo } from 'react';
import { graphql, RelayEnvironmentProvider, useLazyLoadQuery } from 'react-relay';
import { BrowserRouter, Route, Routes, useLocation, useParams } from 'react-router';
import { currentUserName, SIGNED_OUT_PATH } from './auth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { Dialogs } from './components/Dialogs';
import { Toaster } from './components/Toaster';
import { Spinner } from './components/ui';
import { MeContext } from './lib/me';
import { AppPage } from './pages/AppPage';
import { AppsPage } from './pages/AppsPage';
import { AlertsPage } from './pages/alerts/AlertsPage';
import { ChangesPage } from './pages/changes/ChangesPage';
import { NodePage } from './pages/infra/NodePage';
import { NodesPage } from './pages/infra/NodesPage';
import { ProxmoxPage } from './pages/infra/ProxmoxPage';
import { StoragePage } from './pages/infra/StoragePage';
import { UnraidPage } from './pages/infra/UnraidPage';
import { SignedOutPage } from './pages/SignedOutPage';
import { AiPage } from './pages/ai/AiPage';
import { FlagPage } from './pages/flags/FlagPage';
import { EdgePage } from './pages/edge/EdgePage';
import { GraphPage } from './pages/graph/GraphPage';
import { JanitorPage } from './pages/janitor/JanitorPage';
import { PackagePage } from './pages/registry/PackagePage';
import { RegistryPage } from './pages/registry/RegistryPage';
import { FlagsPage } from './pages/flags/FlagsPage';
import { PagesPage } from './pages/docs/PagesPage';
import { ReleasesPage } from './pages/releases/ReleasesPage';
import { isTaskRef } from './pages/tasks/task';
import type { PopupState } from './pages/tasks/parts';
import { TaskModal } from './pages/tasks/TaskModal';
import { TaskPage } from './pages/tasks/TaskPage';
import { TasksPage } from './pages/tasks/TasksPage';
import { IpPage } from './pages/waf/IpPage';
import { WafPage } from './pages/waf/WafPage';
import { environment } from './relay';
import type { AppMeQuery } from './__generated__/AppMeQuery.graphql';

function Me({ children }: { children: React.ReactNode }) {
  const { me } = useLazyLoadQuery<AppMeQuery>(
    graphql`
      query AppMeQuery {
        me {
          username
          scopes
        }
      }
    `,
    {},
  );
  const value = useMemo(
    () => ({ username: me?.username ?? currentUserName(), scopes: new Set(me?.scopes ?? []) }),
    [me],
  );
  return <MeContext value={value}>{children}</MeContext>;
}

// each address gets its own report rather than reusing the last one's state
function WafIpRoute() {
  const { pathname } = useLocation();
  return <IpPage key={pathname} />;
}

function PackageRoute() {
  const { pathname } = useLocation();
  return <PackagePage key={pathname} />;
}

function TasksRoute() {
  const { key } = useParams();
  if (key && isTaskRef(key)) {
    return <TaskPage key={key} taskRef={key.toLowerCase()} />;
  }
  return <TasksPage key={key ?? ''} board={key} />;
}

function FlagRoute() {
  const { pathname } = useLocation();
  return <FlagPage key={pathname} />;
}

// a page's error or loading state belongs to its section, so moving to another clears it; tabs within an app keep theirs
function Pages() {
  const location = useLocation();
  const background = (location.state as PopupState | null)?.background;
  const { pathname } = background ?? location;
  const section =
    pathname.startsWith('/apps/') || pathname.startsWith('/pages/')
      ? pathname.split('/').slice(0, 3).join('/')
      : pathname;
  return (
    <>
      <ErrorBoundary key={section}>
        <Suspense fallback={<Spinner />}>
          <Routes location={background ?? location}>
            <Route path="/" element={<AppsPage />} />
            <Route path="/apps/:name/:tab?" element={<AppPage />} />
            <Route path="/alerts" element={<AlertsPage />} />
            <Route path="/changes" element={<ChangesPage />} />
            <Route path="/infra/nodes" element={<NodesPage />} />
            <Route path="/infra/nodes/:name" element={<NodePage />} />
            <Route path="/infra/storage" element={<StoragePage />} />
            <Route path="/infra/proxmox" element={<ProxmoxPage />} />
            <Route path="/infra/unraid" element={<UnraidPage />} />
            <Route path="/waf/ip/:addr" element={<WafIpRoute />} />
            <Route path="/ai/:tab?" element={<AiPage />} />
            <Route path="/janitor/:tab?" element={<JanitorPage />} />
            <Route path="/registry" element={<RegistryPage />} />
            <Route path="/registry/-/:tab" element={<RegistryPage />} />
            <Route path="/registry/:name" element={<PackageRoute />} />
            <Route path="/flags" element={<FlagsPage />} />
            <Route path="/flags/-/:tab" element={<FlagsPage />} />
            <Route path="/flags/:key" element={<FlagRoute />} />
            <Route path="/tasks/:key?" element={<TasksRoute />} />
            <Route path="/pages/:space?/:slug?/:view?" element={<PagesPage />} />
            <Route path="/releases/:id?" element={<ReleasesPage />} />
            <Route path="/waf/:tab?" element={<WafPage />} />
            <Route path="/graph/:tab?" element={<GraphPage />} />
            <Route path="/edge/:tab?" element={<EdgePage />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
      {background ? (
        <Routes>
          <Route path="/tasks/:key" element={<TaskModal />} />
        </Routes>
      ) : null}
    </>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path={SIGNED_OUT_PATH} element={<SignedOutPage />} />
        <Route
          path="*"
          element={
            <RelayEnvironmentProvider environment={environment}>
              <ErrorBoundary>
                <Suspense fallback={<Spinner />}>
                  <Me>
                    <Layout>
                      <Pages />
                    </Layout>
                  </Me>
                </Suspense>
              </ErrorBoundary>
              <Dialogs />
              <Toaster />
            </RelayEnvironmentProvider>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
