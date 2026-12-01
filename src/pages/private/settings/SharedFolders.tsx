import React, { useCallback, useEffect, useState } from 'react';
import {
  Cloud, CircleCheck, CircleX, FolderOpen, HardDrive, Info, LoaderCircle, Pencil, Plus, PlugZap,
  RefreshCw, Trash2, Upload, X,
} from 'lucide-react';
import {
  createRepositorySource, deleteRepositorySource, getRepositorySources, scanRepositorySource,
  testRepositorySource, updateRepositorySource,
  type RepositorySource, type RepositorySourceInput, type RepositorySourceType,
} from '../../../utils/apiService';

/* ------------------------------------------------------------------------ */
/* Folder type metadata                                                      */
/* ------------------------------------------------------------------------ */

const TYPE_INFO: Record<RepositorySourceType, {
  label: string; icon: React.ElementType; locationLabel: string; placeholder: string; help: string; credentials: string;
}> = {
  local: {
    label: 'Network share / local folder',
    icon: HardDrive,
    locationLabel: 'Folder path',
    placeholder: '\\\\fileserver\\engineering\\Drawings   or   Z:\\Drawings',
    help: 'UNC path, mapped drive or local folder. A OneDrive / Google Drive folder synced to this server also works here.',
    credentials: 'The account running the backend service needs read access (write access if this is the upload folder).',
  },
  onedrive: {
    label: 'OneDrive / SharePoint',
    icon: Cloud,
    locationLabel: 'Sharing link',
    placeholder: 'https://contoso.sharepoint.com/:f:/s/Engineering/Ab12...',
    help: 'Use "Copy link" on the folder in OneDrive or SharePoint, or choose a drive / user / site and enter a path.',
    credentials: 'Uses ONEDRIVE_TENANT_ID, ONEDRIVE_CLIENT_ID and ONEDRIVE_CLIENT_SECRET from the backend .env (Entra app with Files.Read.All).',
  },
  gdrive: {
    label: 'Google Drive',
    icon: FolderOpen,
    locationLabel: 'Folder link or ID',
    placeholder: 'https://drive.google.com/drive/folders/1AbCdEf...',
    help: 'Open the folder in Google Drive and copy the address bar or the "Share" link.',
    credentials: 'Uses GOOGLE_SERVICE_ACCOUNT_FILE from the backend .env. Share the folder with the service account e-mail.',
  },
};

type OneDriveMode = 'link' | 'drive_id' | 'user' | 'site_id';

const ONEDRIVE_MODES: { value: OneDriveMode; label: string; idLabel: string; idPlaceholder: string }[] = [
  { value: 'link', label: 'Sharing link', idLabel: '', idPlaceholder: '' },
  { value: 'user', label: "A user's OneDrive", idLabel: 'User (UPN / e-mail)', idPlaceholder: 'engineering@contoso.com' },
  { value: 'site_id', label: 'SharePoint site library', idLabel: 'Site ID', idPlaceholder: 'contoso.sharepoint.com,<site-guid>,<web-guid>' },
  { value: 'drive_id', label: 'Drive ID', idLabel: 'Drive ID', idPlaceholder: 'b!AbCd...' },
];

/** config keys this form manages; any other keys already stored on a source are preserved. */
const MANAGED_CONFIG_KEYS = ['drive_id', 'user', 'site_id', 'tenant_id', 'client_id', 'client_secret_env',
  'impersonate_user', 'service_account_file'];

interface FormState {
  id?: number;
  name: string;
  source_type: RepositorySourceType;
  location: string;
  allowed_extensions: string;
  recursive: boolean;
  is_active: boolean;
  is_upload_target: boolean;
  upload_subfolder: string;
  onedriveMode: OneDriveMode;
  onedriveId: string;
  tenant_id: string;
  client_id: string;
  client_secret_env: string;
  impersonate_user: string;
  service_account_file: string;
  extraConfig: Record<string, string>;
}

const emptyForm = (): FormState => ({
  name: '', source_type: 'local', location: '', allowed_extensions: '', recursive: true, is_active: true,
  is_upload_target: false, upload_subfolder: '', onedriveMode: 'link', onedriveId: '', tenant_id: '',
  client_id: '', client_secret_env: '', impersonate_user: '', service_account_file: '', extraConfig: {},
});

