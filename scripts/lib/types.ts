export type ProviderCategory = 'model_lab' | 'agent_harness' | 'protocol' | 'framework';

export type CapabilityKey =
  | 'prompt_caching'
  | 'tool_calling'
  | 'structured_outputs'
  | 'agents_subagents'
  | 'compaction_context'
  | 'mcp'
  | 'evals';

export type CapabilityStatus = 'supported' | 'beta' | 'via_integration' | 'n/a';

export interface CapabilityEntry {
  status: CapabilityStatus;
  label: string;
  humanUrl?: string;
  mdUrl?: string | null;
}

export interface CanonicalSdk {
  language: 'Python' | 'TypeScript' | 'Go' | 'Rust' | 'CLI' | 'Multi';
  packageName: string;
  installCmd: string;
  repo?: string;
  releaseTagPrefix?: string;
  docsUrl: string;
  preferredApi?: string;
  latestVersion?: string;
  latestReleaseAt?: string;
}

export interface DeprecatedTrap {
  legacyTarget: string;
  severity: 'critical' | 'warning';
  replacement: string;
  reason: string;
  migrationUrl?: string;
}

export interface DocHighlight {
  title: string;
  category: 'quickstart' | 'architecture' | 'agents' | 'api_reference' | 'changelog';
  humanUrl: string;
  mdUrl?: string | null;
  summary: string;
}

export interface LlmsTxtConfig {
  url: string;
  extraUrls?: string[];
  expectedDomains: string[];
  rawMdPattern?: string;
}

export interface DocsMcpServerConfig {
  url: string;
  transport: string;
  installHint?: string;
}

export interface ProviderRegistryYaml {
  id: string;
  name: string;
  shortName?: string;
  category: ProviderCategory;
  order: number;
  tagline: string;
  docsHomeUrl: string;
  changelogUrl?: string;
  llmsTxt?: LlmsTxtConfig;
  docsMcpServer?: DocsMcpServerConfig;
  sdkVersionsJsonUrl?: string;
  canonicalSdks: CanonicalSdk[];
  deprecatedTraps: DeprecatedTrap[];
  capabilities: Record<CapabilityKey, CapabilityEntry>;
  highlights: DocHighlight[];
}

export interface IndexedDoc {
  title: string;
  url: string;
  mdUrl: string | null;
  section: string;
  description?: string;
}

export interface SdkReleaseItem {
  id: string;
  providerId: string;
  providerName: string;
  repo: string;
  tag: string;
  title: string;
  url: string;
  publishedAt: string;
  summary: string;
}

export type LlmsFetchStatus = 'ok' | 'unreachable' | 'domain_mismatch' | 'not_published';

export interface ProviderSnapshot {
  providerId: string;
  providerName: string;
  syncedAt: string;
  llmsTxtStatus: LlmsFetchStatus;
  llmsTxtUrls: string[];
  llmsTxtError?: string;
  docCount: number;
  docs: IndexedDoc[];
  sdkVersions?: Record<string, string>;
  releases: SdkReleaseItem[];
}

export type ChangeKind = 'doc_added' | 'doc_updated' | 'doc_removed' | 'sdk_release' | 'curated_highlight';

export interface ChangeEvent {
  id: string;
  kind: ChangeKind;
  providerId: string;
  providerName: string;
  providerCategory: ProviderCategory;
  title: string;
  summary: string;
  url: string;
  mdUrl?: string | null;
  section?: string;
  repo?: string;
  tag?: string;
  timestamp: string;
}

export interface ProviderVelocity {
  providerId: string;
  providerName: string;
  category: ProviderCategory;
  indexedDocs: number;
  docChanges7d: number;
  docChanges30d: number;
  releases7d: number;
  releases30d: number;
  total7d: number;
  total30d: number;
  latestActivityAt: string | null;
}

export interface ChangesPayload {
  schemaVersion: '1.0.0';
  generatedAt: string;
  windowSummary: {
    docChanges7d: number;
    docChanges30d: number;
    releases7d: number;
    releases30d: number;
    totalEvents7d: number;
    totalEvents30d: number;
  };
  velocityByProvider: ProviderVelocity[];
  events: ChangeEvent[];
}

export interface CapabilityColumnMeta {
  key: CapabilityKey;
  label: string;
  shortLabel: string;
  description: string;
}

export interface ProviderApiRecord extends ProviderRegistryYaml {
  llmsTxtStatus: LlmsFetchStatus;
  llmsTxtError?: string;
  syncedAt: string;
  indexedDocCount: number;
  sdkVersions?: Record<string, string>;
  docs: IndexedDoc[];
  recentReleases: SdkReleaseItem[];
}

export interface ApiPayload {
  schemaVersion: '1.0.0';
  generatedAt: string;
  repoUrl: string;
  siteUrl: string;
  skillInstall: {
    npx: string;
    claudeCode: string;
    rawSkillUrl: string;
    apiCurl: string;
  };
  stats: {
    totalProviders: number;
    totalIndexedDocs: number;
    providersWithLlmsTxt: number;
    providersWithDocsMcp: number;
    totalCanonicalSdks: number;
    totalDeprecatedTraps: number;
    changes7d: number;
    changes30d: number;
    releases7d: number;
    releases30d: number;
  };
  capabilityColumns: CapabilityColumnMeta[];
  providers: ProviderApiRecord[];
}
