import React from 'react';
import PropTypes from 'prop-types';
import Modal from '../common/modal.jsx';

const SearchHelpModal = ({ onClose }) => {
  return (
    <Modal
      modalClass="search-tool-help-modal"
      ariaLabelledBy="search-help-modal-title"
      onClose={onClose}
    >
      <div className="container">
        <div className="wizard__panel active search-tool-help-panel">
          <div className="search-tool-help-header">
            <h3 id="search-help-modal-title">
              {I18n.t('search_tool.help_modal.title')}
            </h3>
            <button
              type="button"
              className="icon-close search-tool-help-close-icon"
              onClick={onClose}
              aria-label={I18n.t('metrics.close_modal')}
            />
          </div>

          <div className="search-tool-help-body">
            <h4>{I18n.t('search_tool.help_modal.basic_heading')}</h4>
            <p>{I18n.t('search_tool.help_modal.basic_body')}</p>

            <h4>{I18n.t('search_tool.help_modal.exclude_heading')}</h4>
            <p>{I18n.t('search_tool.help_modal.exclude_body')}</p>

            <h4>{I18n.t('search_tool.help_modal.example_heading')}</h4>
            <div className="search-tool-help-example">
              <code>{I18n.t('search_tool.help_modal.example_query')}</code>
              <p>{I18n.t('search_tool.help_modal.example_description')}</p>
            </div>

            <h4>{I18n.t('search_tool.help_modal.phrases_heading')}</h4>
            <p>{I18n.t('search_tool.help_modal.phrases_body')}</p>
          </div>

          <div className="search-tool-help-footer">
            <button
              type="button"
              className="button dark"
              onClick={onClose}
            >
              {I18n.t('metrics.close_modal')}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

SearchHelpModal.propTypes = {
  onClose: PropTypes.func.isRequired
};

export default SearchHelpModal;
