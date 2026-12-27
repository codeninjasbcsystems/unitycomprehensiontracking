/**
 * @author Vicente G. & Code Ninjas BC Systems
 * @description Polymorphic functions for handling the ninja database in a production environment.
 */

const path = require("path").posix;
const { GITHUB_TOKEN } = require("../constants.js");

const OWNER = "codeninjasbcsystems";
const REPO = "unitycomprehensiontracking";
const BRANCH = "main";
const BASE_DIR = "public/data";
const KEEP = ".gitkeep"; // git can't store empty folders, so this file holds them open
const REPO_URL = `https://api.github.com/repos/${OWNER}/${REPO}`;

const CACHE_TTL = 12 * 60 * 60 * 1000; // 12 hours
const fileCache = new Map();
const dirCache = new Map();
let version = 0; // bumped on every write, so slow reads can't cache outdated data

/** @private */
function fromCache(cache, key) {
  const hit = cache.get(key);

  if (hit && hit.expires > Date.now()) return hit.value;
  cache.delete(key);
}

/** @private */
function toCache(cache, key, value) {
  cache.set(key, {
    value,
    expires: Date.now() + CACHE_TTL,
  });
}

/** @private Forgets a path and everything inside it, plus all folder listings. */
function forget(fullPath) {
  for (const key of fileCache.keys()) {
    if (key === fullPath || key.startsWith(fullPath + "/")) {
      fileCache.delete(key);
    }
  }

  dirCache.clear();
}

/**
 * @private
 */
function safePath(targetPath) {
  // Resolve from a virtual root, the same way the local version resolves on disk.
  const base = "/" + BASE_DIR;
  const resolved = path.resolve(base, targetPath);

  if (resolved !== base && !resolved.startsWith(base + "/")) {
    throw new Error("Invalid path: escapes base directory");
  }

  return resolved.slice(1);
}

/** @private Error shaped like the ones fs throws, so existing `err.code` checks still work. */
function fsError(code, target) {
  return Object.assign(new Error(`${code}: ${target}`), { code, path: target });
}

/** @private */
async function github(
  endpoint,
  { method = "GET", body, accept = "application/vnd.github+json" } = {},
) {
  let url = REPO_URL + endpoint;

  if (method === "GET") {
    url += `${url.includes("?") ? "&" : "?"}cache=${Math.random()}`;
  }

  const res = await fetch(url, {
    method,
    cache: "no-store",
    headers: {
      Accept: accept,
      "Cache-Control": "no-cache",
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      "User-Agent": REPO,
      "X-GitHub-Api-Version": "2022-11-28",
    },
    body: body && JSON.stringify(body),
  });

  if (!res.ok) {
    const error = new Error(
      `GitHub ${res.status} on ${method} ${endpoint}: ${await res.text()}`,
    );

    error.status = res.status;
    throw error;
  }

  return res;
}

/** @private */
const json = async (endpoint, options) => {
  const response = await github(endpoint, options);
  return response.json();
};

/** @private Returns the file or folder at a path, or null if it doesn't exist. */
async function lookup(fullPath) {
  const url = fullPath.split("/").map(encodeURIComponent).join("/");

  try {
    return await json(`/contents/${url}?ref=${encodeURIComponent(BRANCH)}`, {
      accept: "application/vnd.github.object+json",
    });
  } catch (error) {
    if (error.status !== 404) throw error;

    // A bad token also gives 404 on private repos, so make sure we can see the repo.
    await github("");
    return null;
  }
}

/** @private Gets the latest commit, creating the first one if the repo is empty. */
async function getHead() {
  const endpoint = `/git/ref/heads/${BRANCH}`;

  try {
    return (await json(endpoint)).object.sha;
  } catch (error) {
    if (error.status !== 409) throw error; // 409 = empty repository

    await github(`/contents/${BASE_DIR}/${KEEP}`, {
      method: "PUT",
      body: {
        message: "Initialize database",
        content: "",
      },
    });

    return (await json(endpoint)).object.sha;
  }
}

/**
 * @private
 * Applies one change as a single commit. `plan` receives a Map of path -> "blob" | "tree"
 * and returns the tree entries to write. Retries if someone else committed first.
 */
async function runCommit(message, plan) {
  for (let attempt = 1; ; attempt++) {
    const head = await getHead();
    const { tree: root } = await json(`/git/commits/${head}`);
    const listing = await json(`/git/trees/${root.sha}?recursive=1`);
    if (listing.truncated) {
      throw new Error("Repository too large to list safely");
    }

    const changes = plan(new Map(listing.tree.map((e) => [e.path, e.type])));
    if (changes.length === 0) return;

    const tree = await json("/git/trees", {
      method: "POST",
      body: {
        base_tree: root.sha,
        tree: changes.map((change) => ({
          mode: "100644",
          type: "blob",
          ...change,
        })),
      },
    });

    if (tree.sha === root.sha) return; // content unchanged

    const commit = await json("/git/commits", {
      method: "POST",
      body: {
        message,
        tree: tree.sha,
        parents: [head],
      },
    });

    try {
      await github(`/git/refs/heads/${BRANCH}`, {
        method: "PATCH",
        body: { sha: commit.sha },
      });

      return;
    } catch (error) {
      if (error.status !== 422 || attempt >= 5) {
        throw error;
      }
    }
  }
}

