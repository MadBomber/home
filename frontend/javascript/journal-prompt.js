// Single source of truth for the journal entry prompt: the ghost text shown in
// an empty entry box, and the optional set of headings a reader can drop into
// an entry to organize it. settings.js lets the reader choose; journal.js paints
// the result. Nothing else should hardcode these strings.

import { SETTINGS_KEY } from "./storage-keys.js"

export const DEFAULT_JOURNAL_PLACEHOLDER = "Enter your observation here."

// The default ghost text in each language. DEFAULT_JOURNAL_PLACEHOLDER is what
// settings.js stores while the reader has written none of their own, so a
// stored default is shown in the page's language rather than as written.
const DEFAULT_PLACEHOLDERS = {
  en: DEFAULT_JOURNAL_PLACEHOLDER,
  es: "Escribe aquí tu observación.",
}

// The method steps and the default ghost text follow the language of the page
// being shown. A step with no wording in that language uses its English.
function pageLang() {
  return document.documentElement.lang || "en"
}

export function defaultPlaceholder(lang = pageLang()) {
  return DEFAULT_PLACEHOLDERS[lang] || DEFAULT_JOURNAL_PLACEHOLDER
}

// Pure: true for a stored placeholder that is one of the built-in defaults.
export function isDefaultPlaceholder(text) {
  return Object.values(DEFAULT_PLACEHOLDERS).includes(text)
}

function stepText(step, lang) {
  return lang !== "en" && step[lang] ? step[lang] : step
}
export const CUSTOM_METHOD = "custom"

// The three common Bible journaling frameworks. They ask much the same
// questions, cut differently: SOAP opens by copying the verse out, HEAR by
// picking a phrase, OIA drops the prayer step and stays with the text.
export const PROMPT_METHODS = [
  {
    id: "hear",
    name: "H.E.A.R.",
    steps: [
      { label: "Highlight", question: "which verse or phrase stood out?",
        es: { label: "Highlight (resaltar)", question: "¿Qué versículo o frase te llamó la atención?" } },
      { label: "Explain", question: "what did it mean to its first readers?",
        es: { label: "Explain (explicar)", question: "¿Qué significó para sus primeros lectores?" } },
      { label: "Apply", question: "what does it mean for your life today?",
        es: { label: "Apply (aplicar)", question: "¿Qué significa para tu vida hoy?" } },
      { label: "Respond", question: "write a prayer, or one thing you will do.",
        es: { label: "Respond (responder)", question: "Escribe una oración, o una cosa que vas a hacer." } },
    ],
  },
  {
    id: "soap",
    name: "S.O.A.P.",
    steps: [
      { label: "Scripture", question: "write out the verse.",
        es: { label: "Scripture (Escritura)", question: "Copia el versículo." } },
      { label: "Observation", question: "what do you notice in it?",
        es: { label: "Observation (observación)", question: "¿Qué notas en él?" } },
      { label: "Application", question: "how does this apply to you right now?",
        es: { label: "Application (aplicación)", question: "¿Cómo se aplica a ti en este momento?" } },
      { label: "Prayer", question: "write your response to God.",
        es: { label: "Prayer (oración)", question: "Escribe tu respuesta a Dios." } },
    ],
  },
  {
    id: "oia",
    name: "O.I.A.",
    steps: [
      { label: "Observation", question: "what does the text say?",
        es: { label: "Observation (observación)", question: "¿Qué dice el texto?" } },
      { label: "Interpretation", question: "what does it mean?",
        es: { label: "Interpretation (interpretación)", question: "¿Qué significa?" } },
      { label: "Application", question: "how does it apply to you?",
        es: { label: "Application (aplicación)", question: "¿Cómo se aplica a ti?" } },
    ],
  },
  // For readers using this as a prayer journal rather than a study journal.
  {
    id: "acts",
    name: "A.C.T.S.",
    steps: [
      { label: "Adoration", question: "what do you praise God for?",
        es: { label: "Adoration (adoración)", question: "¿Por qué alabas a Dios?" } },
      { label: "Confession", question: "what do you need to admit to Him?",
        es: { label: "Confession (confesión)", question: "¿Qué necesitas reconocer ante Él?" } },
      { label: "Thanksgiving", question: "what are you thankful for today?",
        es: { label: "Thanksgiving (acción de gracias)", question: "¿Por qué estás agradecido hoy?" } },
      { label: "Supplication", question: "what are you asking of Him?",
        es: { label: "Supplication (súplica)", question: "¿Qué le estás pidiendo?" } },
    ],
  },
]

// --- Prompt library (injected by the journal page from journal_prompts.yml) ---

export function getPromptLibrary() {
  const el = document.getElementById("journal-prompts-data")
  if (!el) return []
  try {
    const prompts = JSON.parse(el.textContent)
    return Array.isArray(prompts) ? prompts.filter(p => typeof p === "string" && p.trim()) : []
  } catch {
    return []
  }
}

// Never returns the prompt already showing, so the button always visibly
// changes something.
export function randomPrompt(exclude) {
  const prompts = getPromptLibrary().filter(p => p !== exclude)
  if (prompts.length === 0) return ""
  return prompts[Math.floor(Math.random() * prompts.length)]
}

export function findMethod(id) {
  return PROMPT_METHODS.find(method => method.id === id) || null
}

function storedSettings() {
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}")
  } catch {
    return {}
  }
}

export function getPromptMethodId() {
  const id = storedSettings().journalPromptMethod
  return findMethod(id) ? id : CUSTOM_METHOD
}

// Ghost text: the whole method, one step per line.
export function methodPlaceholder(method, lang = pageLang()) {
  return method.steps.map(step => stepText(step, lang)).map(t => `${t.label}: ${t.question}`).join("\n")
}

// Insertable text: every question, with room to write under each. This is real
// text the reader edits, so it stays put once they start typing.
export function methodInsertText(method, lang = pageLang()) {
  return method.steps.map(step => stepText(step, lang)).map(t => `${t.label}: ${t.question}\n`).join("\n")
}

export function getJournalPlaceholder() {
  const method = findMethod(getPromptMethodId())
  if (method) return methodPlaceholder(method)

  const custom = storedSettings().journalPlaceholder
  const text = typeof custom === "string" ? custom.trim() : ""
  return text && !isDefaultPlaceholder(text) ? text : defaultPlaceholder()
}

