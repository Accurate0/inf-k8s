import { Suspense, useMemo } from 'react';
import { graphql, RelayEnvironmentProvider, useLazyLoadQuery } from 'react-relay';
import { BrowserRouter, Route, Routes } from 'react-router';
import { currentUserName, SIGNED_OUT_PATH } from './auth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { Toaster } from './components/Toaster';
import { Spinner } from './components/ui';
import { MeContext } from './lib/me';
import { AppPage } from './pages/AppPage';
import { AppsPage } from './pages/AppsPage';
import { NodePage } from './pages/infra/NodePage';
import { NodesPage } from './pages/infra/NodesPage';
import { ProxmoxPage } from './pages/infra/ProxmoxPage';
import { StoragePage } from './pages/infra/StoragePage';
import { UnraidPage } from './pages/infra/UnraidPage';
import { SignedOutPage } from './pages/SignedOutPage';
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
                      <ErrorBoundary>
                        <Suspense fallback={<Spinner />}>
                          <Routes>
                            <Route path="/" element={<AppsPage />} />
                            <Route path="/apps/:name/:tab?" element={<AppPage />} />
                            <Route path="/infra/nodes" element={<NodesPage />} />
                            <Route path="/infra/nodes/:name" element={<NodePage />} />
                            <Route path="/infra/storage" element={<StoragePage />} />
                            <Route path="/infra/proxmox" element={<ProxmoxPage />} />
                            <Route path="/infra/unraid" element={<UnraidPage />} />
                          </Routes>
                        </Suspense>
                      </ErrorBoundary>
                    </Layout>
                  </Me>
                </Suspense>
              </ErrorBoundary>
              <Toaster />
            </RelayEnvironmentProvider>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
