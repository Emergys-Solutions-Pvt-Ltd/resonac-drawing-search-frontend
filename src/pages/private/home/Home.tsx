import React, { useState, useEffect } from 'react';
import { Search, ChevronDown, ChevronUp, FileText, Clock, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { 
  getLastSearchedItems, 
  getLastViewedItems, 
  getMostSearchedItems, 
  recordSearchItem,
  type HistoryItem 
} from '../../../utils/localStorageService';
import './Home.css';

const Home: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const navigate = useNavigate();

  // History State
  const [lastSearched, setLastSearched] = useState<HistoryItem[]>([]);
  const [lastViewed, setLastViewed] = useState<HistoryItem[]>([]);
  const [mostSearched, setMostSearched] = useState<HistoryItem[]>([]);

  // Advanced Filters State
  const [filters, setFilters] = useState({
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

  // Load dynamic history on mount
  useEffect(() => {
    setLastSearched(getLastSearchedItems());
    setLastViewed(getLastViewedItems());
    setMostSearched(getMostSearchedItems());
  }, []);

  const handleFilterChange = (field: keyof typeof filters, value: string) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const queryParts: string[] = [];

    if (searchQuery.trim()) {
      queryParts.push(`q=${encodeURIComponent(searchQuery.trim())}`);
      recordSearchItem(searchQuery.trim());
    }

    Object.entries(filters).forEach(([key, val]) => {
      if (val.trim()) {
        queryParts.push(`${encodeURIComponent(key)}=${encodeURIComponent(val.trim())}`);
        recordSearchItem(val.trim());
      }
    });

    const queryString = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
    navigate(`/files${queryString}`);
  };

  const handleReset = () => {
    setSearchQuery('');
    setFilters({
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
  };

  const handleItemClick = (item: HistoryItem) => {
    recordSearchItem(item);
    if (item.id) {
      navigate(`/files/${item.id}`);
    } else {
      navigate(`/files?q=${encodeURIComponent(item.code)}`);
    }
  };

  const handleViewedClick = (item: HistoryItem) => {
    if (item.id) {
      navigate(`/files/${item.id}`);
    } else {
      navigate(`/files?q=${encodeURIComponent(item.code)}`);
    }
  };

  return (
    <div className="home-container">
      <div className="search-section">
        <h1 className="search-title">Find Drawings Fast</h1>
        <p className="search-subtitle">Search across thousands of engineering documents and files.</p>

        <form onSubmit={handleSearch} onReset={handleReset} className="search-form">
          <div className="search-input-wrapper">
            <div className="search-input-container">
              <Search className="search-icon" size={24} />
              <input
                type="text"
                className="search-input"
                placeholder="Enter drawing number, title, or keywords..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <div className="search-tooltip-container">
                <div className="search-tooltip-content card">
                  <div className="tooltip-title">Search Patterns</div>
                  <div className="tooltip-item">
                    <span className="tooltip-pattern">Start with:</span>
                    <code className="tooltip-code">*keyword</code>
                  </div>
                  <div className="tooltip-item">
                    <span className="tooltip-pattern">End with:</span>
                    <code className="tooltip-code">keyword*</code>
                  </div>
                  <div className="tooltip-item">
                    <span className="tooltip-pattern">Contains:</span>
                    <code className="tooltip-code">*keyword*</code>
                  </div>
                </div>
              </div>
            </div>
            <button type="submit" className="btn btn-primary search-btn">Search</button>
          </div>

          <button
            type="button"
            className="advanced-toggle"
            onClick={() => setShowAdvanced(!showAdvanced)}
          >
            {showAdvanced ? 'Hide Advanced Filters' : 'Advanced Search / Filters'}
            {showAdvanced ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {showAdvanced && (
            <div className="advanced-filters card">
              <div className="filter-grid">
                <div className="form-group">
                  <label>MANUFACTURER</label>
                  <input
                    type="text"
                    placeholder="e.g. Acme Corp"
                    value={filters.manufacturer}
                    onChange={(e) => handleFilterChange('manufacturer', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>AUTHOR</label>
                  <input
                    type="text"
                    placeholder="e.g. John Doe"
                    value={filters.author}
                    onChange={(e) => handleFilterChange('author', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>DRAWING NUMBER</label>
                  <input
                    type="text"
                    placeholder="e.g. DWG-1001"
                    value={filters.drawingNumber}
                    onChange={(e) => handleFilterChange('drawingNumber', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>DISCIPLINE CODE</label>
                  <input
                    type="text"
                    placeholder="e.g. MECH"
                    value={filters.disciplineCode}
                    onChange={(e) => handleFilterChange('disciplineCode', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>SUBTITLE 1</label>
                  <input
                    type="text"
                    value={filters.sub1}
                    onChange={(e) => handleFilterChange('sub1', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>SUBTITLE 2</label>
                  <input
                    type="text"
                    value={filters.sub2}
                    onChange={(e) => handleFilterChange('sub2', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>COST CENTER</label>
                  <input
                    type="text"
                    placeholder="e.g. 50012"
                    value={filters.costCenter}
                    onChange={(e) => handleFilterChange('costCenter', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>WBS</label>
                  <input
                    type="text"
                    value={filters.wbs}
                    onChange={(e) => handleFilterChange('wbs', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>BUILDING NUMBER</label>
                  <input
                    type="text"
                    placeholder="e.g. B-42"
                    value={filters.buildingNumber}
                    onChange={(e) => handleFilterChange('buildingNumber', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>TITLE (TEMP)</label>
                  <input
                    type="text"
                    value={filters.title}
                    onChange={(e) => handleFilterChange('title', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>FUNCTIONAL LOCATION</label>
                  <input
                    type="text"
                    value={filters.functionalLocation}
                    onChange={(e) => handleFilterChange('functionalLocation', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>EQUIPMENT NUMBER (TEMP)</label>
                  <input
                    type="text"
                    value={filters.equipmentNumber}
                    onChange={(e) => handleFilterChange('equipmentNumber', e.target.value)}
                  />
                </div>
              </div>

              <div className="filter-actions">
                <button type="reset" className="btn btn-secondary filter-btn-reset">Reset Filters</button>
                <button type="submit" className="btn btn-primary filter-btn-search">Search with Filters</button>
              </div>
            </div>
          )}
        </form>
      </div>

      {/* Dashboard Cards matching screenshot */}
      <div className="dashboard-grid">
        <div className="dashboard-card card">
          <h3 className="card-header"><Clock size={18} /> Last Searched Items</h3>
          <ul className="item-list">
            {lastSearched.map((item, idx) => (
              <li key={`${item.code}-${idx}`} onClick={() => handleItemClick(item)}>
                <FileText size={16} /> {item.code} - {item.title}
              </li>
            ))}
          </ul>
        </div>

        <div className="dashboard-card card">
          <h3 className="card-header"><FileText size={18} /> Last Viewed</h3>
          <ul className="item-list">
            {lastViewed.map((item, idx) => (
              <li key={`${item.code}-${idx}`} onClick={() => handleViewedClick(item)}>
                <FileText size={16} /> {item.code} - {item.title}
              </li>
            ))}
          </ul>
        </div>

        <div className="dashboard-card card">
          <h3 className="card-header"><TrendingUp size={18} /> Most Searched</h3>
          <ul className="item-list">
            {mostSearched.map((item, idx) => (
              <li key={`${item.code}-${idx}`} onClick={() => handleItemClick(item)}>
                <FileText size={16} /> {item.code} - {item.title}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Home;
