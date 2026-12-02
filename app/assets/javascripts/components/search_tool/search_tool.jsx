import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import Loading from '../common/loading.jsx';
import SearchHelpModal from './search_help_modal.jsx';
import request, { ensureOk } from '../../utils/request';

const VALID_SCOPES = ['all', 'campaigns', 'programs'];

const normalizeScope = (value) => {
  return VALID_SCOPES.includes(value) ? value : 'all';
};

const SearchTool = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialScope = normalizeScope(searchParams.get('scope'));

  const [inputValue, setInputValue] = useState(initialQuery);
  const [scope, setScope] = useState(initialScope);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showHelpModal, setShowHelpModal] = useState(false);

  const requestIdRef = useRef(0);

  const executeSearch = useCallback(async (queryText, searchScope) => {
    const trimmed = queryText.trim();
    const currentRequestId = requestIdRef.current + 1;
    requestIdRef.current = currentRequestId;

    if (!trimmed) {
      setActiveQuery('');
      setResults(null);
      setError(null);
      setLoading(false);
      return;
    }

    setActiveQuery(trimmed);
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({ q: trimmed, scope: searchScope });
      const response = await request(`/search_tool/results?${params.toString()}`);
      await ensureOk(response, 'SearchTool');
      const data = await response.json();

      if (requestIdRef.current === currentRequestId) {
        setResults(data);
        setLoading(false);
      }
    } catch (_err) {
      if (requestIdRef.current === currentRequestId) {
        setError(I18n.t('search_tool.error_loading'));
        setResults(null);
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (initialQuery.trim()) {
      executeSearch(initialQuery, initialScope);
    }
  }, []);

  const updateUrlParams = (queryText, searchScope) => {
    const trimmed = queryText.trim();
    if (!trimmed) {
      setSearchParams({});
      return;
    }
    const nextParams = { q: trimmed };
    if (searchScope !== 'all') {
      nextParams.scope = searchScope;
    }
    setSearchParams(nextParams);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    updateUrlParams(inputValue, scope);
    executeSearch(inputValue, scope);
  };

  const handleScopeChange = (nextScope) => {
    setScope(nextScope);
    if (activeQuery) {
      updateUrlParams(activeQuery, nextScope);
      executeSearch(activeQuery, nextScope);
    }
  };

  const handleClear = () => {
    requestIdRef.current += 1;
    setInputValue('');
    setActiveQuery('');
    setResults(null);
    setError(null);
    setLoading(false);
    setSearchParams({});
  };

  const campaigns = results?.campaigns || [];
  const programs = results?.programs || [];
  const totalCount = campaigns.length + programs.length;
  const showCampaigns = scope === 'all' || scope === 'campaigns';
  const showPrograms = scope === 'all' || scope === 'programs';

  return (
    <div className="search-tool-page container">
      <header className="search-tool-header">
        <h1>{I18n.t('search_tool.title')}</h1>
      </header>

      <section className="search-tool-controls">
        <form className="search-tool-form" onSubmit={handleSubmit} role="search">
          <div className="search-tool-input-row">
            <div className="search-tool-input-wrapper">
              <input
                id="search-tool-input"
                type="text"
                className="search-tool-input"
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                placeholder={I18n.t('search_tool.placeholder')}
                aria-label={I18n.t('search_tool.placeholder')}
              />
            </div>

            <button
              type="button"
              className="search-tool-help-button"
              onClick={() => setShowHelpModal(true)}
              aria-label={I18n.t('search_tool.help_button_label')}
              title={I18n.t('search_tool.help_button_label')}
            >
              <span className="tooltip-indicator" aria-hidden="true" />
            </button>

            <button type="submit" className="button dark search-tool-submit">
              {I18n.t('search_tool.search_button')}
            </button>

            {(inputValue || activeQuery) && (
              <button
                type="button"
                className="button search-tool-clear"
                onClick={handleClear}
              >
                {I18n.t('search_tool.clear_button')}
              </button>
            )}
          </div>

          <div className="search-tool-scope" role="radiogroup" aria-label={I18n.t('search_tool.scope_label')}>
            <span className="search-tool-scope-label">{I18n.t('search_tool.scope_label')}:</span>
            {VALID_SCOPES.map(option => (
              <label key={option} className="search-tool-scope-option">
                <input
                  type="radio"
                  name="search-tool-scope"
                  value={option}
                  checked={scope === option}
                  onChange={() => handleScopeChange(option)}
                />
                <span>{I18n.t(`search_tool.scope_${option}`)}</span>
              </label>
            ))}
          </div>
        </form>
      </section>

      {loading && <Loading />}

      {error && (
        <div className="search-tool-error" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && results && (
        <section className="search-tool-results">
          {(results.included_terms.length > 0 || results.excluded_terms.length > 0) && (
            <div className="search-tool-terms-summary">
              {results.included_terms.length > 0 && (
                <div className="search-tool-term-group">
                  <span className="search-tool-term-label">{I18n.t('search_tool.included_label')}</span>
                  {results.included_terms.map(term => (
                    <span key={`inc-${term}`} className="search-tool-pill search-tool-pill--include">
                      {term}
                    </span>
                  ))}
                </div>
              )}
              {results.excluded_terms.length > 0 && (
                <div className="search-tool-term-group">
                  <span className="search-tool-term-label">{I18n.t('search_tool.excluded_label')}</span>
                  {results.excluded_terms.map(term => (
                    <span key={`exc-${term}`} className="search-tool-pill search-tool-pill--exclude">
                      -{term}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {totalCount === 0 ? (
            <p className="search-tool-empty">
              {I18n.t('search_tool.no_results', { query: activeQuery })}
            </p>
          ) : (
            <div className="search-tool-results-groups">
              {showCampaigns && campaigns.length > 0 && (
                <div className="search-tool-group" data-testid="campaigns-results">
                  <h2>
                    {I18n.t('search_tool.campaigns_heading')} ({campaigns.length})
                  </h2>
                  <ul className="search-tool-list">
                    {campaigns.map(campaign => (
                      <li key={`campaign-${campaign.id}`} className="search-tool-item">
                        <a href={campaign.url} className="search-tool-item-title">
                          {campaign.title}
                        </a>
                        {campaign.description && (
                          <p className="search-tool-item-description">{campaign.description}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {showPrograms && programs.length > 0 && (
                <div className="search-tool-group" data-testid="programs-results">
                  <h2>
                    {I18n.t('search_tool.programs_heading')} ({programs.length})
                  </h2>
                  <ul className="search-tool-list">
                    {programs.map(program => (
                      <li key={`program-${program.id}`} className="search-tool-item">
                        <a href={program.url} className="search-tool-item-title">
                          {program.title}
                        </a>
                        {(program.school || program.term) && (
                          <div className="search-tool-item-meta">
                            {[program.school, program.term].filter(Boolean).join(' / ')}
                          </div>
                        )}
                        {program.description && (
                          <p className="search-tool-item-description">{program.description}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {showHelpModal && (
        <SearchHelpModal onClose={() => setShowHelpModal(false)} />
      )}
    </div>
  );
};

export default SearchTool;
