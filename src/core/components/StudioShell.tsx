import React, { Suspense, useState } from 'react';
import { DOMAIN_REGISTRY } from '../domainRegistry';
import { downloadStudioMasterBackup } from '../masterBackup';
import { usePlatform } from '../PlatformContext';
import { GlobalSettingsModal } from './GlobalSettingsModal';
import { WorkspaceErrorBoundary } from './WorkspaceErrorBoundary';

export const StudioShell: React.FC = () => {
  const { activeDomain, platformSettings, globalModal, setGlobalModal } = usePlatform();
  const [reloadNonce, setReloadNonce] = useState(0);

  const descriptor = DOMAIN_REGISTRY[activeDomain] ?? DOMAIN_REGISTRY.english;
  const ActiveDomainComponent = descriptor.Component;

  return (
    <>
      <WorkspaceErrorBoundary
        key={`${descriptor.id}-${reloadNonce}`}
        domainLabel={descriptor.label}
        onEmergencyBackup={() => void downloadStudioMasterBackup(platformSettings)}
      >
        <Suspense
          fallback={
            <div
              style={{
                minHeight: '100vh',
                display: 'grid',
                placeItems: 'center',
                padding: '2rem',
              }}
            >
              <div className="card" style={{ padding: '1.5rem 2rem', textAlign: 'center' }}>
                <strong>Đang mở phân hệ {descriptor.label}...</strong>
                <p className="small-text muted-text" style={{ marginTop: '0.35rem' }}>
                  {descriptor.description}
                </p>
              </div>
            </div>
          }
        >
          <ActiveDomainComponent />
        </Suspense>
      </WorkspaceErrorBoundary>

      {globalModal === 'settings' && (
        <GlobalSettingsModal
          onClose={() => setGlobalModal('none')}
          onAfterRestore={() => setReloadNonce((n) => n + 1)}
        />
      )}
    </>
  );
};
