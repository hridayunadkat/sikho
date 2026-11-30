// SIKHO for Scriptable
// Run once in Scriptable to sign in, then add it as an iPhone widget.

const SUPABASE_URL = "https://rpinjsuspwdixojxyxzo.supabase.co"
const SUPABASE_KEY = "sb_publishable_Ue4WWd2nQkqS_hfkc3-Xsg_dvIscE-q"
const REFRESH_TOKEN_KEY = "sikho.supabase.refreshToken"
const APP_URL = "https://sikho-theta.vercel.app"

const COLORS = {
  background: new Color("#fffaf2"),
  surface: new Color("#ffffff"),
  text: new Color("#153b34"),
  muted: new Color("#64746f"),
  border: new Color("#e9ddd0"),
  brand: new Color("#ff6b4a"),
  teal: new Color("#1f8877"),
  yellow: new Color("#f4ba44"),
}

async function requestJSON(url, options = {}) {
  const request = new Request(url)
  request.method = options.method || "GET"
  request.headers = options.headers || {}
  if (options.body) request.body = JSON.stringify(options.body)
  const result = await request.loadJSON()
  const status = request.response?.statusCode || 0
  if (status >= 400) {
    throw new Error(
      result.error_description || result.msg || result.message || `Request failed (${status})`,
    )
  }
  return result
}

async function signIn() {
  const alert = new Alert()
  alert.title = "Connect SIKHO"
  alert.message =
    "Sign in with the same account you use in SIKHO. Your password goes directly to Supabase and is not saved."
  alert.addTextField("Email")
  alert.addSecureTextField("Password")
  alert.addAction("Sign in")
  alert.addCancelAction("Cancel")
  const choice = await alert.presentAlert()
  if (choice === -1) throw new Error("Sign-in cancelled")

  const session = await requestJSON(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: {
      email: alert.textFieldValue(0).trim(),
      password: alert.textFieldValue(1),
    },
  })
  Keychain.set(REFRESH_TOKEN_KEY, session.refresh_token)
  return session
}

async function refreshSession() {
  if (!Keychain.contains(REFRESH_TOKEN_KEY)) {
    if (config.runsInWidget) throw new Error("Open the SIKHO script once to sign in")
    return signIn()
  }
  try {
    const session = await requestJSON(
      `${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`,
      {
        method: "POST",
        headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
        body: { refresh_token: Keychain.get(REFRESH_TOKEN_KEY) },
      },
    )
    Keychain.set(REFRESH_TOKEN_KEY, session.refresh_token)
    return session
  } catch {
    Keychain.remove(REFRESH_TOKEN_KEY)
    if (config.runsInWidget) {
      throw new Error("Session expired. Open the SIKHO script to sign in again")
    }
    return signIn()
  }
}

