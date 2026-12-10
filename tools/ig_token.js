// Keeps the IG_TOKEN secret working, so Instagram posting never stops because a token ran out
// (run once a day by .github/workflows/ig-token.yml).
//
// What it does each run:
//  - "EAA..." token (Facebook login), still a 60-day User token: swaps it for the Page token of the Facebook Page
//    linked to @dmvactivitiestonight. A Page token made from a long-lived User token has no end date, so this
//    is a one-time fix. It checks the Page token can read the Instagram account before saving it.
//  - "IG..." token (Instagram login): renews it every run (each renewal gives 60 days from then).
//  - Warns (Telegram, plus a failed run, which GitHub emails you about) when the token is broken, or will run out
//    within 14 days and can't be renewed here.
//
// Saving the new token back into IG_TOKEN needs the GH_SECRETS_TOKEN secret: a fine-grained GitHub token for this
// repo with "Secrets: Read and write". Without it the script still checks and warns, but can't renew.
// The token itself is never printed.
//
//   node tools/ig_token.js           check, renew or swap if needed, save
//   node tools/ig_token.js --dry     check only, change nothing
"use strict";
const { execFileSync } = require("child_process");

const IG_USER_ID = "17841466993071825"; // @dmvactivitiestonight
const FB = "https://graph.facebook.com/v23.0", IG = "https://graph.instagram.com";
const DRY = process.argv.includes("--dry");
const WARN_DAYS = 14;
const DAY = 864e5;
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const mask = t => { if (t && process.env.GITHUB_ACTIONS) console.log(`::add-mask::${t}`); };
const days = sec => (sec * 1000 - Date.now()) / DAY;
const when = sec => new Date(sec * 1000).toISOString().slice(0, 10);

async function get(base, p, params) {
  const u = new URL(base + p);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  const res = await fetch(u);
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.error) {
    const e = j.error || {};
    throw new Error(`${p.replace(/\d{6,}/g, "…")}: ${e.message || res.status}`);
  }
  return j;
}

async function telegram(text) {
  const t = process.env.TELEGRAM_TOKEN, c = process.env.TELEGRAM_CHAT_ID;
  if (!t || !c || DRY) return;
  await fetch(`https://api.telegram.org/bot${t}/sendMessage`, { method: "POST", body: new URLSearchParams({ chat_id: c, text }) }).catch(() => {});
}

// GitHub encrypts the value itself; the token goes in on stdin, never on the command line
function save(token) {
  const gh = process.env.GH_SECRETS_TOKEN;
  if (!gh) return false;
  execFileSync("gh", ["secret", "set", "IG_TOKEN", "--repo", process.env.GITHUB_REPOSITORY || "eseto9/DMVActivities"],
    { input: token, env: { ...process.env, GH_TOKEN: gh }, stdio: ["pipe", "inherit", "inherit"] });
  return true;
}

// { type: "USER"|"PAGE", valid, expires (unix sec, 0 = never, null = unknown), dataAccess (unix sec or 0) }
// debug_token only answers for the app's own developers, so when it refuses, ask the token about itself instead.
async function fbInfo(t) {
  try {
    const d = (await get(FB, "/debug_token", { input_token: t, access_token: t })).data || {};
    return { type: d.type, valid: !!d.is_valid, expires: d.expires_at || 0, dataAccess: d.data_access_expires_at || 0 };
  } catch (e) { log(`debug_token not allowed (${e.message}), checking another way`); }
  let me;
  try { me = await get(FB, "/me", { fields: "id", metadata: "1", access_token: t }); }
  catch (e) { return { valid: false, why: e.message }; }
  let type = ((me.metadata || {}).type || "").toUpperCase();
  if (!type) type = await get(FB, "/me/accounts", { limit: "1", access_token: t }).then(() => "USER", () => "PAGE");
  let expires = null;
  try {
    const j = await get(FB, "/oauth/access_token_info", { access_token: t });
    expires = j.expires_in ? Math.floor(Date.now() / 1000) + j.expires_in : 0;
  } catch (e) { log(`couldn't read the end date (${e.message})`); }
  if (expires === null && type === "PAGE") expires = 0; // Meta: Page tokens from a long-lived User token have no end date
  return { type, valid: true, expires, dataAccess: 0 };
}

