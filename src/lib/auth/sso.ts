'use client';

import { GoogleAuthProvider, OAuthProvider } from 'firebase/auth';
import type { SSOConfig, SSOProviderType } from '@/types/campus';

export function extractEmailDomain(email?: string | null): string | null {
  if (!email) return null;
  const parts = email.trim().toLowerCase().split('@');
  if (parts.length !== 2 || !parts[1] || !parts[1].includes('.')) return null;
  return parts[1];
}

export function normalizeSSODomain(domain: string): string {
  return domain.trim().toLowerCase().replace(/^@+/, '');
}

export function sanitizeSSOConfigId(domain: string): string {
  const cleaned = normalizeSSODomain(domain).replace(/[^a-z0-9._-]/g, '-');
  return cleaned || 'default';
}

export function inferSSOProviderType(config: SSOConfig): SSOProviderType {
  if (config.providerType) return config.providerType;
  return config.protocol === 'SAML 2.0' ? 'custom_saml' : 'custom_oidc';
}

export function findSSOConfigForEmail(configs: SSOConfig[], email?: string | null): SSOConfig | null {
  const domain = extractEmailDomain(email);
  if (!domain) return null;

  return (
    configs.find((cfg) => {
      if (!cfg.enabled || !cfg.domain) return false;
      const cfgDomain = normalizeSSODomain(cfg.domain);
      return domain === cfgDomain || domain.endsWith(`.${cfgDomain}`);
    }) || null
  );
}

export function getSSOProviderLabel(config: SSOConfig | null): string {
  if (!config) return 'Google Campus Sign-In (Fallback)';
  const type = inferSSOProviderType(config);
  switch (type) {
    case 'google':
      return 'Google Workspace SSO';
    case 'microsoft':
      return 'Microsoft Entra ID (Office 365)';
    case 'custom_saml':
      return `${config.providerName || 'Custom SAML 2.0'} (SAML 2.0)`;
    case 'custom_oidc':
    default:
      return `${config.providerName || 'Custom OIDC'} (OIDC)`;
  }
}

export function createSSOAuthProvider(config: SSOConfig, emailHint?: string) {
  const type = inferSSOProviderType(config);
  const trimmedHint = emailHint?.trim();

  if (type === 'google') {
    const provider = new GoogleAuthProvider();
    const params: Record<string, string> = { prompt: 'select_account' };
    if (trimmedHint) params.login_hint = trimmedHint;
    if (config.domain && normalizeSSODomain(config.domain) !== 'university.edu') {
      params.hd = normalizeSSODomain(config.domain);
    }
    provider.setCustomParameters(params);
    return { provider, authMethod: 'google' as const };
  }

  if (type === 'microsoft') {
    const provider = new OAuthProvider('microsoft.com');
    const params: Record<string, string> = {};
    if (trimmedHint) params.login_hint = trimmedHint;
    if (config.tenantId?.trim()) params.tenant = config.tenantId.trim();
    if (Object.keys(params).length > 0) provider.setCustomParameters(params);
    return { provider, authMethod: 'sso' as const };
  }

  const slug = (config.entityId || 'campus-sso').trim();
  const providerId = type === 'custom_saml' ? `saml.${slug}` : `oidc.${slug}`;
  const provider = new OAuthProvider(providerId);
  if (trimmedHint) {
    provider.setCustomParameters({ login_hint: trimmedHint });
  }
  return { provider, authMethod: 'sso' as const };
}
