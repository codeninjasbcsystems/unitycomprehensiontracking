/**
 * @author Vicente G. & Code Ninjas BC Systems
 * @description API endpoints for getting entities such as centers & ninjas.
 */

const { LOCAL_ENV } = require("../constants.js");
const { reqPathExists, reqFileExists } = require("../utils.js");
const { getDirectoryList, getFile } = require(
  LOCAL_ENV ? "../interaction/local-env.js" : "../interaction/prod-env.js",
);

/**
 * Gets a list of all centers.
 * @param {Request} req
 * @param {Response} res
 */
const getCenters = async function (_, res) {
  try {
    const directories = await getDirectoryList();
    const centerList = directories.map((d) => d.name);
    centerList.sort((a, b) => a.localeCompare(b));

    return res.json(centerList);
  } catch (err) {
    return res.status(500).json([]);
  }
};

/**
 * Gets a list of all ninjas from a center.
 * @param {Request} req
 * @param {Response} res
 */
const getNinjas = async function (req, res) {
  const name = req.params.centerName;

  if (!name) {
    return res.status(400).json([]);
  }

  try {
    const dirName = name.toUpperCase();
    const directories = await getDirectoryList(dirName);
    const jsonFiles = directories.filter(
      (d) => d.name !== ".gitkeep" && !d.isDirectory,
    );

    const ninjaList = await Promise.all(
      jsonFiles.map(async (file) => {
        const id = file.name.replace(/\.json$/, "");
        const raw = await getFile(`${dirName}/${file.name}`);
        return {
          id,
          ...JSON.parse(raw),
        };
      }),
    );
    ninjaList.sort((a, b) => a.name.localeCompare(b.name));

    return res.json(ninjaList);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

/**
 * Gets the data of a specific ninja from a specific center.
 *
 * @param {Request} req
 * @param {Response} res
 */
const getNinja = async function (req, res) {
  const centerName = req.params.centerName;
  const ninjaId = req.params.ninjaId;

  if (!centerName || !ninjaId) {
    return res.status(400).json({
      error: "empty 'centerName' & 'ninjaId' params",
    });
  }

  try {
    const dirName = centerName.toUpperCase();
    if (!(await reqPathExists(res, dirName))) return;
    if (!(await reqFileExists(res, ninjaId + ".json", dirName))) return;

    return res.send(await getFile(`${dirName}/${ninjaId}.json`));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

module.exports = {
  getCenters,
  getNinjas,
  getNinja,
};
