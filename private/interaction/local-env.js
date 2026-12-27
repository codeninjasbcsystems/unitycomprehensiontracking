/**
 * @author Vicente G. & Code Ninjas BC Systems
 * @description Polymorphic functions for handling the ninja database in a local environment.
 */

const fs = require("fs/promises");
const path = require("path");

const BASE_DIR = path.resolve(__dirname, "../../", "public", "data");

/**
 * @private
 */
function safePath(targetPath) {
  const resolved = path.resolve(BASE_DIR, targetPath);

  if (resolved !== BASE_DIR && !resolved.startsWith(BASE_DIR + path.sep)) {
    throw new Error("Invalid path: escapes base directory");
  }

  return resolved;
}

async function createDirectory(dirPath) {
  const fullPath = safePath(dirPath);
  await fs.mkdir(fullPath, { recursive: true });
}

async function deleteDirectory(dirPath) {
  const fullPath = safePath(dirPath);
  await fs.rm(fullPath, { recursive: true, force: true });
}

async function createFile(filePath, content = "") {
  const fullPath = safePath(filePath);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, content, "utf8");
}

async function deleteFile(filePath) {
  const fullPath = safePath(filePath);
  await fs.rm(fullPath, { force: true });
}

async function getDirectoryList(dirPath = "") {
  const fullPath = safePath(dirPath);
  const entries = await fs.readdir(fullPath, { withFileTypes: true });

  return entries.map((entry) => ({
    name: entry.name,
    isDirectory: entry.isDirectory(),
  }));
}

async function getFile(filePath) {
  const fullPath = safePath(filePath);

  return await fs.readFile(fullPath, "utf8");
}

module.exports = {
  createDirectory,
  deleteDirectory,
  createFile,
  deleteFile,
  getDirectoryList,
  getFile,
};
