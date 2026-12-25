'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Globe, KeyRound, Plus, Save, Trash2 } from 'lucide-react';
import { collection, deleteDoc, doc, query, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { AppHeader } from '@/components/layout/header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { getDashboardPathForRole } from '@/lib/auth/roles';
import {
  getSSOProviderLabel,
  inferSSOProviderType,
  normalizeSSODomain,
  sanitizeSSOConfigId,
} from '@/lib/auth/sso';
import { useActiveCampus } from '@/lib/campus/use-active-campus';
import type { SSOConfig, SSOProviderType } from '@/types/campus';

const DEFAULT_PROVIDER_NAMES: Record<SSOProviderType, string> = {
  google: 'Google Workspace Campus',
  microsoft: 'Microsoft Entra ID (Office 365)',
  custom_saml: 'Campus SAML 2.0 (Okta / Shibboleth)',
  custom_oidc: 'Campus OpenID Connect (OIDC)',
};

export function AdminSettingsView() {
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const { profile, universityId, university } = useActiveCampus();

  const backHref = getDashboardPathForRole(profile?.role || 'Admin');

  const ssoListQuery = useMemoFirebase(
    () => (user ? query(collection(firestore, `universities/${universityId}/ssoConfig`)) : null),
    [firestore, user, universityId]
  );
  const { data: ssoConfigs } = useCollection<SSOConfig>(ssoListQuery);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [ssoEnabled, setSsoEnabled] = useState(true);
  const [providerType, setProviderType] = useState<SSOProviderType>('google');
  const [providerName, setProviderName] = useState(DEFAULT_PROVIDER_NAMES.google);
  const [entityId, setEntityId] = useState('campus-sso');
  const [tenantId, setTenantId] = useState('');
  const [ssoUrl, setSsoUrl] = useState('https://accounts.google.com');
  const [domain, setDomain] = useState(university.domain || 'university.edu');
  const [saving, setSaving] = useState(false);

  const handleProviderTypeChange = (nextType: SSOProviderType) => {
    setProviderType(nextType);
    setProviderName(DEFAULT_PROVIDER_NAMES[nextType]);
    if (nextType === 'google') {
      setSsoUrl('https://accounts.google.com');
    } else if (nextType === 'microsoft') {
      setSsoUrl('https://login.microsoftonline.com');
    } else if (nextType === 'custom_saml') {
      setSsoUrl('https://sso.university.edu/idp/saml2');
    } else {
      setSsoUrl('https://sso.university.edu/oidc');
    }
  };

  const handleEditConfig = (cfg: SSOConfig) => {
    const inferred = inferSSOProviderType(cfg);
    setEditingId(cfg.id || sanitizeSSOConfigId(cfg.domain));
    setSsoEnabled(!!cfg.enabled);
    setProviderType(inferred);
    setProviderName(cfg.providerName || DEFAULT_PROVIDER_NAMES[inferred]);
    setEntityId(cfg.entityId || 'campus-sso');
    setTenantId(cfg.tenantId || '');
    setSsoUrl(cfg.ssoUrl || '');
    setDomain(cfg.domain || '');
  };

  const resetForm = () => {
    setEditingId(null);
    setSsoEnabled(true);
    setProviderType('google');
    setProviderName(DEFAULT_PROVIDER_NAMES.google);
    setEntityId('campus-sso');
    setTenantId('');
    setSsoUrl('https://accounts.google.com');
    setDomain('');
  };

  const handleSaveSSO = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanDomain = normalizeSSODomain(domain);
    if (!cleanDomain || !cleanDomain.includes('.')) {
      toast({
        title: 'Valid Domain Required',
        description: 'Enter a college domain such as university.edu or mit.edu.',
        variant: 'destructive',
      });
      return;
    }

    setSaving(true);
    try {
      const targetId = editingId || sanitizeSSOConfigId(cleanDomain);
      await setDoc(doc(firestore, `universities/${universityId}/ssoConfig`, targetId), {
        universityId,
        enabled: ssoEnabled,
        providerType,
        providerName: providerName.trim() || DEFAULT_PROVIDER_NAMES[providerType],
        protocol: providerType === 'custom_saml' ? 'SAML 2.0' : 'OIDC',
        entityId: entityId.trim() || 'campus-sso',
        tenantId: tenantId.trim(),
        ssoUrl: ssoUrl.trim() || 'https://sso.university.edu',
        domain: cleanDomain,
        updatedAt: serverTimestamp(),
      });
      toast({
        title: 'College Domain SSO Saved',
        description: `@${cleanDomain} now routes to ${DEFAULT_PROVIDER_NAMES[providerType]} for ${university.name}.`,
      });
      resetForm();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unable to save SSO rule.';
      console.error('Failed to save SSO config:', error);
      toast({ title: 'Save Failed', description: message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleEnabled = async (cfg: SSOConfig) => {
    if (!cfg.id) return;
    try {
      await updateDoc(doc(firestore, `universities/${universityId}/ssoConfig`, cfg.id), {
        enabled: !cfg.enabled,
        updatedAt: serverTimestamp(),
      });
      toast({
        title: !cfg.enabled ? 'Domain SSO Enabled' : 'Domain SSO Paused',
        description: `@${cfg.domain} updated.`,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Update failed.';
      toast({ title: 'Update Failed', description: message, variant: 'destructive' });
    }
  };

  const handleDeleteConfig = async (cfg: SSOConfig) => {
    if (!cfg.id) return;
    try {
      await deleteDoc(doc(firestore, `universities/${universityId}/ssoConfig`, cfg.id));
      toast({
        title: 'Domain Removed',
        description: `@${cfg.domain} was removed from SSO discovery.`,
      });
      if (editingId === cfg.id) resetForm();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Delete failed.';
      toast({ title: 'Delete Failed', description: message, variant: 'destructive' });
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <AppHeader />
      <main className="flex flex-1 flex-col gap-6 p-4 lg:p-8 max-w-5xl mx-auto w-full">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" className="h-8 w-8" asChild>
            <Link href={backHref}>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-xl md:text-2xl font-headline font-bold">Admin Settings</h1>
            <p className="text-sm text-muted-foreground">
              Configure automatic Email-Domain Discovery for Google Workspace, Microsoft Entra ID, and Custom SAML/OIDC for {university.name}.
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-5">
          <Card className="border lg:col-span-3">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <KeyRound className="h-5 w-5 text-primary" />
                {editingId ? `Edit Domain (@${domain})` : 'Add Campus Domain SSO Mapping'}
              </CardTitle>
              <CardDescription>
                Map your university email domain to Google Workspace, Microsoft Entra ID, or a custom SAML/OIDC identity provider.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveSSO} className="space-y-4">
                <div className="flex items-center justify-between rounded-lg border p-3.5">
                  <div className="space-y-0.5">
                    <Label htmlFor="sso-enabled" className="font-medium">
                      Active for Login Discovery
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Automatically route matching email domains to this identity provider.
                    </p>
                  </div>
                  <Switch id="sso-enabled" checked={ssoEnabled} onCheckedChange={setSsoEnabled} />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="sso-domain">College Email Domain</Label>
                    <Input
                      id="sso-domain"
                      placeholder="e.g. stanford.edu or college.ac.in"
                      value={domain}
                      onChange={(e) => setDomain(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sso-provider-type">Identity Provider Type</Label>
                    <Select
                      value={providerType}
                      onValueChange={(v) => handleProviderTypeChange(v as SSOProviderType)}
                    >
                      <SelectTrigger id="sso-provider-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="google">Google Workspace (Google Auth)</SelectItem>
                        <SelectItem value="microsoft">Microsoft Entra ID (Office 365)</SelectItem>
                        <SelectItem value="custom_saml">Custom SAML 2.0 (Okta / Shibboleth)</SelectItem>
                        <SelectItem value="custom_oidc">Custom OpenID Connect (OIDC)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="sso-provider">Display Name (Shown on Sign-In)</Label>
                  <Input
                    id="sso-provider"
                    value={providerName}
                    onChange={(e) => setProviderName(e.target.value)}
                    required
                  />
                </div>

                {providerType === 'microsoft' && (
                  <div className="space-y-2">
                    <Label htmlFor="sso-tenant">Microsoft Tenant ID (Optional)</Label>
                    <Input
                      id="sso-tenant"
                      placeholder="Leave blank for multi-tenant (common) or paste Azure Tenant ID"
                      value={tenantId}
                      onChange={(e) => setTenantId(e.target.value)}
                    />
                  </div>
                )}

                {(providerType === 'custom_saml' || providerType === 'custom_oidc') && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="sso-entity">Firebase Provider Slug</Label>
                      <Input
                        id="sso-entity"
                        placeholder="campus-sso"
                        value={entityId}
                        onChange={(e) => setEntityId(e.target.value)}
                        required
                      />
                      <p className="text-[11px] text-muted-foreground font-mono">
                        Maps to{' '}
                        {providerType === 'custom_saml'
                          ? `saml.${entityId || 'campus-sso'}`
                          : `oidc.${entityId || 'campus-sso'}`}
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="sso-url">IdP Metadata / Discovery URL</Label>
                      <Input
                        id="sso-url"
                        type="url"
                        placeholder="https://sso.university.edu/idp"
                        value={ssoUrl}
                        onChange={(e) => setSsoUrl(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  {editingId && (
                    <Button type="button" variant="outline" onClick={resetForm}>
                      <Plus className="mr-1.5 h-4 w-4" /> New Domain
                    </Button>
                  )}
                  <Button type="submit" disabled={saving}>
                    <Save className="mr-2 h-4 w-4" />
                    {saving ? 'Saving...' : editingId ? 'Update Domain Rule' : 'Save Domain Rule'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="border lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Globe className="h-4 w-4 text-primary" />
                Configured SSO Domains ({ssoConfigs?.length || 0})
              </CardTitle>
              <CardDescription>
                Login &amp; Sign-Up inspect the user&apos;s email domain against this directory automatically.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {ssoConfigs && ssoConfigs.length > 0 ? (
                ssoConfigs.map((cfg) => (
                  <div key={cfg.id} className="rounded-lg border p-3 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono font-semibold text-sm">@{cfg.domain}</p>
                        <p className="text-muted-foreground">{getSSOProviderLabel(cfg)}</p>
                      </div>
                      <Badge variant={cfg.enabled ? 'default' : 'secondary'}>
                        {cfg.enabled ? 'Active' : 'Paused'}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t">
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          onClick={() => handleEditConfig(cfg)}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          onClick={() => handleToggleEnabled(cfg)}
                        >
                          {cfg.enabled ? 'Pause' : 'Enable'}
                        </Button>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive"
                        onClick={() => handleDeleteConfig(cfg)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-muted-foreground text-center py-6 border border-dashed rounded-md">
                  No domain mappings configured yet. Unknown domains automatically fall back to standard Google Sign-In.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="border">
          <CardHeader>
            <CardTitle className="text-lg">System Preferences</CardTitle>
            <CardDescription>Adjust localized administrative notification defaults.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between space-x-2">
              <Label htmlFor="notif-mode">Automated Event Email Confirmations</Label>
              <Switch id="notif-mode" defaultChecked />
            </div>
            <div className="flex items-center justify-between space-x-2">
              <Label htmlFor="audit-log">Enable Detailed Audit Logs</Label>
              <Switch id="audit-log" defaultChecked />
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