async function loadRows(path, accessToken) {
  return requestJSON(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${accessToken}`,
    },
  })
}

async function loadSikhoData(session) {
  const [preferenceRows, completions, vocabulary] = await Promise.all([
    loadRows("user_preferences?select=settings,timezone&limit=1", session.access_token),
    loadRows(
      "lesson_completions?select=lesson_id,completed_at,metadata&order=completed_at.asc&limit=1000",
      session.access_token,
    ),
    loadRows("user_vocabulary?select=status,schedule&limit=1000", session.access_token),
  ])
  const preference = preferenceRows[0]
  if (!preference) throw new Error("Open SIKHO once so it can sync your progress")
  return {
    settings: preference.settings || {},
    timezone: preference.timezone || "America/New_York",
    completions,
    vocabulary,
  }
}

function dateKey(date, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date)
  const value = (type) => parts.find((part) => part.type === type)?.value
  return `${value("year")}-${value("month")}-${value("day")}`
}

function shiftDate(key, amount) {
  const [year, month, day] = key.split("-").map(Number)
  const date = new Date(Date.UTC(year, month - 1, day + amount, 12))
  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
    String(date.getUTCDate()).padStart(2, "0"),
  ].join("-")
}

function summary(data) {
  const today = dateKey(new Date(), data.timezone)
  const completionDates = new Set(
    data.completions.map(
      (completion) => completion.metadata?.localDate || completion.completed_at.slice(0, 10),
    ),
  )
  let streak = 0
  let cursor = today
  if (!completionDates.has(cursor)) cursor = shiftDate(cursor, -1)
  while (completionDates.has(cursor)) {
    streak += 1
    cursor = shiftDate(cursor, -1)
  }

  const todayXp = data.completions
    .filter(
      (completion) =>
        (completion.metadata?.localDate || completion.completed_at.slice(0, 10)) === today,
    )
    .reduce((total, completion) => total + Number(completion.metadata?.xp || 0), 0)
  const targetXp = Math.max(10, Number(data.settings.dailyMinutes || 5) * 2)
  const completedIds = new Set(data.completions.map((completion) => completion.lesson_id))
  let nextLesson = 1
  while (
    nextLesson <= 120 &&
    completedIds.has(`lesson-${String(nextLesson).padStart(2, "0")}`)
  ) {
    nextLesson += 1
  }
  const due = data.vocabulary.filter(
    (item) => item.schedule?.dueAt && new Date(item.schedule.dueAt) <= new Date(),
  ).length

  return {
    streak,
    todayXp,
    targetXp,
    progress: Math.min(1, todayXp / targetXp),
    completedLessons: completedIds.size,
    nextLesson: Math.min(nextLesson, 120),
    due,
  }
}

function addProgressBar(parent, progress, width) {
  const track = parent.addStack()
  track.size = new Size(width, 7)
  track.cornerRadius = 4
  track.backgroundColor = COLORS.border
  if (progress > 0) {
    const fill = track.addStack()
    fill.size = new Size(Math.max(4, width * progress), 7)
    fill.cornerRadius = 4
    fill.backgroundColor = COLORS.teal
  }
  track.addSpacer()
}

function baseWidget(url = APP_URL) {
  const widget = new ListWidget()
  widget.backgroundColor = COLORS.background
  widget.url = url
  widget.refreshAfterDate = new Date(Date.now() + 20 * 60 * 1000)
  return widget
}

function createSmallWidget(stats) {
  const widget = baseWidget(`${APP_URL}/today`)
  widget.setPadding(14, 14, 13, 14)
  const header = widget.addStack()
  const title = header.addText("SIKHO")
  title.font = Font.boldSystemFont(11)
  title.textColor = COLORS.teal
  header.addSpacer()
  const streak = header.addText(`🔥 ${stats.streak}`)
  streak.font = Font.boldSystemFont(10)
  streak.textColor = COLORS.muted
  widget.addSpacer(15)
  const value = widget.addText(`${Math.round(stats.progress * 100)}%`)
  value.font = Font.boldSystemFont(36)
  value.textColor = COLORS.text
  value.minimumScaleFactor = 0.7
  widget.addSpacer(5)
  addProgressBar(widget, stats.progress, 125)
  widget.addSpacer(9)
  const caption = widget.addText(`${stats.todayXp}/${stats.targetXp} XP TODAY`)
  caption.font = Font.boldSystemFont(8)
  caption.textColor = COLORS.muted
  widget.addSpacer()
  const next = widget.addText(`Lesson ${stats.nextLesson} →`)
  next.font = Font.boldSystemFont(11)
  next.textColor = COLORS.brand
  return widget
}

function createMediumWidget(stats) {
  const widget = baseWidget(`${APP_URL}/today`)
  widget.setPadding(14, 15, 14, 15)
  const header = widget.addStack()
  header.centerAlignContent()
  const title = header.addText("SIKHO")
  title.font = Font.boldSystemFont(12)
  title.textColor = COLORS.teal
  header.addSpacer()
  const streak = header.addText(`🔥 ${stats.streak} day${stats.streak === 1 ? "" : "s"}`)
  streak.font = Font.boldSystemFont(10)
  streak.textColor = COLORS.muted
  widget.addSpacer(12)

  const score = widget.addStack()
  score.bottomAlignContent()
  const percent = score.addText(`${Math.round(stats.progress * 100)}%`)
  percent.font = Font.boldSystemFont(35)
  percent.textColor = COLORS.text
  score.addSpacer()
  const xp = score.addText(`${stats.todayXp}/${stats.targetXp} XP`)
  xp.font = Font.semiboldSystemFont(11)
  xp.textColor = COLORS.muted
  widget.addSpacer(6)
  addProgressBar(widget, stats.progress, 300)
  widget.addSpacer(12)

  const details = widget.addStack()
  for (const [value, label, color] of [
    [String(stats.nextLesson), "NEXT LESSON", COLORS.brand],
    [String(stats.due), "REVIEWS DUE", COLORS.teal],
    [String(stats.completedLessons), "COMPLETED", COLORS.yellow],
  ]) {
    const cell = details.addStack()
    cell.layoutVertically()
    const number = cell.addText(value)
    number.font = Font.boldSystemFont(18)
    number.textColor = color
    const caption = cell.addText(label)
    caption.font = Font.boldSystemFont(7)
    caption.textColor = COLORS.muted
    if (label !== "COMPLETED") details.addSpacer()
  }
  return widget
}

function createAccessoryWidget(stats, family) {
  const widget = baseWidget(`${APP_URL}/today`)
  if (family === "accessoryInline") {
    const text = widget.addText(`SIKHO · 🔥 ${stats.streak} · ${stats.todayXp}/${stats.targetXp} XP`)
    text.font = Font.semiboldSystemFont(12)
    return widget
  }
  widget.addAccessoryWidgetBackground = true
  if (family === "accessoryCircular") {
    widget.setPadding(5, 5, 5, 5)
    widget.addSpacer()
    const value = widget.addText(`${Math.round(stats.progress * 100)}%`)
    value.font = Font.boldSystemFont(17)
    value.centerAlignText()
    const label = widget.addText("SIKHO")
    label.font = Font.boldSystemFont(7)
    label.centerAlignText()
    widget.addSpacer()
    return widget
  }
  widget.setPadding(7, 9, 6, 9)
  const top = widget.addStack()
  const streak = top.addText(`🔥 ${stats.streak} DAY${stats.streak === 1 ? "" : "S"}`)
  streak.font = Font.boldSystemFont(10)
  top.addSpacer()
  const xp = top.addText(`${stats.todayXp}/${stats.targetXp} XP`)
  xp.font = Font.semiboldSystemFont(9)
  widget.addSpacer(6)
  addProgressBar(widget, stats.progress, 140)
  return widget
}

function createErrorWidget(message, family) {
  const widget = baseWidget(APP_URL)
  const isAccessory = family?.startsWith("accessory")
  if (family === "accessoryInline") {
    widget.addText("SIKHO · Open Scriptable to sign in")
    return widget
  }
  if (isAccessory) widget.addAccessoryWidgetBackground = true
  else widget.backgroundColor = COLORS.background
  widget.setPadding(12, 12, 12, 12)
  const title = widget.addText("SIKHO")
  title.font = Font.boldSystemFont(11)
  if (!isAccessory) title.textColor = COLORS.teal
  widget.addSpacer(8)
  const text = widget.addText(message)
  text.font = Font.mediumSystemFont(isAccessory ? 9 : 11)
  if (!isAccessory) text.textColor = COLORS.text
  text.lineLimit = isAccessory ? 2 : 4
  return widget
}

const family = config.widgetFamily || "medium"
let widget
try {
  const session = await refreshSession()
  const stats = summary(await loadSikhoData(session))
  widget = family.startsWith("accessory")
    ? createAccessoryWidget(stats, family)
    : family === "small"
      ? createSmallWidget(stats)
      : createMediumWidget(stats)
} catch (error) {
  widget = createErrorWidget(String(error.message || error), family)
  if (!config.runsInWidget) {
    const alert = new Alert()
    alert.title = "SIKHO Widget"
    alert.message = String(error.message || error)
    alert.addAction("OK")
    await alert.presentAlert()
  }
}

if (config.runsInWidget) {
  Script.setWidget(widget)
} else {
  await widget.presentMedium()
}
Script.complete()
