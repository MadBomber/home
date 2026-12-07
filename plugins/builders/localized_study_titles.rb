# Template helper: `localized_study_titles(slug, titles)` is a study's titles
# data (src/_data/{slug}/study_titles.json: week and day titles, and each day's
# reading) in the language of the page being rendered. The English file is the
# base; on a page in another language, every title and reading that the
# study's own pages in that language carry replaces the English one. The
# journal and its print page read this, so a Spanish journal heads its entries
# with the Spanish titles and readings.
class Builders::LocalizedStudyTitles < SiteBuilder
  # The merge itself, free of the site. `titles` is the English data as plain
  # hashes; `pages` lists each translated page's front matter as a hash with
  # "week", "day", "type", "title" and "reading". Overviews (a week, no day, no
  # type) give the week's title; day pages give the day's title and reading.
  def self.merge(titles, pages)
    merged = JSON.parse(JSON.generate(titles || {}))
    pages.each do |page|
      next unless page["week"]

      week = (merged[page["week"].to_s] ||= {})
      if page["day"]
        day = ((week["days"] ||= {})[page["day"].to_s] ||= {})
        day["title"] = page["title"] if page["title"]
        day["reading"] = page["reading"] if page["reading"]
      elsif page["type"].nil? && page["title"]
        week["title"] = page["title"]
      end
    end
    merged
  end

  def build
    helper :localized_study_titles
  end

  def localized_study_titles(slug, titles)
    current = helpers.site
    locale  = current.locale.to_s
    return titles if slug.nil? || locale == current.config.default_locale.to_s

    current.tmp_cache[:"localized_study_titles_#{slug}_#{locale}"] ||= self.class.merge(
      titles,
      current.resources
        .select { |r| r.data[:study_slug] == slug && r.data[:locale].to_s == locale }
        .map { |r| %w[week day type title reading].to_h { |k| [k, r.data[k.to_sym]] } }
    )
  end
end
