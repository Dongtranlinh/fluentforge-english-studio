import {
  exportDomainSnapshot,
  importDomainSnapshot,
} from '../engines/knowledge/db';
import { KbDomainSnapshot } from '../engines/knowledge/types';
import { loadLocalState, parseImportedBackupJson, saveLocalState } from '../lib/storage';
import { AppDataState } from '../types';
import { PlatformSettings } from './PlatformContext';

export interface StudioMasterBackupV2 {
  format: 'personal-learning-studio-backup';
  version: 2;
  exportedAt: string;
  platformSettings?: Partial<PlatformSettings>;
  english?: AppDataState;
  knowledgeDomains?: Record<string, KbDomainSnapshot>;
}

export async function downloadStudioMasterBackup(
  platformSettings: PlatformSettings
): Promise<void> {
  const english = loadLocalState();
  const valuation = await exportDomainSnapshot('valuation');

  const payload: StudioMasterBackupV2 = {
    format: 'personal-learning-studio-backup',
    version: 2,
    exportedAt: new Date().toISOString(),
    platformSettings: {
      studioTitle: platformSettings.studioTitle,
      theme: platformSettings.theme,
      personalName: platformSettings.personalName,
    },
    english,
    knowledgeDomains: {
      valuation,
    },
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `personal-studio-master-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function restoreStudioMasterBackup(rawJson: string): Promise<{
  restoredEnglish: boolean;
  restoredDomains: string[];
  platformSettingsPatch?: Partial<PlatformSettings>;
}> {
  const parsed = JSON.parse(rawJson) as Record<string, unknown>;

  // Case 1: Master Backup v2
  if (parsed.format === 'personal-learning-studio-backup' && parsed.version === 2) {
    let restoredEnglish = false;
    const restoredDomains: string[] = [];

    if (parsed.english && typeof parsed.english === 'object') {
      const normalizedEn = parseImportedBackupJson(JSON.stringify(parsed.english));
      saveLocalState(normalizedEn);
      restoredEnglish = true;
    }

    if (parsed.knowledgeDomains && typeof parsed.knowledgeDomains === 'object') {
      for (const [domainId, snap] of Object.entries(
        parsed.knowledgeDomains as Record<string, KbDomainSnapshot>
      )) {
        if (snap && typeof snap === 'object') {
          await importDomainSnapshot(snap, domainId, true);
          restoredDomains.push(domainId);
        }
      }
    }

    return {
      restoredEnglish,
      restoredDomains,
      platformSettingsPatch:
        (parsed.platformSettings as Partial<PlatformSettings> | undefined) ?? undefined,
    };
  }

  // Case 2: Single Knowledge Domain Snapshot (e.g. Valuation backup)
  if (
    typeof parsed.domainId === 'string' &&
    (Array.isArray(parsed.references) || Array.isArray(parsed.exercises))
  ) {
    await importDomainSnapshot(parsed as Partial<KbDomainSnapshot>, parsed.domainId, true);
    return {
      restoredEnglish: false,
      restoredDomains: [parsed.domainId],
    };
  }

  // Case 3: Legacy v1 English Studio Backup
  const normalizedLegacyEn = parseImportedBackupJson(rawJson);
  saveLocalState(normalizedLegacyEn);
  return {
    restoredEnglish: true,
    restoredDomains: [],
  };
}
