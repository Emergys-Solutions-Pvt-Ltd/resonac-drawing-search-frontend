import React, { useState, useMemo, useEffect } from 'react';
import { 
  FileText, 
  Eye, 
  Download, 
  Search, 
  ChevronUp, 
  ChevronDown, 
  SlidersHorizontal, 
  RotateCcw, 
  ChevronLeft, 
  ChevronRight, 
  ChevronsLeft, 
  ChevronsRight, 
  AlertCircle,
  Loader2,
  X,
  Filter,
  Trash2
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getDocuments, deleteDocument, type MockFile, type DocumentFilterParams } from '../../../utils/apiService';
import './DocumentList.css';

interface ColumnConfig {
  key: keyof MockFile;
  label: string;
}

const ALL_COLUMNS: ColumnConfig[] = [
  { key: 'st', label: 'ST' },
  { key: 'document', label: 'Document' },
  { key: 'version', label: 'Version' },
  { key: 'user', label: 'User' },
  { key: 'building', label: 'Building No.' },
  { key: 'drawing', label: 'Drawing No.' },
  { key: 'title', label: 'Title File Name' },
  { key: 'sub1', label: 'Sub Title 1' },
  { key: 'sub2', label: 'Sub Title 2' },
  { key: 'equipment', label: 'Equipment No.' },
  { key: 'status', label: 'Status' },
  { key: 'lastModified', label: 'Last Modified' },
];

