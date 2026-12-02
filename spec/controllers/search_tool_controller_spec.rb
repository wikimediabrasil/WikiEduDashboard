# frozen_string_literal: true

require 'rails_helper'

describe SearchToolController, type: :controller do
  render_views

  describe '#index' do
    it 'is publicly accessible without authentication' do
      get :index
      expect(response.status).to eq(200)
    end
  end

  describe '#results' do
    let!(:matching_campaign) do
      create(:campaign,
             title: 'Brazil Wiki Campaign',
             slug: 'brazil_wiki',
             description: 'Culture in Brazil')
    end
    let!(:excluded_campaign) do
      create(:campaign,
             title: 'Brazil Futebol Campaign',
             slug: 'brazil_futebol',
             description: 'Futebol articles')
    end
    let!(:matching_course) do
      create(:course,
             title: 'Brazil Education Program',
             slug: 'UFRJ/Brazil_Education_(2026)',
             school: 'UFRJ',
             term: '2026',
             private: false)
    end
    let!(:private_course) do
      create(:course,
             title: 'Brazil Secret Program',
             slug: 'UFRJ/Brazil_Secret_(2026)',
             school: 'UFRJ',
             term: '2026',
             private: true)
    end

    it 'returns filtered JSON results publicly without authentication' do
      get :results, params: { q: 'Brazil -futebol', scope: 'all' }, format: :json
      expect(response.status).to eq(200)

      body = JSON.parse(response.body)
      expect(body['included_terms']).to eq(['brazil'])
      expect(body['excluded_terms']).to eq(['futebol'])

      campaign_slugs = body['campaigns'].map { |c| c['slug'] }
      expect(campaign_slugs).to include(matching_campaign.slug)
      expect(campaign_slugs).not_to include(excluded_campaign.slug)

      program_slugs = body['programs'].map { |p| p['slug'] }
      expect(program_slugs).to include(matching_course.slug)
      expect(program_slugs).not_to include(private_course.slug)
    end
  end
end
