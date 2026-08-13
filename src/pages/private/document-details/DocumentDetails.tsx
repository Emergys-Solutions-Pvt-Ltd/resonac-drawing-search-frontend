import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Share2,
  FileWarning,
  Loader2,
  User as UserIcon,
  Link,
  Settings,
  Copy,
  Check,
  MoreHorizontal,
  HelpCircle,
  X,
  Trash2,
  Edit3,
  Save,
  Tag,
  Hash,
  Plus
} from 'lucide-react';
import PdfPreview from '../../../components/preview/PdfPreview';
import CadPreview from '../../../components/preview/CadPreview';
import { getDocumentById, updateDocument, deleteDocument, type MockFile } from '../../../utils/apiService';
import { recordViewedDocument } from '../../../utils/localStorageService';
import './DocumentDetails.css';

const DocumentDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const docId = Number(id);
  const [doc, setDoc] = useState<MockFile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit Mode State
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<MockFile>>({});
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Keywords State
  const [newKeywordInput, setNewKeywordInput] = useState('');
  const [isSavingKeyword, setIsSavingKeyword] = useState(false);

  // Share Dialog States
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [showLinkSection, setShowLinkSection] = useState(true);
  const [isCopied, setIsCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const shareUrl = `https://app.resonac.com/filesearch/${doc?.document.toLowerCase() || docId}`;

  const keywordsList = useMemo(() => {
    if (!doc?.keywords) return [];
    if (Array.isArray(doc.keywords)) return doc.keywords;
    return doc.keywords.split(',').map((k: string) => k.trim()).filter(Boolean);
  }, [doc?.keywords]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const handleGenerateLink = () => {
    setIsGenerating(true);
    setTimeout(() => {
      setIsGenerating(false);
      setShowLinkSection(true);
    }, 600);
  };

  const handleDeleteDocument = async () => {
    if (doc && window.confirm(`Are you sure you want to delete document "${doc.document} - ${doc.title}"?`)) {
      try {
        await deleteDocument(doc.id);
        navigate('/files');
      } catch (err) {
        console.error('Failed to delete document:', err);
        alert('Failed to delete document from server.');
      }
    }
  };

  useEffect(() => {
    let active = true;
    const fetchDoc = async () => {
      try {
        setLoading(true);
        const data = await getDocumentById(docId);
        if (active) {
          setDoc(data);
          recordViewedDocument({ id: data.id, document: data.document, title: data.title });
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError('Failed to load document details from backend API.');
          console.error(err);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    if (docId) {
      fetchDoc();
    }
    return () => {
      active = false;
    };
  }, [docId]);

  const startEditing = () => {
    if (doc) {
      setEditForm({
        title: doc.title || '',
        document: doc.document || '',
        fileName: doc.fileName || '',
        status: doc.status || 'Approved',
        drawing: doc.drawing || '',
        building: doc.building || '',
        equipment: doc.equipment || '',
        sub1: doc.sub1 || '',
        sub2: doc.sub2 || '',
        user: doc.user || '',
        manufacturer: doc.manufacturer || '',
        disciplineCode: doc.disciplineCode || '',
        costCenter: doc.costCenter || '',
        wbs: doc.wbs || '',
        functionalLocation: doc.functionalLocation || '',
        keywords: doc.keywords || '',
      });
      setIsEditing(true);
    }
  };

  const handleFormChange = (field: keyof MockFile, value: string) => {
    setEditForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveMetadata = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!doc) return;
    try {
      setSaving(true);
      const updated = await updateDocument(doc.id, editForm);
      setDoc(updated);
      setIsEditing(false);
      setSuccessMsg('Document parameters updated successfully!');
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      console.error('Failed to update document parameters:', err);
      alert('Failed to update document parameters on server.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddKeyword = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newKeywordInput.trim().replace(/^#/, '');
    if (!trimmed || !doc) return;

    if (keywordsList.some(k => k.toLowerCase() === trimmed.toLowerCase())) {
      setNewKeywordInput('');
      return;
    }

    const updatedKeywords = [...keywordsList, trimmed].join(', ');
    try {
      setIsSavingKeyword(true);
      const updated = await updateDocument(doc.id, { keywords: updatedKeywords });
      setDoc(updated);
      setNewKeywordInput('');
    } catch (err) {
      console.error('Failed to add keyword:', err);
      alert('Failed to add keyword to document.');
    } finally {
      setIsSavingKeyword(false);
    }
  };

  const handleRemoveKeyword = async (tagToRemove: string) => {
    if (!doc) return;
    const updatedKeywords = keywordsList.filter(k => k.toLowerCase() !== tagToRemove.toLowerCase()).join(', ');
    try {
      const updated = await updateDocument(doc.id, { keywords: updatedKeywords });
      setDoc(updated);
    } catch (err) {
      console.error('Failed to remove keyword:', err);
      alert('Failed to remove keyword from document.');
    }
  };

  if (loading) {
    return (
      <div className="doc-details-container flex items-center justify-center" style={{ height: '70vh' }}>
        <div className="card flex-col items-center gap-4 text-center" style={{ maxWidth: '400px', padding: '2rem' }}>
          <Loader2 className="animate-spin text-primary" size={48} />
          <p className="font-semibold text-base">Loading document details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="doc-details-container flex items-center justify-center" style={{ height: '70vh' }}>
        <div className="card flex-col items-center gap-4 text-center" style={{ maxWidth: '400px', padding: '2rem' }}>
          <FileWarning size={48} style={{ color: '#ef4444' }} />
          <div>
            <h2 className="text-xl font-bold">Error</h2>
            <p className="text-muted mt-2">{error}</p>
          </div>
          <button className="btn btn-primary w-full" onClick={() => navigate('/files')}>
            Back to Files
          </button>
        </div>
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="doc-details-container flex items-center justify-center" style={{ height: '70vh' }}>
        <div className="card flex-col items-center gap-4 text-center" style={{ maxWidth: '400px', padding: '2rem' }}>
          <FileWarning size={48} className="text-muted" style={{ color: '#ef4444' }} />
          <div>
            <h2 className="text-xl font-bold">Document Not Found</h2>
            <p className="text-muted mt-2">The requested drawing document could not be located in the asset database.</p>
          </div>
          <button className="btn btn-primary w-full" onClick={() => navigate('/files')}>
            Back to Files
          </button>
        </div>
      </div>
    );
  }

  // Resolve assets path dynamically through Vite URL compiler
  const assetUrl = doc.fileUrl || new URL(`../../../assets/${doc.fileName}`, import.meta.url).href;
  const isPdf = doc.fileName.toLowerCase().endsWith('.pdf');
  const isCad = doc.fileName.toLowerCase().endsWith('.dwg') || doc.fileName.toLowerCase().endsWith('.dwf');

  return (
    <div className="doc-details-container">
      <div className="doc-details-header">
        <div className="flex items-center gap-4">
          <button className="btn-icon" onClick={() => navigate('/files')} title="Back to Files">
            <ArrowLeft size={24} />
          </button>
          <div>
            <h1 className="text-2xl font-bold">{doc.title}</h1>
            <p className="text-muted">{doc.document} &bull; Version {doc.version}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isEditing ? (
            <button className="btn btn-secondary" onClick={startEditing} title="Edit Parameters">
              <Edit3 size={18} /> Edit Parameters
            </button>
          ) : (
            <button className="btn btn-primary" onClick={handleSaveMetadata} disabled={saving} title="Save Parameters">
              {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
              <span>{saving ? 'Saving...' : 'Save Parameters'}</span>
            </button>
          )}

          <button className="btn btn-secondary" onClick={() => setIsShareDialogOpen(true)}>
            <Share2 size={18} /> Share
          </button>

          <a
            href={assetUrl}
            download={doc.fileName}
            className="btn btn-primary"
            style={{ textDecoration: 'none' }}
          >
            <Download size={18} /> Download
          </a>

          <button 
            className="btn btn-secondary" 
            onClick={handleDeleteDocument}
            title="Delete Document"
            style={{ color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.3)' }}
          >
            <Trash2 size={18} /> Delete
          </button>
        </div>
      </div>

      {successMsg && (
        <div style={{
          padding: '0.75rem 1.25rem',
          borderRadius: 'var(--radius-md)',
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          color: '#10b981',
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <Check size={18} />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="doc-details-content">
        {/* Left Column: Preview + Keywords & Tags */}
        <div className="doc-preview-column" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="doc-preview card" style={{ padding: '0', overflow: 'hidden' }}>
            {isPdf ? (
              <PdfPreview url={assetUrl} />
            ) : isCad ? (
              <CadPreview url={assetUrl} fileName={doc.fileName} />
            ) : (
              <div className="flex-col items-center justify-center" style={{ height: '500px', backgroundColor: 'var(--bg-surface-hover)' }}>
                <FileWarning size={48} className="text-muted" />
                <span className="text-sm font-medium mt-2">Preview not available for this format</span>
              </div>
            )}
          </div>

          {/* Keywords & Tags Section */}
          <div className="keywords-card card" style={{ padding: '1.25rem' }}>
            <div className="keywords-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <div className="flex items-center gap-2">
                <Tag size={20} className="text-primary" />
                <h3 className="text-base font-semibold">Document Keywords & Search Tags</h3>
              </div>
              <span className="text-xs text-muted font-medium">Indexed for global search</span>
            </div>

            {/* Input box to add new keyword */}
            <form onSubmit={handleAddKeyword} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.5rem', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '0.4rem 0.75rem', backgroundColor: 'var(--bg-surface)' }}>
                <Hash size={16} className="text-muted" />
                <input
                  type="text"
                  placeholder="Add search keyword or tag name (e.g. Piping, Assembly, Layout) and press Enter..."
                  value={newKeywordInput}
                  onChange={(e) => setNewKeywordInput(e.target.value)}
                  style={{ width: '100%', border: 'none', outline: 'none', background: 'transparent', color: 'var(--text-main)', fontSize: '0.9rem' }}
                />
              </div>
              <button 
                type="submit" 
                className="btn btn-primary" 
                disabled={!newKeywordInput.trim() || isSavingKeyword} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.4rem 1rem', whiteSpace: 'nowrap' }}
              >
                {isSavingKeyword ? <Loader2 className="animate-spin" size={16} /> : <Plus size={16} />}
                <span>Add Tag</span>
              </button>
            </form>

            {/* Tags Chips Display */}
            <div className="tags-container" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {keywordsList.length > 0 ? (
                keywordsList.map((tag, idx) => (
                  <div
                    key={`${tag}-${idx}`}
                    className="keyword-chip"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.35rem 0.75rem',
                      borderRadius: 'var(--radius-full)',
                      backgroundColor: 'var(--primary-light)',
                      color: 'var(--primary)',
                      fontWeight: 600,
                      fontSize: '0.85rem',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <span>#{tag}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveKeyword(tag)}
                      title={`Remove tag "${tag}"`}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--primary)',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        padding: '0',
                        borderRadius: '50%',
                        opacity: 0.8
                      }}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))
              ) : (
                <p className="text-muted text-xs italic">No keywords added yet. Add relevant tags above to improve search discoverability!</p>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Metadata Properties */}
        <div className="doc-metadata card">
          <div className="metadata-header">
            <h2 className="text-lg font-semibold">Metadata Properties</h2>
            {!isEditing ? (
              <button className="btn-icon" onClick={startEditing} title="Edit Metadata Properties">
                <Edit3 size={18} />
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button className="btn btn-secondary" onClick={() => setIsEditing(false)} style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}>
                  <X size={14} /> Cancel
                </button>
                <button className="btn btn-primary" onClick={handleSaveMetadata} disabled={saving} style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem' }}>
                  {saving ? <Loader2 className="animate-spin" size={14} /> : <Check size={14} />}
                  <span>Save</span>
                </button>
              </div>
            )}
          </div>

          {!isEditing ? (
            <div className="metadata-grid">
              <div className="metadata-item">
                <span className="metadata-label">Document Code</span>
                <span className="metadata-value font-medium text-primary">{doc.document}</span>
              </div>
              <div className="metadata-item">
                <span className="metadata-label">Title</span>
                <span className="metadata-value">{doc.title}</span>
              </div>
              <div className="metadata-item">
                <span className="metadata-label">File Name</span>
                <span className="metadata-value text-xs font-mono">{doc.fileName}</span>
              </div>
              <div className="metadata-item">
                <span className="metadata-label">Status</span>
                <span className={`status-badge ${doc.status.toLowerCase()}`}>
                  {doc.status}
                </span>
              </div>
              <div className="metadata-item">
                <span className="metadata-label">Drawing Number</span>
                <span className="metadata-value">{doc.drawing}</span>
              </div>
              <div className="metadata-item">
                <span className="metadata-label">Building Number</span>
                <span className="metadata-value">{doc.building}</span>
              </div>
              <div className="metadata-item">
                <span className="metadata-label">Equipment Number</span>
                <span className="metadata-value">{doc.equipment}</span>
              </div>
              <div className="metadata-item">
                <span className="metadata-label">Sub Title 1</span>
                <span className="metadata-value">{doc.sub1}</span>
              </div>
              <div className="metadata-item">
                <span className="metadata-label">Sub Title 2</span>
                <span className="metadata-value">{doc.sub2}</span>
              </div>
              <div className="metadata-item">
                <span className="metadata-label">Uploaded By</span>
                <span className="metadata-value">{doc.user}</span>
              </div>
              {doc.manufacturer && (
                <div className="metadata-item">
                  <span className="metadata-label">Manufacturer</span>
                  <span className="metadata-value">{doc.manufacturer}</span>
                </div>
              )}
              {doc.disciplineCode && (
                <div className="metadata-item">
                  <span className="metadata-label">Discipline Code</span>
                  <span className="metadata-value">{doc.disciplineCode}</span>
                </div>
              )}
              {doc.costCenter && (
                <div className="metadata-item">
                  <span className="metadata-label">Cost Center</span>
                  <span className="metadata-value">{doc.costCenter}</span>
                </div>
              )}
              {doc.wbs && (
                <div className="metadata-item">
                  <span className="metadata-label">WBS</span>
                  <span className="metadata-value">{doc.wbs}</span>
                </div>
              )}
              {doc.functionalLocation && (
                <div className="metadata-item">
                  <span className="metadata-label">Functional Location</span>
                  <span className="metadata-value">{doc.functionalLocation}</span>
                </div>
              )}
              <div className="metadata-item">
                <span className="metadata-label">Last Modified Date</span>
                <span className="metadata-value">{doc.lastModified}</span>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveMetadata} className="metadata-grid" style={{ gap: '1rem' }}>
              <div className="metadata-item">
                <span className="metadata-label">Document Code</span>
                <input
                  type="text"
                  className="metadata-edit-input"
                  value={editForm.document || ''}
                  onChange={(e) => handleFormChange('document', e.target.value)}
                />
              </div>

              <div className="metadata-item">
                <span className="metadata-label">Title</span>
                <input
                  type="text"
                  className="metadata-edit-input"
                  value={editForm.title || ''}
                  onChange={(e) => handleFormChange('title', e.target.value)}
                />
              </div>

              <div className="metadata-item">
                <span className="metadata-label">File Name</span>
                <input
                  type="text"
                  className="metadata-edit-input"
                  value={editForm.fileName || ''}
                  onChange={(e) => handleFormChange('fileName', e.target.value)}
                />
              </div>

              <div className="metadata-item">
                <span className="metadata-label">Status</span>
                <select
                  className="metadata-edit-input"
                  value={editForm.status || 'Approved'}
                  onChange={(e) => handleFormChange('status', e.target.value)}
                >
                  <option value="Approved">Approved</option>
                  <option value="Draft">Draft</option>
                  <option value="Pending">Pending</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>

              <div className="metadata-item">
                <span className="metadata-label">Drawing Number</span>
                <input
                  type="text"
                  className="metadata-edit-input"
                  value={editForm.drawing || ''}
                  onChange={(e) => handleFormChange('drawing', e.target.value)}
                />
              </div>

              <div className="metadata-item">
                <span className="metadata-label">Building Number</span>
                <input
                  type="text"
                  className="metadata-edit-input"
                  value={editForm.building || ''}
                  onChange={(e) => handleFormChange('building', e.target.value)}
                />
              </div>

              <div className="metadata-item">
                <span className="metadata-label">Equipment Number</span>
                <input
                  type="text"
                  className="metadata-edit-input"
                  value={editForm.equipment || ''}
                  onChange={(e) => handleFormChange('equipment', e.target.value)}
                />
              </div>

              <div className="metadata-item">
                <span className="metadata-label">Sub Title 1</span>
                <input
                  type="text"
                  className="metadata-edit-input"
                  value={editForm.sub1 || ''}
                  onChange={(e) => handleFormChange('sub1', e.target.value)}
                />
              </div>

              <div className="metadata-item">
                <span className="metadata-label">Sub Title 2</span>
                <input
                  type="text"
                  className="metadata-edit-input"
                  value={editForm.sub2 || ''}
                  onChange={(e) => handleFormChange('sub2', e.target.value)}
                />
              </div>

              <div className="metadata-item">
                <span className="metadata-label">Uploaded By</span>
                <input
                  type="text"
                  className="metadata-edit-input"
                  value={editForm.user || ''}
                  onChange={(e) => handleFormChange('user', e.target.value)}
                />
              </div>

              <div className="metadata-item">
                <span className="metadata-label">Manufacturer</span>
                <input
                  type="text"
                  className="metadata-edit-input"
                  value={editForm.manufacturer || ''}
                  onChange={(e) => handleFormChange('manufacturer', e.target.value)}
                />
              </div>

              <div className="metadata-item">
                <span className="metadata-label">Discipline Code</span>
                <input
                  type="text"
                  className="metadata-edit-input"
                  value={editForm.disciplineCode || ''}
                  onChange={(e) => handleFormChange('disciplineCode', e.target.value)}
                />
              </div>

              <div className="metadata-item">
                <span className="metadata-label">Cost Center</span>
                <input
                  type="text"
                  className="metadata-edit-input"
                  value={editForm.costCenter || ''}
                  onChange={(e) => handleFormChange('costCenter', e.target.value)}
                />
              </div>

              <div className="metadata-item">
                <span className="metadata-label">WBS</span>
                <input
                  type="text"
                  className="metadata-edit-input"
                  value={editForm.wbs || ''}
                  onChange={(e) => handleFormChange('wbs', e.target.value)}
                />
              </div>

              <div className="metadata-item">
                <span className="metadata-label">Functional Location</span>
                <input
                  type="text"
                  className="metadata-edit-input"
                  value={editForm.functionalLocation || ''}
                  onChange={(e) => handleFormChange('functionalLocation', e.target.value)}
                />
              </div>

              <div className="metadata-item">
                <span className="metadata-label">Keywords / Tags</span>
                <input
                  type="text"
                  className="metadata-edit-input"
                  placeholder="e.g. Piping, Layout, Mechanical"
                  value={editForm.keywords || ''}
                  onChange={(e) => handleFormChange('keywords', e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary w-full" onClick={() => setIsEditing(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary w-full" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Share Document Modal Dialog */}
      {isShareDialogOpen && (
        <div className="share-modal-overlay" onClick={() => setIsShareDialogOpen(false)}>
          <div className="share-modal-content" onClick={(e) => e.stopPropagation()}>
            <button
              className="share-modal-close-btn"
              onClick={() => setIsShareDialogOpen(false)}
              title="Close Dialog"
            >
              <X size={20} />
            </button>

            <div className="share-modal-header">
              <span className="share-modal-title">Share Doc "{doc.title}"</span>
              <div className="share-modal-header-actions">
                <button className="share-header-action-btn" title="More options">
                  <MoreHorizontal size={18} />
                </button>
                <button className="share-header-action-btn" title="Help">
                  <HelpCircle size={18} />
                </button>
              </div>
            </div>

            <div className="share-modal-body">
              <div className="share-input-box">
                <UserIcon className="share-input-icon text-muted" size={20} />
                <input
                  type="email"
                  placeholder="Add User Email"
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  className="share-input-control"
                />
              </div>

              <div className="share-generate-container">
                <div className="share-btn-group">
                  <button
                    className={`share-btn-generate ${isGenerating ? 'generating' : ''}`}
                    onClick={handleGenerateLink}
                    disabled={isGenerating}
                  >
                    <Link size={16} />
                    {isGenerating ? 'Generating...' : 'Generate Link'}
                  </button>
                  <button className="share-btn-settings" title="Settings">
                    <Settings size={16} />
                  </button>
                </div>
              </div>

              {showLinkSection && (
                <div className="share-link-container">
                  <span className="share-link-title">Link to share</span>
                  <div className="share-link-card">
                    <span className="share-link-url">{shareUrl}</span>
                    <button className="share-link-copy-btn" onClick={handleCopyLink}>
                      {isCopied ? (
                        <>
                          <Check size={16} style={{ color: '#10b981' }} />
                          <span style={{ color: '#10b981' }}>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy size={16} />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="share-users-footer">
                <div className="share-avatars-stack">
                  <div className="share-avatar-circle" title="User 1">
                    <UserIcon size={18} />
                  </div>
                  <div className="share-avatar-circle" title="User 2">
                    <UserIcon size={18} />
                  </div>
                  <div className="share-avatar-circle" title="User 3">
                    <UserIcon size={18} />
                  </div>
                  <div className="share-avatar-circle photo-avatar" title="Nikhil Jagtap">
                    <img
                      src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&h=100&q=85"
                      alt="Avatar"
                      className="share-avatar-img"
                    />
                  </div>
                  <button className="share-avatar-more-btn" title="View details">
                    <MoreHorizontal size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentDetails;
