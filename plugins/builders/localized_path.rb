# Template helper: `localized_path("/ntc1y/section-01/")` is that page's
# address in the language of the page being rendered, when the page exists in
# that language, and the path unchanged otherwise. On a Spanish page it gives
# "/es/ntc1y/section-01/"; "/ntc1y/quiz/" stays English until a Spanish quiz
# page exists. Pass the result to relative_url like any other site path.
class Builders::LocalizedPath < SiteBuilder
  # The decision itself, free of the site: `prefix` is "" for the default
  # locale or "/es" for Spanish, and `urls` is the set of every page's path.
  def self.localize(path, prefix, urls)
    return path if prefix.empty?

    candidate = "#{prefix}#{path}"
    urls.include?(candidate) ? candidate : path
  end

  def build
    helper :localized_path
  end

  def localized_path(path)
    current = helpers.site
    self.class.localize(path, locale_prefix(current), page_paths(current))
  end

  private

  def locale_prefix(current)
    current.locale.to_sym == current.config.default_locale.to_sym ? "" : "/#{current.locale}"
  end

  # Every page's path without base_path, built once per build. tmp_cache is
  # wiped on each site reset, so a watch rebuild never sees stale paths.
  def page_paths(current)
    current.tmp_cache[:localized_path_urls] ||= current.resources.to_set do |r|
      r.relative_url.to_s.delete_prefix(current.base_path.to_s.chomp("/"))
    end
  end
end
