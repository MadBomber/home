import { GROUP_KEY } from "./storage-keys.js"
import { entryText } from "./journal-entry.js"
import { loadMessages } from "./messages.js"

// --- Storage keys ---

function getStoragePrefix() {
  try {
    const el = document.getElementById("study-config-data")
    if (!el) return "bst"
    return JSON.parse(el.textContent).storage_prefix || "bst"
  } catch { return "bst" }
}

// The journal is per-study; the group is not. Deriving a group key from the
// prefix read a key the settings page never writes, so the share button saw an
// empty group on every study page and bounced the reader to settings.
function getJournalKey() { return `${getStoragePrefix()}_journal` }

function getStudySlug() {
  try {
    const el = document.getElementById("study-slug-data")
    if (!el) return ""
    return JSON.parse(el.textContent) || ""
  } catch { return "" }
}

// An excerpt, not the whole entry — the journal is private by default and
// the share button should not quietly mail all of it.
function entryExcerpt(entry, limit = 280) {
  const text = entryText(entry).trim()
  if (text.length <= limit) return text
  return `${text.slice(0, limit).trimEnd()}…`
}

function getGroupMembers() {
  try { return JSON.parse(localStorage.getItem(GROUP_KEY) || "[]") } catch { return [] }
}

function buildMailtoLink() {
  const members = getGroupMembers()
  if (members.length === 0) return null

  const emails = members.map(m => m.email).join(",")

  const article = document.querySelector("article[data-week]")
  const pageTitle = document.querySelector("h1")
  const { msg } = loadMessages("share-messages")
  let subject = msg("subject")

  if (article) {
    const week = article.dataset.week
    const day = article.dataset.day
    const title = pageTitle ? pageTitle.textContent.trim() : ""

    if (day) {
      subject = msg("subject_day", { week, day })
    } else if (article.dataset.type === "discussion") {
      subject = msg("subject_discussion", { week })
    } else {
      subject = msg("subject_overview", { week })
    }
    if (title) subject += ` — ${title}`
  } else if (pageTitle) {
    subject = msg("subject_page", { title: pageTitle.textContent.trim() })
  }

  const parts = []
  parts.push(document.title || msg("subject"))
  parts.push(window.location.href)
  parts.push("")

  // Include an excerpt of the journal entry for this day, if there is one
  if (article && article.dataset.week && article.dataset.day) {
    try {
      const journal = JSON.parse(localStorage.getItem(getJournalKey()) || "{}")
      const key = `w${article.dataset.week}-d${article.dataset.day}`
      const excerpt = entryExcerpt(journal[key])
      if (excerpt) {
        parts.push(msg("from_journal"))
        parts.push(excerpt)
        parts.push("")
      }
    } catch {}
  }

  parts.push("---")
  parts.push("")

  const body = parts.join("\n")
  return `mailto:${emails}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

function handleShareClick(e) {
  const members = getGroupMembers()
  if (members.length === 0) {
    e.preventDefault()
    const basePath = document.body?.dataset?.basePath || ""
    const studySlug = getStudySlug()
    // Both settings pages exist in every language, under the page's prefix.
    const lang = document.documentElement.lang || "en"
    const langPrefix = lang === "en" ? "" : `/${lang}`
    const settingsPath = studySlug
      ? `${basePath}${langPrefix}/${studySlug}/group-settings/`
      : `${basePath}${langPrefix}/settings/#group-members`
    window.location.href = settingsPath
    return
  }

  const href = buildMailtoLink()
  if (href) {
    e.preventDefault()
    window.location.href = href
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const shareBtn = document.getElementById("toolbar-share-email")
  if (shareBtn) {
    shareBtn.addEventListener("click", handleShareClick)
  }
})
