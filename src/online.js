// Talks to the leaderboard server in server/. All of it is optional: with no address, or with the
// server down, the game plays as it always has.

// The address of the server once it is deployed: https://rezultat.dnevnaslagalica.rs. Shared links start
// with it too. Empty: no leaderboard in the published game, and links preview only the colours.
const LIVE = "https://rezultat.dnevnaslagalica.rs";

// A copy of the game served from this computer talks to `npm run dev` in server/.
const local = ["localhost", "127.0.0.1", "[::1]"].includes(
  globalThis.location?.hostname,
);
const API = local ? "http://localhost:8787" : LIVE;
export const online = !!API;

async function call(path, body) {
  const reply = await fetch(API + path, {
    signal: AbortSignal.timeout(10000),
    ...(body && {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  const data = await reply.json();
  if (!reply.ok)
    throw Object.assign(new Error(data.error), { status: reply.status });
  return data;
}
const asMe = (me) => (me ? "?me=" + me : "");

/** A day's list: {day, total, top: [{rank, name, points, you}], me: {rank, below, points, name, share} or null}. */
export const getBoard = (day, me) => call("/v1/days/" + day + asMe(me));
/** Post a finished day, anonymously while `name` is empty. The answer is the list, with the player's `id`. */
export const postResult = (day, { key, name }, answers) =>
  call("/v1/results", { day, key, name, answers });
export const rename = (key, name) => call("/v1/players", { key, name });
/** A shared result: {code, day, name, points, scores, you}. `name` is empty for an anonymous player. */
export const getShared = (code, me) => call("/v1/shared/" + code + asMe(me));

/** Link to a result: its preview shows the points of each game. `code` leads to this very result on the leaderboard. */
export const linkTo = (day, scores, code) =>
  `${API}/${day}/${scores.map((x) => x || 0).join("-")}${code ? "?i=" + code : ""}`;

/** The code of a shared result in the address of the page, or null. */
export const codeIn = (query) =>
  /^[a-z0-9]{10}$/.test(query.get("izazov") || "") ? query.get("izazov") : null;

// ---------- what the browser remembers ----------
const PLAYER_KEY = "dnevna-slagalica:player:v1";
const CHALLENGE_KEY = "dnevna-slagalica:challenge:v1";
const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k) || "null");
  } catch (e) {
    return null;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {
    /* ignore */
  }
};

const newKey = () =>
  [...crypto.getRandomValues(new Uint8Array(16))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

/**
 * {key, name, id, posted}: whoever holds the key is the player, so it goes to the server only.
 * `name` is empty until the player gives one, `posted` is the last day the server has taken.
 * The key is saved as soon as it is made: a second one would count the same player twice.
 */
let player = null; // for browsers that do not let the page save anything
export const loadPlayer = () => {
  player = read(PLAYER_KEY) || player;
  return player || savePlayer({ key: newKey(), name: "", id: "", posted: 0 });
};
export const savePlayer = (p) => {
  player = p;
  write(PLAYER_KEY, p);
  return p;
};

/** The friend's result to beat, kept so that it survives a refresh on the day it is for. */
export const loadChallenge = (day) => {
  const c = read(CHALLENGE_KEY);
  return c && c.day === day ? c : null;
};
export const saveChallenge = (c) => write(CHALLENGE_KEY, c);
