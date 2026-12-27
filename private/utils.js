/**
 * @author Vicente G. & Code Ninjas BC Systems
 * @description Useful utilities for various purposes.
 */

const { LOCAL_ENV } = require("./constants.js");
const { getDirectoryList } = require(
  LOCAL_ENV ? "./interaction/local-env.js" : "./interaction/remote-env.js",
);

/**
 * Checks if a directory exists.
 * @param {Response} res
 * @param {String} dirName
 * @param {String} path
 * @returns true if directory exists
 */
const reqPathExists = async function (res, dirName, path = "") {
  const files = await getDirectoryList(path);

  if (!files.find((f) => f.name === dirName && f.isDirectory)) {
    res.status(400).json({
      error: `provided directory path '${dirName}' does not exist`,
    });

    return false;
  }

  return true;
};

/**
 * Checks if a file exists in a directory.
 * @param {Response} res
 * @param {String} fileName
 * @param {String} path
 * @returns true if file exists
 */
const reqFileExists = async function (res, fileName, path = "") {
  const files = await getDirectoryList(path);

  if (!files.find((f) => f.name === fileName && !f.isDirectory)) {
    res.status(400).json({
      error: `provided directory file '${fileName}' does not exist`,
    });

    return false;
  }

  return true;
};

/**
 * Helper to capture what an Express handler passes to res.json() / res.send().
 * Acts like a fetch to our own API routes.
 * @param {Function} handler API function
 * @param {Request} req
 * @returns api response
 */
const fetchAPI = async function (handler, req) {
  return new Promise((resolve, reject) => {
    const mockRes = {
      statusCode: 200,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(data) {
        this.statusCode >= 400 ? resolve(data) : resolve(data);
      },
      send(data) {
        const parsed = typeof data === "string" ? JSON.parse(data) : data;
        this.statusCode >= 400 ? reject(parsed) : resolve(parsed);
      },
    };

    handler(req, mockRes);
  });
};

module.exports = {
  reqPathExists,
  reqFileExists,
  fetchAPI,
};