const DocumentList: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Extract query parameters from URL
  const initialParams: DocumentFilterParams = {
    search: searchParams.get('q') || searchParams.get('search') || '',
    manufacturer: searchParams.get('manufacturer') || '',
    author: searchParams.get('author') || '',
    drawingNumber: searchParams.get('drawingNumber') || searchParams.get('drawing_number') || '',
    disciplineCode: searchParams.get('disciplineCode') || searchParams.get('discipline_code') || '',
    sub1: searchParams.get('sub1') || '',
    sub2: searchParams.get('sub2') || '',
    costCenter: searchParams.get('costCenter') || searchParams.get('cost_center') || '',
    wbs: searchParams.get('wbs') || '',
    buildingNumber: searchParams.get('buildingNumber') || searchParams.get('building_number') || searchParams.get('building') || '',
    title: searchParams.get('title') || '',
    functionalLocation: searchParams.get('functionalLocation') || searchParams.get('functional_location') || '',
    equipmentNumber: searchParams.get('equipmentNumber') || searchParams.get('equipment_number') || '',
    format: searchParams.get('format') || 'All',
    status: searchParams.get('status') || 'All',
  };

  // State
  const [files, setFiles] = useState<MockFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState(initialParams.search || '');
  const [formatFilter, setFormatFilter] = useState(initialParams.format || 'All');
  const [statusFilter, setStatusFilter] = useState(initialParams.status || 'All');
  const [buildingFilter, setBuildingFilter] = useState(initialParams.buildingNumber || 'All');

  // Advanced Filters toggle & state
  const [showAdvanced, setShowAdvanced] = useState(
    Boolean(
      initialParams.manufacturer || initialParams.author || initialParams.drawingNumber ||
      initialParams.disciplineCode || initialParams.sub1 || initialParams.sub2 ||
      initialParams.costCenter || initialParams.wbs || initialParams.title ||
      initialParams.functionalLocation || initialParams.equipmentNumber
    )
  );

  const [advFilters, setAdvFilters] = useState({
    manufacturer: initialParams.manufacturer || '',
    author: initialParams.author || '',
    drawingNumber: initialParams.drawingNumber || '',
    disciplineCode: initialParams.disciplineCode || '',
    sub1: initialParams.sub1 || '',
    sub2: initialParams.sub2 || '',
    costCenter: initialParams.costCenter || '',
    wbs: initialParams.wbs || '',
    buildingNumber: initialParams.buildingNumber || '',
    title: initialParams.title || '',
    functionalLocation: initialParams.functionalLocation || '',
    equipmentNumber: initialParams.equipmentNumber || '',
  });

  // Sorting State
  const [sortColumn, setSortColumn] = useState<keyof MockFile>('document');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  // Columns Visibility State
  const [showColumnsMenu, setShowColumnsMenu] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState<string[]>(
    ALL_COLUMNS.map(c => c.key)
  );

  // Update URL search parameters when filters change
  const syncUrlParams = (newParams: DocumentFilterParams) => {
    const urlParams = new URLSearchParams();
    Object.entries(newParams).forEach(([k, v]) => {
      if (v && v !== 'All') {
        const key = k === 'search' ? 'q' : k;
        urlParams.set(key, v);
      }
    });
    setSearchParams(urlParams, { replace: true });
  };

  // Fetch data from backend REST API
  const fetchFiles = async () => {
    try {
      setLoading(true);
      const queryParams: DocumentFilterParams = {
        search: searchQuery,
        format: formatFilter,
        status: statusFilter,
        building: buildingFilter !== 'All' ? buildingFilter : undefined,
        ...advFilters
      };

      syncUrlParams(queryParams);
      const data = await getDocuments(queryParams);
      setFiles(data);
      setError(null);
    } catch (err) {
      setError('Failed to load documents from backend REST API.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, [formatFilter, statusFilter, buildingFilter]);

  // Handle Search submit
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchFiles();
  };

  // Dynamic filter values
  const uniqueBuildings = useMemo(() => {
    return Array.from(new Set(files.map(f => f.building).filter(Boolean))).sort();
  }, [files]);

  const handleSort = (column: keyof MockFile) => {
    if (sortColumn === column) {
      setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
    setCurrentPage(1);
  };

  const toggleColumn = (columnKey: string) => {
    setVisibleColumns(prev => 
      prev.includes(columnKey) 
        ? prev.filter(k => k !== columnKey) 
        : [...prev, columnKey]
    );
  };

  const resetFilters = () => {
    setSearchQuery('');
    setFormatFilter('All');
    setStatusFilter('All');
    setBuildingFilter('All');
    setAdvFilters({
      manufacturer: '',
      author: '',
      drawingNumber: '',
      disciplineCode: '',
      sub1: '',
      sub2: '',
      costCenter: '',
      wbs: '',
      buildingNumber: '',
      title: '',
      functionalLocation: '',
      equipmentNumber: '',
    });
    setCurrentPage(1);
    setSearchParams(new URLSearchParams(), { replace: true });
    getDocuments().then(data => setFiles(data)).catch(console.error);
  };

  const handleAdvFilterChange = (field: keyof typeof advFilters, value: string) => {
    setAdvFilters(prev => ({ ...prev, [field]: value }));
  };

  const handleDeleteDocument = async (file: MockFile) => {
    if (window.confirm(`Are you sure you want to delete document "${file.document} - ${file.title}"?`)) {
      try {
        await deleteDocument(file.id);
        setFiles(prev => prev.filter(f => f.id !== file.id));
      } catch (err) {
        console.error('Failed to delete document:', err);
        alert('Failed to delete document from server.');
      }
    }
  };

  // Check if any advanced filter or search parameter is active
  const hasActiveAdvFilters = Object.values(advFilters).some(val => Boolean(val.trim()));
  const hasActiveFilters = searchQuery !== '' || formatFilter !== 'All' || statusFilter !== 'All' || buildingFilter !== 'All' || hasActiveAdvFilters;

  // 1. Filter Logic (client-side fallback & dynamic refinement)
  const filteredFiles = useMemo(() => {
    return files.filter(file => {
      const searchLower = searchQuery.toLowerCase();
      const matchesSearch = !searchQuery || (
        file.title?.toLowerCase().includes(searchLower) ||
        file.document?.toLowerCase().includes(searchLower) ||
        file.drawing?.toLowerCase().includes(searchLower) ||
        file.user?.toLowerCase().includes(searchLower) ||
        file.building?.toLowerCase().includes(searchLower) ||
        file.equipment?.toLowerCase().includes(searchLower) ||
        file.keywords?.toLowerCase().includes(searchLower) ||
        file.tags?.some(t => t.toLowerCase().includes(searchLower)) ||
        Object.entries(file.annotations_kv || {}).some(([k, v]) => k.toLowerCase().includes(searchLower) || v.toLowerCase().includes(searchLower))
      );

      let matchesFormat = true;
      if (formatFilter !== 'All') {
        const ext = file.fileName?.split('.').pop()?.toUpperCase();
        matchesFormat = ext === formatFilter;
      }

      const matchesStatus = statusFilter === 'All' || file.status === statusFilter;
      const matchesBuilding = buildingFilter === 'All' || file.building === buildingFilter;

      return matchesSearch && matchesFormat && matchesStatus && matchesBuilding;
    });
  }, [files, searchQuery, formatFilter, statusFilter, buildingFilter]);

  // 2. Sort Logic
  const sortedFiles = useMemo(() => {
    const sorted = [...filteredFiles];
    sorted.sort((a, b) => {
      let valA = a[sortColumn];
      let valB = b[sortColumn];

      if (typeof valA === 'string' && typeof valB === 'string') {
        return sortDirection === 'asc' 
          ? valA.localeCompare(valB) 
          : valB.localeCompare(valA);
      }

      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortDirection === 'asc' ? valA - valB : valB - valA;
      }

      return 0;
    });
    return sorted;
  }, [filteredFiles, sortColumn, sortDirection]);

  // 3. Pagination Slice
  const totalItems = sortedFiles.length;
  const totalPages = Math.ceil(totalItems / rowsPerPage) || 1;
  const activePage = Math.min(currentPage, totalPages);

  const slicedFiles = useMemo(() => {
    const startIndex = (activePage - 1) * rowsPerPage;
    return sortedFiles.slice(startIndex, startIndex + rowsPerPage);
  }, [sortedFiles, activePage, rowsPerPage]);

  const getAssetUrl = (fileName: string) => {
    return new URL(`../../../assets/dwg_samples/${fileName}`, import.meta.url).href;
  };

  return (
    <div className="doclist-container">
      <div className="doclist-header">
        <div>
          <h1 className="text-2xl font-bold">Document Search & Files</h1>
          <p className="text-muted">Search across engineering drawings using title, keywords, or advanced filter metadata.</p>
        </div>
      </div>

      <div className="card table-container" style={{ display: 'flex', flexDirection: 'column' }}>
        {/* Main Search Bar & Quick Filters */}
        <form onSubmit={handleSearchSubmit}>
          <div className="list-controls-bar">
            <div className="controls-left">
              <div className="search-input-wrapper" style={{ width: '320px' }}>
                <Search size={16} />
                <input 
                  type="text" 
                  placeholder="Enter drawing number, title, or keywords..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ padding: '0.4rem 1rem' }}>
                Search
              </button>

              <button 
                type="button"
                className={`btn btn-secondary ${showAdvanced ? 'active' : ''}`}
                onClick={() => setShowAdvanced(!showAdvanced)}
                style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem' }}
              >
                <Filter size={14} />
                <span>{showAdvanced ? 'Hide Advanced Filters' : 'Advanced Filters'}</span>
                {showAdvanced ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>

              {hasActiveFilters && (
                <button 
                  type="button"
                  className="btn btn-secondary" 
                  onClick={resetFilters} 
                  style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem' }}
                  title="Reset All Filters"
                >
                  <RotateCcw size={14} />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <div className="controls-right">
              <div className="filter-group">
                <span className="text-xs font-semibold text-muted uppercase">Format</span>
                <select 
                  value={formatFilter} 
                  onChange={(e) => {
                    setFormatFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="All">All Formats</option>
                  <option value="PDF">PDF Only</option>
                  <option value="DWG">DWG Only</option>
                  <option value="DWF">DWF Only</option>
                </select>
              </div>

              <div className="filter-group">
                <span className="text-xs font-semibold text-muted uppercase">Status</span>
                <select 
                  value={statusFilter} 
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="All">All Status</option>
                  <option value="Approved">Approved</option>
                  <option value="Draft">Draft</option>
                </select>
              </div>

              <div className="filter-group">
                <span className="text-xs font-semibold text-muted uppercase">Building</span>
                <select 
                  value={buildingFilter} 
                  onChange={(e) => {
                    setBuildingFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="All">All Buildings</option>
                  {uniqueBuildings.map(b => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>

              <div className="column-customizer-wrapper">
                <button 
                  type="button"
                  className={`btn btn-secondary ${showColumnsMenu ? 'active' : ''}`}
                  onClick={() => setShowColumnsMenu(!showColumnsMenu)}
                  title="Customize Columns"
                >
                  <SlidersHorizontal size={14} />
                  <span>Columns</span>
                </button>

                {showColumnsMenu && (
                  <div className="column-customizer-dropdown">
                    <span className="column-customizer-title">Toggle Columns</span>
                    {ALL_COLUMNS.map(col => (
                      <label key={col.key} className="column-toggle-label">
                        <input 
                          type="checkbox" 
                          checked={visibleColumns.includes(col.key)}
                          onChange={() => toggleColumn(col.key)}
                          disabled={visibleColumns.length === 1 && visibleColumns.includes(col.key)}
                        />
                        <span>{col.label}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Advanced Filter Panel matching user screenshot */}
          {showAdvanced && (
            <div className="advanced-filters card" style={{ margin: '0.75rem 1.25rem 1rem 1.25rem', padding: '1.25rem', backgroundColor: 'var(--bg-surface-hover)' }}>
              <div className="filter-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem' }}>
                <div className="form-group">
                  <label className="text-xs font-semibold uppercase text-muted mb-1 block">MANUFACTURER</label>
                  <input
                    type="text"
                    placeholder="e.g. Acme Corp"
                    value={advFilters.manufacturer}
                    onChange={(e) => handleAdvFilterChange('manufacturer', e.target.value)}
                    style={{ width: '100%', padding: '0.4rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-surface)' }}
                  />
                </div>

                <div className="form-group">
                  <label className="text-xs font-semibold uppercase text-muted mb-1 block">AUTHOR</label>
                  <input
                    type="text"
                    placeholder="e.g. John Doe"
                    value={advFilters.author}
                    onChange={(e) => handleAdvFilterChange('author', e.target.value)}
                    style={{ width: '100%', padding: '0.4rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-surface)' }}
                  />
                </div>

                <div className="form-group">
                  <label className="text-xs font-semibold uppercase text-muted mb-1 block">DRAWING NUMBER</label>
                  <input
                    type="text"
                    placeholder="e.g. DWG-1001"
                    value={advFilters.drawingNumber}
                    onChange={(e) => handleAdvFilterChange('drawingNumber', e.target.value)}
                    style={{ width: '100%', padding: '0.4rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-surface)' }}
                  />
                </div>

                <div className="form-group">
                  <label className="text-xs font-semibold uppercase text-muted mb-1 block">DISCIPLINE CODE</label>
                  <input
                    type="text"
                    placeholder="e.g. MECH"
                    value={advFilters.disciplineCode}
                    onChange={(e) => handleAdvFilterChange('disciplineCode', e.target.value)}
                    style={{ width: '100%', padding: '0.4rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-surface)' }}
                  />
                </div>

                <div className="form-group">
                  <label className="text-xs font-semibold uppercase text-muted mb-1 block">SUBTITLE 1</label>
                  <input
                    type="text"
                    value={advFilters.sub1}
                    onChange={(e) => handleAdvFilterChange('sub1', e.target.value)}
                    style={{ width: '100%', padding: '0.4rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-surface)' }}
                  />
                </div>

                <div className="form-group">
                  <label className="text-xs font-semibold uppercase text-muted mb-1 block">SUBTITLE 2</label>
                  <input
                    type="text"
                    value={advFilters.sub2}
                    onChange={(e) => handleAdvFilterChange('sub2', e.target.value)}
                    style={{ width: '100%', padding: '0.4rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-surface)' }}
                  />
                </div>

                <div className="form-group">
                  <label className="text-xs font-semibold uppercase text-muted mb-1 block">COST CENTER</label>
                  <input
                    type="text"
                    placeholder="e.g. 50012"
                    value={advFilters.costCenter}
                    onChange={(e) => handleAdvFilterChange('costCenter', e.target.value)}
                    style={{ width: '100%', padding: '0.4rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-surface)' }}
                  />
                </div>

                <div className="form-group">
                  <label className="text-xs font-semibold uppercase text-muted mb-1 block">WBS</label>
                  <input
                    type="text"
                    value={advFilters.wbs}
                    onChange={(e) => handleAdvFilterChange('wbs', e.target.value)}
                    style={{ width: '100%', padding: '0.4rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-surface)' }}
                  />
                </div>

                <div className="form-group">
                  <label className="text-xs font-semibold uppercase text-muted mb-1 block">BUILDING NUMBER</label>
                  <input
                    type="text"
                    placeholder="e.g. B-42"
                    value={advFilters.buildingNumber}
                    onChange={(e) => handleAdvFilterChange('buildingNumber', e.target.value)}
                    style={{ width: '100%', padding: '0.4rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-surface)' }}
                  />
                </div>

                <div className="form-group">
                  <label className="text-xs font-semibold uppercase text-muted mb-1 block">TITLE (TEMP)</label>
                  <input
                    type="text"
                    value={advFilters.title}
                    onChange={(e) => handleAdvFilterChange('title', e.target.value)}
                    style={{ width: '100%', padding: '0.4rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-surface)' }}
                  />
                </div>

                <div className="form-group">
                  <label className="text-xs font-semibold uppercase text-muted mb-1 block">FUNCTIONAL LOCATION</label>
                  <input
                    type="text"
                    value={advFilters.functionalLocation}
                    onChange={(e) => handleAdvFilterChange('functionalLocation', e.target.value)}
                    style={{ width: '100%', padding: '0.4rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-surface)' }}
                  />
                </div>

                <div className="form-group">
                  <label className="text-xs font-semibold uppercase text-muted mb-1 block">EQUIPMENT NUMBER (TEMP)</label>
                  <input
                    type="text"
                    value={advFilters.equipmentNumber}
                    onChange={(e) => handleAdvFilterChange('equipmentNumber', e.target.value)}
                    style={{ width: '100%', padding: '0.4rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-surface)' }}
                  />
                </div>
              </div>

              <div className="filter-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                  Reset Filters
                </button>
                <button type="submit" className="btn btn-primary">
                  Search with Filters
                </button>
              </div>
            </div>
          )}
        </form>

        {/* Active Filter Chips */}
        {hasActiveFilters && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', padding: '0.5rem 1.5rem', backgroundColor: 'var(--bg-surface-hover)', borderBottom: '1px solid var(--border-color)', alignItems: 'center' }}>
            <span className="text-xs font-semibold text-muted uppercase mr-1">Active Filters:</span>
            {searchQuery && (
              <span className="status-badge" style={{ background: '#3b82f6', color: '#fff', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                Keyword: "{searchQuery}"
                <X size={12} style={{ cursor: 'pointer' }} onClick={() => setSearchQuery('')} />
              </span>
            )}
            {Object.entries(advFilters).map(([k, v]) => v.trim() && (
              <span key={k} className="status-badge" style={{ background: 'var(--color-primary-light)', color: 'var(--color-primary)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                {k}: "{v}"
                <X size={12} style={{ cursor: 'pointer' }} onClick={() => handleAdvFilterChange(k as any, '')} />
              </span>
            ))}
          </div>
        )}

        {/* Table View */}
        <div style={{ overflowX: 'auto', flex: 1 }}>
          {loading ? (
            <div className="no-results-container" style={{ minHeight: '300px' }}>
              <Loader2 className="animate-spin text-primary" size={36} />
              <p className="font-semibold text-base mt-2">Loading documents...</p>
            </div>
          ) : error ? (
            <div className="no-results-container" style={{ minHeight: '300px' }}>
              <AlertCircle size={36} style={{ color: '#ef4444' }} />
              <p className="font-semibold text-base mt-2">{error}</p>
              <button className="btn btn-primary" onClick={fetchFiles} style={{ marginTop: '0.5rem' }}>
                Retry
              </button>
            </div>
          ) : slicedFiles.length === 0 ? (
            <div className="no-results-container">
              <AlertCircle size={36} style={{ opacity: 0.5 }} />
              <p className="font-semibold text-base">No matching drawings found</p>
              <p className="text-xs">Adjust your search keywords or filter values and try again.</p>
              <button className="btn btn-primary" onClick={resetFilters} style={{ marginTop: '0.5rem' }}>
                Reset All Filters
              </button>
            </div>
          ) : (
            <table className="doc-table" style={{ width: '100%' }}>
              <thead>
                <tr>
                  {ALL_COLUMNS.map(col => {
                    const isVisible = visibleColumns.includes(col.key);
                    if (!isVisible) return null;

                    const isSorted = sortColumn === col.key;
                    return (
                      <th 
                        key={col.key} 
                        className="th-sortable" 
                        onClick={() => handleSort(col.key)}
                      >
                        <div className="th-content">
                          <span>{col.label}</span>
                          <span className={`sort-indicator ${isSorted ? 'active' : ''}`}>
                            {isSorted && sortDirection === 'desc' ? (
                              <ChevronDown size={14} />
                            ) : (
                              <ChevronUp size={14} />
                            )}
                          </span>
                        </div>
                      </th>
                    );
                  })}
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {slicedFiles.map(file => (
                  <tr key={file.id}>
                    {visibleColumns.includes('st') && <td>{file.st}</td>}
                    {visibleColumns.includes('document') && (
                      <td className="font-medium text-primary">{file.document}</td>
                    )}
                    {visibleColumns.includes('version') && <td>{file.version}</td>}
                    {visibleColumns.includes('user') && <td>{file.user}</td>}
                    {visibleColumns.includes('building') && <td>{file.building}</td>}
                    {visibleColumns.includes('drawing') && <td>{file.drawing}</td>}
                    {visibleColumns.includes('title') && (
                      <td>
                        <div className="file-title">
                          <FileText size={16} />
                          {file.title}
                        </div>
                      </td>
                    )}
                    {visibleColumns.includes('sub1') && <td>{file.sub1}</td>}
                    {visibleColumns.includes('sub2') && <td>{file.sub2}</td>}
                    {visibleColumns.includes('equipment') && <td>{file.equipment}</td>}
                    {visibleColumns.includes('status') && (
                      <td>
                        <span className={`status-badge ${file.status.toLowerCase()}`}>
                          {file.status}
                        </span>
                      </td>
                    )}
                    {visibleColumns.includes('lastModified') && <td>{file.lastModified}</td>}
                    <td>
                      <div className="action-buttons">
                        <button 
                          className="btn-icon" 
                          onClick={() => navigate(`/files/${file.id}`)} 
                          title="View Details"
                        >
                          <Eye size={18} />
                        </button>
                        <a 
                          href={file.fileUrl || getAssetUrl(file.fileName)}
                          download={file.fileName}
                          className="btn-icon" 
                          title="Download File"
                          style={{ display: 'inline-flex', alignItems: 'center' }}
                        >
                          <Download size={18} />
                        </a>
                        <button 
                          className="btn-icon" 
                          onClick={() => handleDeleteDocument(file)} 
                          title="Delete Document"
                          style={{ color: '#ef4444' }}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Table Footer - Pagination */}
        {totalItems > 0 && (
          <div className="pagination-bar">
            <div className="pagination-left">
              <span>Show</span>
              <select 
                value={rowsPerPage} 
                onChange={(e) => {
                  setRowsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
              >
                <option value={5}>5 rows</option>
                <option value={10}>10 rows</option>
                <option value={25}>25 rows</option>
                <option value={50}>50 rows</option>
              </select>
              <span>
                Showing {Math.min((activePage - 1) * rowsPerPage + 1, totalItems)} to{' '}
                {Math.min(activePage * rowsPerPage, totalItems)} of {totalItems} files
              </span>
            </div>

            <div className="pagination-right">
              <button 
                className="page-btn" 
                onClick={() => setCurrentPage(1)} 
                disabled={activePage === 1}
                title="First Page"
              >
                <ChevronsLeft size={16} />
              </button>
              <button 
                className="page-btn" 
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))} 
                disabled={activePage === 1}
                title="Previous Page"
              >
                <ChevronLeft size={16} />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map(pageNum => (
                <button 
                  key={pageNum} 
                  className={`page-btn ${activePage === pageNum ? 'active' : ''}`}
                  onClick={() => setCurrentPage(pageNum)}
                >
                  {pageNum}
                </button>
              ))}

              <button 
                className="page-btn" 
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))} 
                disabled={activePage === totalPages}
                title="Next Page"
              >
                <ChevronRight size={16} />
              </button>
              <button 
                className="page-btn" 
                onClick={() => setCurrentPage(totalPages)} 
                disabled={activePage === totalPages}
                title="Last Page"
              >
                <ChevronsRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DocumentList;
