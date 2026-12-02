# frozen_string_literal: true

class SearchCampaignsAndPrograms
  DEFAULT_LIMIT = 50
  VALID_SCOPES = %w[all campaigns programs].freeze
  CAMPAIGN_FIELDS = %w[title slug description].freeze
  PROGRAM_FIELDS = %w[title slug school term description].freeze
  TOKEN_PATTERN = /-?"[^"]+"|\S+/

  attr_reader :campaigns, :programs, :included_terms, :excluded_terms, :scope

  def initialize(query:, scope: 'all', limit: DEFAULT_LIMIT)
    @query = query.to_s.strip
    @scope = VALID_SCOPES.include?(scope.to_s) ? scope.to_s : 'all'
    @limit = limit
    @included_terms = []
    @excluded_terms = []
    @campaigns = []
    @programs = []
    perform
  end

  private

  def perform
    parse_query
    return if @included_terms.empty? && @excluded_terms.empty?

    @campaigns = search_campaigns if search_campaigns?
    @programs = search_programs if search_programs?
  end

  def parse_query
    @query.scan(TOKEN_PATTERN).each do |token|
      classify_token(token)
    end
    @included_terms.uniq!
    @excluded_terms.uniq!
  end

  def classify_token(token)
    if token.start_with?('-')
      term = clean_term(token.delete_prefix('-'))
      @excluded_terms << term unless term.empty?
    else
      term = clean_term(token)
      @included_terms << term unless term.empty?
    end
  end

  def clean_term(raw)
    raw.delete_prefix('"').delete_suffix('"').strip.downcase
  end

  def search_campaigns?
    %w[all campaigns].include?(@scope)
  end

  def search_programs?
    %w[all programs].include?(@scope)
  end

  def search_campaigns
    relation = Campaign.order(created_at: :desc)
    apply_filters(relation, CAMPAIGN_FIELDS).limit(@limit).to_a
  end

  def search_programs
    relation = Course.nonprivate.order(created_at: :desc)
    apply_filters(relation, PROGRAM_FIELDS).limit(@limit).to_a
  end

  def apply_filters(relation, fields)
    relation = apply_included_terms(relation, fields)
    apply_excluded_terms(relation, fields)
  end

  def apply_included_terms(relation, fields)
    @included_terms.reduce(relation) do |scope_rel, term|
      pattern = like_pattern(term)
      clause = fields.map { |f| "LOWER(COALESCE(#{f}, '')) LIKE ?" }.join(' OR ')
      scope_rel.where(clause, *Array.new(fields.size, pattern))
    end
  end

  def apply_excluded_terms(relation, fields)
    @excluded_terms.reduce(relation) do |scope_rel, term|
      pattern = like_pattern(term)
      clause = fields.map { |f| "LOWER(COALESCE(#{f}, '')) NOT LIKE ?" }.join(' AND ')
      scope_rel.where(clause, *Array.new(fields.size, pattern))
    end
  end

  def like_pattern(term)
    "%#{ActiveRecord::Base.sanitize_sql_like(term)}%"
  end
end
