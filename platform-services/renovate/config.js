module.exports = {
  platform: "forgejo",
  endpoint: "https://git.anurag.sh/api/v1",
  autodiscover: true,
  autodiscoverTopics: ["managed-by-renovate"],
  dependencyDashboard: {
    enabled: true,
  },
  configMigration: true,
  osvVulnerabilityAlerts: true,
  prConcurrentLimit: 3,
  gitAuthor: "renovate[bot] <noreply@git.anurag.sh>",
  allowedUnsafeExecutions: ["gradleWrapper"],
  allowedCommands: [
    "^sh -c 'cd eink-display-web && pnpm .*",
    "^sh -c 'cd web && pnpm .*",
    "^sh scripts/upstream-digests\\.sh packages/upstream/[a-z0-9-]+$",
  ],
  lockFileMaintenance: {
    enabled: false,
  },

  hostRules: [
    {
      matchHost: "registry.anurag.sh",
      allowInternal: true,
    },
  ],

  packageRules: [
    {
      matchManagers: ["github-actions"],
      matchDepNames: ["anurag/workflows"],
      enabled: false,
    },
  ],

  extends: ["config:recommended"],
};
