# frozen_string_literal: true

require 'rails_helper'

describe SearchCampaignsAndPrograms do
  let!(:brazil_history_campaign) do
    create(:campaign,
           title: 'Brazil History Campaign',
           slug: 'brazil_history',
           description: 'Editing articles about Brazilian history')
  end
  let!(:brazil_futebol_campaign) do
    create(:campaign,
           title: 'Brazil Futebol Campaign',
           slug: 'brazil_futebol',
           description: 'Sports and futebol in Brazil')
  end
  let!(:brazil_nil_desc_campaign) do
    create(:campaign,
           title: 'Brazil Science Campaign',
           slug: 'brazil_science',
           description: nil)
  end
  let!(:brazil_art_course) do
    create(:course,
           title: 'Brazil Art Program',
           slug: 'USP/Brazil_Art_(2026)',
           school: 'USP',
           term: '2026',
           description: 'Art in Brazil',
           private: false)
  end
  let!(:brazil_futebol_course) do
    create(:course,
           title: 'Brazil Sports Program',
           slug: 'USP/Brazil_Sports_(2026)',
           school: 'USP',
           term: '2026',
           description: 'Covering futebol and athletics',
           private: false)
  end
  let!(:private_brazil_course) do
    create(:course,
           title: 'Brazil Private Program',
           slug: 'USP/Brazil_Private_(2026)',
           school: 'USP',
           term: '2026',
           description: 'Should not appear in public search',
           private: true)
  end

  it 'returns empty results for a blank query' do
    result = described_class.new(query: '   ')
    expect(result.campaigns).to eq([])
    expect(result.programs).to eq([])
  end

  it 'matches campaigns and public programs for a standard query' do
    result = described_class.new(query: 'Brazil')
    expect(result.campaigns).to include(
      brazil_history_campaign, brazil_futebol_campaign, brazil_nil_desc_campaign
    )
    expect(result.programs).to include(brazil_art_course, brazil_futebol_course)
  end

  it 'never returns private courses' do
    result = described_class.new(query: 'Brazil')
    expect(result.programs).not_to include(private_brazil_course)
  end

  it 'excludes items containing hyphen-prefixed words (reverse search)' do
    result = described_class.new(query: 'Brazil -futebol')
    expect(result.included_terms).to eq(['brazil'])
    expect(result.excluded_terms).to eq(['futebol'])
    expect(result.campaigns).to include(brazil_history_campaign, brazil_nil_desc_campaign)
    expect(result.campaigns).not_to include(brazil_futebol_campaign)
    expect(result.programs).to include(brazil_art_course)
    expect(result.programs).not_to include(brazil_futebol_course)
  end

  it 'matches and excludes case-insensitively' do
    result = described_class.new(query: 'BRAZIL -FUTEBOL')
    expect(result.campaigns).to include(brazil_history_campaign)
    expect(result.campaigns).not_to include(brazil_futebol_campaign)
  end

  it 'supports quoted phrases for inclusion and exclusion' do
    result = described_class.new(query: '"Brazil History" -"Brazilian history"')
    expect(result.included_terms).to eq(['brazil history'])
    expect(result.excluded_terms).to eq(['brazilian history'])
    expect(result.campaigns).to eq([])
  end

  it 'restricts results to campaigns when scope is campaigns' do
    result = described_class.new(query: 'Brazil -futebol', scope: 'campaigns')
    expect(result.campaigns).to include(brazil_history_campaign)
    expect(result.programs).to eq([])
  end

  it 'restricts results to programs when scope is programs' do
    result = described_class.new(query: 'Brazil -futebol', scope: 'programs')
    expect(result.campaigns).to eq([])
    expect(result.programs).to include(brazil_art_course)
  end

  it 'ignores bare hyphen tokens' do
    result = described_class.new(query: 'Brazil -')
    expect(result.included_terms).to eq(['brazil'])
    expect(result.excluded_terms).to eq([])
  end
end
