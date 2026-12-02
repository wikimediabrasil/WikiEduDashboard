# frozen_string_literal: true

#= Controller for standalone public Search Tool
class SearchToolController < ApplicationController
  def index; end

  def results
    @query = params[:q].to_s
    @search = SearchCampaignsAndPrograms.new(
      query: @query,
      scope: params[:scope]
    )
  end
end
