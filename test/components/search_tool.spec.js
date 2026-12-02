import '../testHelper';

const { TextEncoder, TextDecoder } = require('util');

global.TextEncoder = global.TextEncoder || TextEncoder;
global.TextDecoder = global.TextDecoder || TextDecoder;
global.IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('../../app/assets/javascripts/utils/request', () => {
  const mockRequest = jest.fn();
  const mockEnsureOk = jest.fn(async response => response);
  return {
    __esModule: true,
    default: mockRequest,
    ensureOk: mockEnsureOk
  };
});

const React = require('react');
const { createRoot } = require('react-dom/client');
const { act } = require('react-dom/test-utils');
const { MemoryRouter } = require('react-router-dom');
const request = require('../../app/assets/javascripts/utils/request').default;
const SearchTool = require('../../app/assets/javascripts/components/search_tool/search_tool.jsx').default;

const mockJsonResponse = payload => Promise.resolve({
  ok: true,
  json: () => Promise.resolve(payload)
});

describe('SearchTool', () => {
  let container;
  let root;

  beforeEach(() => {
    request.mockReset();
    container = document.createElement('div');
    document.body.appendChild(container);
    act(() => {
      root = createRoot(container);
    });
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  const renderTool = (initialEntry = '/search_tool') => {
    act(() => {
      root.render(
        <MemoryRouter initialEntries={[initialEntry]}>
          <SearchTool />
        </MemoryRouter>
      );
    });
  };

  const setInput = (value) => {
    const input = container.querySelector('#search-tool-input');
    const setValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    act(() => {
      setValue.call(input, value);
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
  };

  const submitForm = async () => {
    const form = container.querySelector('form.search-tool-form');
    await act(async () => {
      form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
    });
  };

  test('submits a search with exclusion terms and renders matching campaigns and programs', async () => {
    request.mockImplementationOnce(() => mockJsonResponse({
      query: 'Brazil -futebol',
      scope: 'all',
      included_terms: ['brazil'],
      excluded_terms: ['futebol'],
      campaigns: [
        {
          id: 1,
          title: 'Brazil History Campaign',
          slug: 'brazil_history',
          description: 'History articles',
          url: '/campaigns/brazil_history'
        }
      ],
      programs: [
        {
          id: 2,
          title: 'Brazil Art Program',
          slug: 'USP/Brazil_Art_(2026)',
          school: 'USP',
          term: '2026',
          description: 'Art articles',
          url: '/courses/USP/Brazil_Art_(2026)'
        }
      ]
    }));

    renderTool();
    setInput('Brazil -futebol');
    await submitForm();

    expect(request).toHaveBeenCalledWith('/search_tool/results?q=Brazil+-futebol&scope=all');
    expect(container.textContent).toContain('Brazil History Campaign');
    expect(container.textContent).toContain('Brazil Art Program');
    expect(container.textContent).toContain('-futebol');
  });

  test('opens and closes the search instructions modal via the help icon', () => {
    renderTool();

    expect(container.querySelector('[role="dialog"]')).toBeNull();

    const helpButton = container.querySelector('.search-tool-help-button');
    act(() => {
      helpButton.click();
    });

    const dialog = container.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog.textContent).toContain('Brazil -futebol');

    const closeButton = dialog.querySelector('.search-tool-help-footer button');
    act(() => {
      closeButton.click();
    });

    expect(container.querySelector('[role="dialog"]')).toBeNull();
  });

  test('closes the help modal when Escape is pressed', () => {
    renderTool();

    act(() => {
      container.querySelector('.search-tool-help-button').click();
    });
    expect(container.querySelector('[role="dialog"]')).not.toBeNull();

    act(() => {
      document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' }));
    });
    expect(container.querySelector('[role="dialog"]')).toBeNull();
  });

  test('re-queries when switching scope radio button', async () => {
    request
      .mockImplementationOnce(() => mockJsonResponse({
        query: 'Brazil',
        scope: 'all',
        included_terms: ['brazil'],
        excluded_terms: [],
        campaigns: [{ id: 1, title: 'Brazil Campaign', slug: 'brazil', description: '', url: '/campaigns/brazil' }],
        programs: []
      }))
      .mockImplementationOnce(() => mockJsonResponse({
        query: 'Brazil',
        scope: 'campaigns',
        included_terms: ['brazil'],
        excluded_terms: [],
        campaigns: [{ id: 1, title: 'Brazil Campaign', slug: 'brazil', description: '', url: '/campaigns/brazil' }],
        programs: []
      }));

    renderTool();
    setInput('Brazil');
    await submitForm();

    const campaignsRadio = container.querySelector('input[type="radio"][value="campaigns"]');
    await act(async () => {
      campaignsRadio.click();
    });

    expect(request).toHaveBeenLastCalledWith('/search_tool/results?q=Brazil&scope=campaigns');
  });
});
