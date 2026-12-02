# frozen_string_literal: true

json.query @query
json.scope @search.scope
json.included_terms @search.included_terms
json.excluded_terms @search.excluded_terms

json.campaigns @search.campaigns do |campaign|
  json.call(campaign, :id, :title, :slug, :description)
  json.url "/campaigns/#{campaign.slug}"
end

json.programs @search.programs do |course|
  json.call(course, :id, :title, :slug, :school, :term, :description)
  json.url "/courses/#{course.slug}"
end
