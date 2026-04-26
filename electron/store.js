import fs from 'fs';
import path from 'path';
import { app } from 'electron';

const defaults = {
  tags: {},
  bookmarks: [],
  killHistory: [],
  firstSeen: {},
  settings: {
    scanIntervalMs: 3000,
    autoScan: true,
    showSystemPorts: false,
  },
};

function filePath() {
  return path.join(app.getPath('userData'), 'portsentinel.json');
}

function readAll() {
  if (!app.isReady()) {
    return structuredClone(defaults);
  }
  try {
    const raw = fs.readFileSync(filePath(), 'utf8');
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return structuredClone(defaults);
  }
}

function writeAll(data) {
  if (!app.isReady()) return;
  fs.mkdirSync(path.dirname(filePath()), { recursive: true });
  fs.writeFileSync(filePath(), JSON.stringify(data, null, 2), 'utf8');
}

export function getTags() {
  return readAll().tags;
}

export function setTag(procPortKey, label) {
  const data = readAll();
  const tags = { ...data.tags };
  if (!label || !String(label).trim()) delete tags[procPortKey];
  else tags[procPortKey] = String(label).trim();
  data.tags = tags;
  writeAll(data);
  return tags;
}

export function resetTags() {
  const data = readAll();
  data.tags = {};
  writeAll(data);
}

export function getBookmarks() {
  return readAll().bookmarks;
}

export function setBookmarks(arr) {
  const data = readAll();
  data.bookmarks = [...new Set(arr)];
  writeAll(data);
}

export function toggleBookmark(key) {
  const data = readAll();
  const b = new Set(data.bookmarks);
  if (b.has(key)) b.delete(key);
  else b.add(key);
  data.bookmarks = [...b];
  writeAll(data);
  return data.bookmarks;
}

export function getKillHistory() {
  return readAll().killHistory;
}

export function pushKill(entry) {
  const data = readAll();
  data.killHistory.unshift(entry);
  data.killHistory = data.killHistory.slice(0, 200);
  writeAll(data);
}

export function getSettings() {
  const data = readAll();
  return { ...defaults.settings, ...data.settings };
}

export function saveSettings(partial) {
  const data = readAll();
  data.settings = { ...defaults.settings, ...data.settings, ...partial };
  writeAll(data);
  return getSettings();
}

export function getFirstSeenMap() {
  return readAll().firstSeen;
}

export function touchFirstSeen(key) {
  const data = readAll();
  const fs = { ...data.firstSeen };
  if (!fs[key]) fs[key] = Date.now();
  data.firstSeen = fs;
  writeAll(data);
  return fs[key];
}

export function ensureFirstSeen(key) {
  const data = readAll();
  const fs = { ...data.firstSeen };
  if (!fs[key]) fs[key] = Date.now();
  data.firstSeen = fs;
  writeAll(data);
  return fs[key];
}
