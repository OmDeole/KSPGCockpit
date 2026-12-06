import React from 'react';
import GlobalDashboard from '../components/GlobalDashboard';
import {
  Kaizen,
  RedFlag,
  FiveSAudit,
  FiveSRedTag,
  FiveSActionItem,
  FiveSSocLog,
  FiveSDashboardData,
  SafetyIncident,
  PpsrReport,
} from '../types';

interface GlobalDashboardModuleProps {
  kaizens: Kaizen[];
  redFlags: RedFlag[];
  fiveSAudits: FiveSAudit[];
  fiveSRedTags?: FiveSRedTag[];
  fiveSActions?: FiveSActionItem[];
  fiveSSocLogs?: FiveSSocLog[];
  fiveSDashboard?: FiveSDashboardData | null;
  safetyIncidents: SafetyIncident[];
  ppsrReports: PpsrReport[];
  onNavigateToModule: (
    module: 'kaizen' | 'redflag' | 'fives' | 'safety' | 'ppsr' | 'cft-awards',
    subAction?: string
  ) => void;
}

export default function GlobalDashboardModule({
  kaizens,
  redFlags,
  fiveSAudits,
  fiveSRedTags = [],
  fiveSActions = [],
  fiveSSocLogs = [],
  fiveSDashboard = null,
  safetyIncidents,
  ppsrReports,
  onNavigateToModule,
}: GlobalDashboardModuleProps) {
  return (
    <GlobalDashboard
      kaizens={kaizens}
      redFlags={redFlags}
      fiveSAudits={fiveSAudits}
      fiveSRedTags={fiveSRedTags}
      fiveSActions={fiveSActions}
      fiveSSocLogs={fiveSSocLogs}
      fiveSDashboard={fiveSDashboard}
      safetyIncidents={safetyIncidents}
      ppsrReports={ppsrReports}
      onNavigateToModule={onNavigateToModule}
    />
  );
}