const formFromSource = (s: RepositorySource): FormState => {
  const cfg = s.config || {};
  const mode: OneDriveMode = cfg.drive_id ? 'drive_id' : cfg.user ? 'user' : cfg.site_id ? 'site_id' : 'link';
  const extraConfig = Object.fromEntries(Object.entries(cfg).filter(([k]) => !MANAGED_CONFIG_KEYS.includes(k)));
  return {
    id: s.id, name: s.name, source_type: s.source_type, location: s.location,
    allowed_extensions: s.allowed_extensions, recursive: s.recursive, is_active: s.is_active,
    is_upload_target: s.is_upload_target, upload_subfolder: s.upload_subfolder,
    onedriveMode: mode, onedriveId: mode === 'link' ? '' : cfg[mode] || '',
    tenant_id: cfg.tenant_id || '', client_id: cfg.client_id || '', client_secret_env: cfg.client_secret_env || '',
    impersonate_user: cfg.impersonate_user || '', service_account_file: cfg.service_account_file || '',
    extraConfig,
  };
};

const buildPayload = (f: FormState): RepositorySourceInput => {
  const config: Record<string, string> = { ...f.extraConfig };
  const put = (key: string, value: string) => { if (value.trim()) config[key] = value.trim(); };
  if (f.source_type === 'onedrive') {
    if (f.onedriveMode !== 'link') put(f.onedriveMode, f.onedriveId);
    put('tenant_id', f.tenant_id);
    put('client_id', f.client_id);
    put('client_secret_env', f.client_secret_env);
  } else if (f.source_type === 'gdrive') {
    put('impersonate_user', f.impersonate_user);
    put('service_account_file', f.service_account_file);
  }
  return {
    name: f.name.trim(),
    source_type: f.source_type,
    location: f.location.trim(),
    config,
    allowed_extensions: f.allowed_extensions.replace(/\s+/g, '').replace(/\./g, '').toLowerCase(),
    recursive: f.recursive,
    is_active: f.is_active,
    is_upload_target: f.is_upload_target,
    upload_subfolder: f.upload_subfolder.trim(),
  };
};