// the Page token for the Page linked to the Instagram account, made from a User token
async function pageToken(userToken) {
  const j = await get(FB, "/me/accounts", { fields: "name,access_token,instagram_business_account", limit: "100", access_token: userToken });
  const page = (j.data || []).find(p => p.instagram_business_account && p.instagram_business_account.id === IG_USER_ID);
  if (!page) throw new Error("none of your Facebook Pages is linked to @dmvactivitiestonight");
  mask(page.access_token);
  // the Page token must be able to read the Instagram account before it replaces the User token
  await get(FB, `/${IG_USER_ID}/media`, { fields: "id", limit: "1", access_token: page.access_token });
  return { name: page.name, token: page.access_token };
}

async function main() {
  const token = (process.env.IG_TOKEN || "").trim();
  if (!token) throw new Error("the IG_TOKEN secret is not set (repo Settings > Secrets and variables > Actions)");
  mask(token);
  const problems = [];
  let swapError = "";

  if (token.startsWith("EAA")) {
    let info = await fbInfo(token);
    if (!info.valid) throw new Error(`the Instagram token no longer works (${info.why || "Meta says it is not valid"}). Make a new one and update IG_TOKEN.`);
    log(`${info.type} token, ${info.expires === null ? "end date unknown" : info.expires ? `ends ${when(info.expires)} (${days(info.expires).toFixed(0)} days)` : "no end date"}`);

    if (info.type === "USER") {
      try {
        const page = await pageToken(token);
        const pinfo = await fbInfo(page.token);
        log(`Page token for "${page.name}": ${pinfo.expires ? `ends ${when(pinfo.expires)}` : "no end date"}`);
        if (pinfo.expires && info.expires !== null && pinfo.expires <= info.expires) log("the Page token doesn't last longer, keeping the User token");
        else if (DRY) log("dry run: would save the Page token to IG_TOKEN");
        else if (save(page.token)) { log("saved the Page token to IG_TOKEN"); info = pinfo; await telegram("Instagram token: switched IG_TOKEN to a Page token with no end date. Nothing for you to do."); }
        else problems.push("it can swap the token for one that never runs out, but the GH_SECRETS_TOKEN secret isn't set, so it can't save it");
      } catch (e) {
        // still warns below if the User token is close to running out
        log(`couldn't switch to a Page token: ${e.message}`);
        swapError = e.message;
        // with no end date to watch, the only safe thing is to say so now
        if (info.expires === null) problems.push("it can't tell when the token runs out");
      }
    }

    if (info.expires && days(info.expires) < WARN_DAYS) problems.push(`the token runs out on ${when(info.expires)} (${Math.max(0, days(info.expires)).toFixed(0)} days)`);
    // Meta also cuts data access 90 days after you last used the app; using it (or logging in) resets this
    if (info.dataAccess && days(info.dataAccess) < WARN_DAYS) problems.push(`Meta's data access for the app ends on ${when(info.dataAccess)}: open the app in Meta for Developers (or the Graph API Explorer) and log in once to reset it`);
    if (info.dataAccess) log(`data access ends ${when(info.dataAccess)}`);
  } else {
    // Instagram-login token: renewing gives a fresh 60 days (it must still work and be at least a day old).
    // Meta has no way to read its end date without the app secret, so it just renews every run.
    let left = null;
    if (DRY) log("dry run: would renew the Instagram token");
    else {
      const j = await get(IG, "/refresh_access_token", { grant_type: "ig_refresh_token", access_token: token });
      mask(j.access_token);
      left = j.expires_in / 86400;
      if (save(j.access_token)) log(`renewed, good for ${left.toFixed(0)} days`);
      else problems.push("it can renew the token but the GH_SECRETS_TOKEN secret isn't set, so it can't save it");
    }
    if (left !== null && left < WARN_DAYS) problems.push(`the token runs out in ${left.toFixed(0)} days`);
  }

  if (problems.length) {
    if (swapError) problems.push(`it also couldn't switch to a never-ending Page token (${swapError})`);
    const msg = `Instagram token needs you: ${problems.join("; ")}. Until it's fixed, scheduled Instagram posts will stop when it runs out.`;
    await telegram(msg);
    throw new Error(msg);
  }
  log("token OK");
}

main().catch(async e => {
  console.error("FAILED:", e.message);
  if (!/needs you/.test(e.message)) await telegram(`Instagram token check FAILED: ${e.message}`);
  process.exit(1);
});