/** @private Writes run one at a time so they don't collide with each other. */
let queue = Promise.resolve();
function commit(fullPath, message, plan, onSaved) {
  const result = queue.then(async () => {
    try {
      await runCommit(message, plan);
      version++;
      forget(fullPath);
      onSaved?.(); // only cache what GitHub has confirmed
    } catch (error) {
      // We can't be sure what GitHub has now, so read it again next time.
      version++;
      forget(fullPath);
      throw error;
    }
  });

  queue = result.catch(() => {});
  return result;
}

/** @private Throws if any parent of the path is a file. */
function assertParents(entries, fullPath) {
  for (let dir = path.dirname(fullPath); dir !== "."; dir = path.dirname(dir)) {
    if (entries.get(dir) === "blob") {
      throw fsError("ENOTDIR", fullPath);
    }
  }
}

/** @private Keeps the parent folder alive if removing `removed` would leave it empty. */
function keepParent(entries, removed, changes) {
  const parent = path.dirname(removed);
  if (!removed.startsWith(BASE_DIR + "/")) return changes;

  const hasSibling = [...entries.keys()].some(
    (p) => p !== removed && path.dirname(p) === parent,
  );
  if (!hasSibling) {
    changes.push({
      path: `${parent}/${KEEP}`,
      content: "",
    });
  }

  return changes;
}

async function createDirectory(dirPath) {
  const fullPath = safePath(dirPath);

  await commit(fullPath, `Create directory ${fullPath}`, (entries) => {
    assertParents(entries, fullPath);
    if (entries.get(fullPath) === "blob") throw fsError("EEXIST", fullPath);
    if (entries.has(fullPath)) return [];

    return [
      {
        path: `${fullPath}/${KEEP}`,
        content: "",
      },
    ];
  });
}

async function deleteDirectory(dirPath) {
  const fullPath = safePath(dirPath);

  await commit(fullPath, `Delete directory ${fullPath}`, (entries) => {
    if (!entries.has(fullPath)) return [];

    // prettier-ignore
    const changes = [...entries]
      .filter(([p, type]) => type === "blob" && (p === fullPath || p.startsWith(fullPath + "/")))
      .map(([p]) => ({ path: p, sha: null }));

    return keepParent(entries, fullPath, changes);
  });
}

async function createFile(filePath, content = "") {
  const fullPath = safePath(filePath);
  const text = String(content);

  await commit(
    fullPath,
    `Write ${fullPath}`,
    (entries) => {
      assertParents(entries, fullPath);

      if (entries.get(fullPath) === "tree") throw fsError("EISDIR", fullPath);
      return [
        {
          path: fullPath,
          content: text,
        },
      ];
    },
    () => toCache(fileCache, fullPath, text),
  );
}

async function deleteFile(filePath) {
  const fullPath = safePath(filePath);

  await commit(fullPath, `Delete ${fullPath}`, (entries) => {
    if (!entries.has(fullPath)) return [];
    if (entries.get(fullPath) === "tree") throw fsError("EISDIR", fullPath);

    return keepParent(entries, fullPath, [
      {
        path: fullPath,
        sha: null,
      },
    ]);
  });
}

async function getDirectoryList(dirPath = "") {
  const fullPath = safePath(dirPath);
  const cached = fromCache(dirCache, fullPath);
  if (cached) return cached.map((entry) => ({ ...entry }));

  const startVersion = version;
  const item = await lookup(fullPath);

  if (!item) {
    if (fullPath === BASE_DIR) return []; // nothing saved yet
    throw fsError("ENOENT", fullPath);
  }
  if (item.type !== "dir") throw fsError("ENOTDIR", fullPath);
  if (item.entries.length >= 1000) {
    throw new Error(
      "Directory has 1000+ entries; the GitHub listing would be incomplete",
    );
  }

  const list = item.entries
    .filter((entry) => entry.name !== KEEP)
    .map((entry) => ({ name: entry.name, isDirectory: entry.type === "dir" }));

  if (version === startVersion) toCache(dirCache, fullPath, list);
  return list.map((entry) => ({ ...entry }));
}

async function getFile(filePath) {
  const fullPath = safePath(filePath);
  const cached = fromCache(fileCache, fullPath);
  if (cached !== undefined) return cached;

  const startVersion = version;
  const item = await lookup(fullPath);

  if (!item) throw fsError("ENOENT", fullPath);
  if (item.type === "dir") throw fsError("EISDIR", fullPath);

  // Files over 1 MB come back without content, so fetch those as blobs.
  const data =
    item.encoding === "base64" ? item : await json(`/git/blobs/${item.sha}`);

  const text = Buffer.from(data.content, "base64").toString("utf8");

  if (version === startVersion) toCache(fileCache, fullPath, text);
  return text;
}

module.exports = {
  createDirectory,
  deleteDirectory,
  createFile,
  deleteFile,
  getDirectoryList,
  getFile,
};