const validateForm = (f: FormState): string | null => {
  if (!f.name.trim()) return 'Enter a name for this folder.';
  if (f.source_type === 'onedrive') {
    if (f.onedriveMode === 'link') {
      if (!/^https?:\/\//i.test(f.location.trim())) return 'Paste the OneDrive / SharePoint sharing link (starting with https://).';
    } else if (!f.onedriveId.trim()) {
      return `Enter the ${ONEDRIVE_MODES.find(m => m.value === f.onedriveMode)?.idLabel}.`;
    }
    return null;
  }
  if (!f.location.trim()) return `Enter the ${TYPE_INFO[f.source_type].locationLabel.toLowerCase()}.`;
  return null;
};

const formatDate = (value: string | null) => {
  if (!value) return 'Never';
  const d = new Date(value);
  return isNaN(d.getTime()) ? value : d.toLocaleString();
};

/* ------------------------------------------------------------------------ */
/* Page                                                                      */
/* ------------------------------------------------------------------------ */

type Busy = 'test' | 'scan' | 'delete';
interface ActionResult { ok: boolean; title: string; lines: string[] }

const SharedFolders: React.FC = () => {
  const [sources, setSources] = useState<RepositorySource[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState<FormState | null>(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState<Record<number, Busy | undefined>>({});
  const [results, setResults] = useState<Record<number, ActionResult | undefined>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      setSources(await getRepositorySources());
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!form) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !saving) setForm(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [form, saving]);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm(prev => (prev ? { ...prev, [key]: value } : prev));

  const runTest = async (id: number) => {
    setBusy(b => ({ ...b, [id]: 'test' }));
    const res = await testRepositorySource(id);
    setResults(r => ({
      ...r,
      [id]: res.ok
        ? {
          ok: true,
          title: res.sample_files?.length ? 'Connection OK. Sample files:' : 'Connection OK, but no matching files were found.',
          lines: (res.sample_files || []).map(f => `${f.path}  (${(f.size / 1024).toFixed(0)} KB)`),
        }
        : { ok: false, title: 'Connection failed', lines: [res.error || 'Unknown error'] },
    }));
    setBusy(b => ({ ...b, [id]: undefined }));
  };

  const runScan = async (id: number) => {
    setBusy(b => ({ ...b, [id]: 'scan' }));
    try {
      const summary = await scanRepositorySource(id);
      const scan = summary.scans[0];
      const lines = [`${scan.found} files found: ${scan.created} new, ${scan.updated} updated, ${scan.missing} no longer present.`];
      if (summary.mapping) {
        const byStatus = Object.entries(summary.mapping.by_status).map(([k, v]) => `${k}: ${v}`).join(', ');
        if (byStatus) lines.push(`SAP mapping — ${byStatus}.`);
      }
      if (summary.documents) {
        lines.push(`Search records: ${summary.documents.documents_created} added, ${summary.documents.documents_updated} refreshed.`);
      }
      setResults(r => ({ ...r, [id]: { ok: true, title: 'Scan complete', lines } }));
    } catch (err) {
      setResults(r => ({ ...r, [id]: { ok: false, title: 'Scan failed', lines: [err instanceof Error ? err.message : String(err)] } }));
    }
    setBusy(b => ({ ...b, [id]: undefined }));
    load();
  };

  const remove = async (source: RepositorySource) => {
    const ok = window.confirm(
      `Remove "${source.name}"?\n\nThe ${source.fileCount ?? 0} indexed file records for this folder are deleted from the ` +
      'application. Files in the folder itself are not touched, and search records stay but lose their file link.');
    if (!ok) return;
    setBusy(b => ({ ...b, [source.id]: 'delete' }));
    try {
      await deleteRepositorySource(source.id);
      setSources(list => list.filter(s => s.id !== source.id));
    } catch (err) {
      setResults(r => ({ ...r, [source.id]: { ok: false, title: 'Could not remove folder', lines: [err instanceof Error ? err.message : String(err)] } }));
      setBusy(b => ({ ...b, [source.id]: undefined }));
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const problem = validateForm(form);
    if (problem) { setFormError(problem); return; }
    setSaving(true);
    setFormError('');
    try {
      const payload = buildPayload(form);
      const saved = form.id
        ? await updateRepositorySource(form.id, payload)
        : await createRepositorySource(payload);
      setForm(null);
      await load();
      runTest(saved.id); // show straight away whether the folder is reachable
    } catch (err) {
      setFormError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  /* ---------------------------------------------------------------------- */

  const renderForm = () => {
    if (!form) return null;
    const info = TYPE_INFO[form.source_type];
    const odMode = ONEDRIVE_MODES.find(m => m.value === form.onedriveMode)!;
    const pathMode = form.source_type === 'onedrive' && form.onedriveMode !== 'link';

    return (
      <div className="sf-modal-backdrop" onMouseDown={() => !saving && setForm(null)}>
        <form className="sf-modal" onSubmit={save} onMouseDown={e => e.stopPropagation()} role="dialog" aria-modal="true"
          aria-labelledby="sf-modal-title">
          <div className="sf-modal-header">
            <h2 id="sf-modal-title" className="text-lg font-semibold">{form.id ? 'Edit shared folder' : 'Add shared folder'}</h2>
            <button type="button" className="btn-icon" onClick={() => setForm(null)} disabled={saving} title="Close">
              <X size={18} />
            </button>
          </div>

          <div className="sf-modal-body">
            <fieldset className="sf-type-picker">
              <legend className="sf-label">Folder type</legend>
              {(Object.keys(TYPE_INFO) as RepositorySourceType[]).map(type => {
                const Icon = TYPE_INFO[type].icon;
                return (
                  <label key={type} className={form.source_type === type ? 'sf-type-option selected' : 'sf-type-option'}>
                    <input type="radio" name="source_type" value={type} checked={form.source_type === type}
                      onChange={() => setField('source_type', type)} />
                    <Icon size={20} />
                    <span>{TYPE_INFO[type].label}</span>
                  </label>
                );
              })}
            </fieldset>

            <label className="sf-field">
              <span className="sf-label">Name</span>
              <input value={form.name} onChange={e => setField('name', e.target.value)} placeholder="e.g. Engineering Drawings Share"
                maxLength={100} autoFocus />
            </label>

            {form.source_type === 'onedrive' && (
              <label className="sf-field">
                <span className="sf-label">Locate the folder by</span>
                <select value={form.onedriveMode} onChange={e => setField('onedriveMode', e.target.value as OneDriveMode)}>
                  {ONEDRIVE_MODES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </label>
            )}

            {pathMode && (
              <label className="sf-field">
                <span className="sf-label">{odMode.idLabel}</span>
                <input value={form.onedriveId} onChange={e => setField('onedriveId', e.target.value)} placeholder={odMode.idPlaceholder} />
              </label>
            )}

            <label className="sf-field">
              <span className="sf-label">{pathMode ? 'Folder path (blank = root)' : info.locationLabel}</span>
              <input className="sf-mono" value={form.location} onChange={e => setField('location', e.target.value)}
                placeholder={pathMode ? '/Drawings/Plant A' : info.placeholder} maxLength={1000} />
              <span className="sf-hint">{info.help}</span>
            </label>

            <div className="sf-callout">
              <Info size={16} />
              <span>{info.credentials}</span>
            </div>

            <div className="sf-grid">
              <label className="sf-field">
                <span className="sf-label">File types</span>
                <input value={form.allowed_extensions} onChange={e => setField('allowed_extensions', e.target.value)}
                  placeholder="Default: dwg, dxf, dwf, pdf, tif, tiff, txt" />
              </label>
              <label className="sf-field">
                <span className="sf-label">Upload sub folder</span>
                <input value={form.upload_subfolder} onChange={e => setField('upload_subfolder', e.target.value)}
                  placeholder="e.g. Uploads" disabled={!form.is_upload_target} />
              </label>
            </div>

            <div className="sf-checks">
              <label className="sf-check">
                <input type="checkbox" checked={form.is_active} onChange={e => setField('is_active', e.target.checked)} />
                <span><strong>Active</strong> — include in scans</span>
              </label>
              <label className="sf-check">
                <input type="checkbox" checked={form.recursive} onChange={e => setField('recursive', e.target.checked)} />
                <span><strong>Include sub folders</strong></span>
              </label>
              <label className="sf-check">
                <input type="checkbox" checked={form.is_upload_target} onChange={e => setField('is_upload_target', e.target.checked)} />
                <span><strong>Store newly added documents here</strong> — replaces the current upload folder</span>
              </label>
            </div>

            {form.source_type !== 'local' && (
              <details className="sf-advanced">
                <summary>Advanced credentials (optional)</summary>
                {form.source_type === 'onedrive' ? (
                  <div className="sf-grid">
                    <label className="sf-field">
                      <span className="sf-label">Tenant ID override</span>
                      <input value={form.tenant_id} onChange={e => setField('tenant_id', e.target.value)} />
                    </label>
                    <label className="sf-field">
                      <span className="sf-label">Client ID override</span>
                      <input value={form.client_id} onChange={e => setField('client_id', e.target.value)} />
                    </label>
                    <label className="sf-field sf-span-2">
                      <span className="sf-label">Name of environment variable holding the client secret</span>
                      <input value={form.client_secret_env} onChange={e => setField('client_secret_env', e.target.value)}
                        placeholder="e.g. PLANT_B_ONEDRIVE_SECRET" />
                      <span className="sf-hint">The secret itself is never entered here; it stays in the backend environment.</span>
                    </label>
                  </div>
                ) : (
                  <div className="sf-grid">
                    <label className="sf-field">
                      <span className="sf-label">Service account key file (path on server)</span>
                      <input value={form.service_account_file} onChange={e => setField('service_account_file', e.target.value)} />
                    </label>
                    <label className="sf-field">
                      <span className="sf-label">Impersonate user (Workspace delegation)</span>
                      <input value={form.impersonate_user} onChange={e => setField('impersonate_user', e.target.value)}
                        placeholder="drawings.owner@company.com" />
                    </label>
                  </div>
                )}
              </details>
            )}

            {formError && <div className="sf-alert error"><CircleX size={16} /><span>{formError}</span></div>}
          </div>

          <div className="sf-modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setForm(null)} disabled={saving}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving && <LoaderCircle size={16} className="animate-spin" />}
              {form.id ? 'Save changes' : 'Add folder'}
            </button>
          </div>
        </form>
      </div>
    );
  };

  const renderSource = (s: RepositorySource) => {
    const info = TYPE_INFO[s.source_type] || TYPE_INFO.local;
    const Icon = info.icon;
    const state = busy[s.id];
    const result = results[s.id];
    const scanClass = s.last_scan_status === 'Success' ? 'ok' : s.last_scan_status === 'Failed' ? 'error' : 'idle';
    const odLocator = s.config?.drive_id ? `Drive ${s.config.drive_id}` : s.config?.user ? `User ${s.config.user}` :
      s.config?.site_id ? `Site ${s.config.site_id}` : '';

    return (
      <article key={s.id} className={s.is_active ? 'sf-card card' : 'sf-card card inactive'}>
        <div className="sf-card-top">
          <div className={`sf-card-icon ${s.source_type}`}><Icon size={22} /></div>
          <div className="sf-card-title">
            <h3 className="font-semibold">{s.name}</h3>
            <span className="text-sm text-muted">{info.label}</span>
          </div>
          <div className="sf-badges">
            <span className={s.is_active ? 'sf-badge green' : 'sf-badge grey'}>{s.is_active ? 'Active' : 'Inactive'}</span>
            {s.is_upload_target && <span className="sf-badge blue"><Upload size={12} /> Upload folder</span>}
          </div>
        </div>

        <div className="sf-location sf-mono" title={s.location}>
          {odLocator && <span className="text-muted">{odLocator} · </span>}
          {s.location || '/'}
        </div>

        <dl className="sf-stats">
          <div><dt>Indexed files</dt><dd>{s.fileCount ?? 0}</dd></div>
          <div><dt>File types</dt><dd>{s.allowed_extensions || 'Default'}</dd></div>
          <div><dt>Sub folders</dt><dd>{s.recursive ? 'Included' : 'Top level only'}</dd></div>
          <div>
            <dt>Last scan</dt>
            <dd><span className={`sf-dot ${scanClass}`} />{formatDate(s.last_scan_at)}</dd>
          </div>
        </dl>
        {s.last_scan_message && <p className={`sf-scan-msg ${scanClass}`}>{s.last_scan_message}</p>}

        {result && (
          <div className={result.ok ? 'sf-alert success' : 'sf-alert error'}>
            {result.ok ? <CircleCheck size={16} /> : <CircleX size={16} />}
            <div>
              <strong>{result.title}</strong>
              {result.lines.length > 0 && <ul>{result.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>}
            </div>
            <button className="sf-alert-close" onClick={() => setResults(r => ({ ...r, [s.id]: undefined }))} title="Dismiss">
              <X size={14} />
            </button>
          </div>
        )}

        <div className="sf-actions">
          <button className="btn btn-secondary" onClick={() => runTest(s.id)} disabled={!!state}>
            {state === 'test' ? <LoaderCircle size={16} className="animate-spin" /> : <PlugZap size={16} />} Test connection
          </button>
          <button className="btn btn-secondary" onClick={() => runScan(s.id)} disabled={!!state || !s.is_active}
            title={s.is_active ? 'Index files and refresh search' : 'Activate the folder to scan it'}>
            {state === 'scan' ? <LoaderCircle size={16} className="animate-spin" /> : <RefreshCw size={16} />}
            {state === 'scan' ? 'Scanning…' : 'Scan now'}
          </button>
          <span className="flex-1" />
          <button className="btn-icon" onClick={() => { setFormError(''); setForm(formFromSource(s)); }} disabled={!!state} title="Edit">
            <Pencil size={18} />
          </button>
          <button className="btn-icon sf-danger" onClick={() => remove(s)} disabled={!!state} title="Remove">
            {state === 'delete' ? <LoaderCircle size={18} className="animate-spin" /> : <Trash2 size={18} />}
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="sf-page">
      <div className="sf-page-header">
        <div>
          <h2 className="text-xl font-semibold">Shared Folders</h2>
          <p className="text-muted text-sm">
            Folders the application reads drawings from. Files stay where they are; only their metadata and location are indexed.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => { setFormError(''); setForm(emptyForm()); }}>
          <Plus size={18} /> Add folder
        </button>
      </div>

      {loading && <div className="sf-empty"><LoaderCircle size={24} className="animate-spin" /><span>Loading folders…</span></div>}

      {!loading && loadError && (
        <div className="sf-alert error">
          <CircleX size={16} />
          <div>
            <strong>Could not load shared folders</strong>
            <ul><li>{loadError}</li></ul>
            <button className="btn btn-secondary sf-retry" onClick={load}><RefreshCw size={14} /> Retry</button>
          </div>
        </div>
      )}

      {!loading && !loadError && sources.length === 0 && (
        <div className="sf-empty card">
          <FolderOpen size={36} />
          <h3 className="font-semibold">No shared folders yet</h3>
          <p className="text-muted text-sm">Add a network share, a shared OneDrive / SharePoint folder or a shared Google Drive folder.</p>
          <button className="btn btn-primary" onClick={() => { setFormError(''); setForm(emptyForm()); }}>
            <Plus size={18} /> Add folder
          </button>
        </div>
      )}

      {!loading && !loadError && sources.length > 0 && <div className="sf-list">{sources.map(renderSource)}</div>}

      {renderForm()}
    </div>
  );
};

export default SharedFolders;
