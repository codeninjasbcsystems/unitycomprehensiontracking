/**
 * @author Vicente G. & Code Ninjas BC Systems
 * @description API endpoints for updating entities such as centers & ninjas.
 */

const getUuid = require("uuid-by-string");
const { LOCAL_ENV, DEFAULT_NINJA_DATA } = require("../constants.js");
const { reqPathExists, reqFileExists } = require("../utils.js");
// prettier-ignore
const {
  createDirectory,
  deleteDirectory,
  createFile,
  deleteFile,
} = require(LOCAL_ENV
  ? "../interaction/local-env.js"
  : "../interaction/remote-env.js",
);

/**
 * Updates the list of centers.
 * @param {Request} req
 * @param {Response} res
 */
const updateCenterList = async function (req, res) {
  const name = (req.body ?? {}).name;
  const isCreating = (req.body ?? false).create;

  if (!name || typeof name !== "string" || typeof isCreating !== "boolean") {
    return res.status(400).json({
      error: "Body must have 'name' (string) & 'create' (boolean)",
    });
  }

  try {
    const dirName = name.trim().toUpperCase();

    if (isCreating) await createDirectory(dirName);
    else await deleteDirectory(dirName);

    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

/**
 * Updates the list of ninjas in a center.
 * @param {Request} req
 * @param {Response} res
 */
const updateNinjaList = async function (req, res) {
  const ninjaName = (req.body ?? {}).name;
  const centerName = (req.body ?? {}).center;
  const isCreating = (req.body ?? {}).create;

  if (
    !ninjaName ||
    !centerName ||
    typeof ninjaName !== "string" ||
    typeof centerName !== "string" ||
    typeof isCreating !== "boolean"
  ) {
    return res.status(400).json({
      error:
        "body must have 'name' (string) & 'center' (string) & 'create' (boolean)",
    });
  }

  try {
    const properName = ninjaName.trim().toLowerCase();
    const dirName = centerName.trim().toUpperCase();
    if (!(await reqPathExists(res, dirName))) return;

    const ninjaId = getUuid(properName);
    if (isCreating) {
      await createFile(
        `${dirName}/${ninjaId}.json`,
        JSON.stringify(DEFAULT_NINJA_DATA(properName)),
      );
    } else {
      await deleteFile(`${dirName}/${ninjaId}.json`);
    }

    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

/**
 * Updates a ninja's progress in a center.
 * @param {Request} req
 * @param {Response} res
 */
const updateNinja = async function (req, res) {
  const centerName = req.params.centerName;
  const ninjaId = req.params.ninjaId;
  const data = req.body ?? {};

  if (!centerName || !ninjaId) {
    return res.status(400).json({
      error: "no ninja id or center provided",
    });
  }
  if (typeof data !== "object" || Array.isArray(data)) {
    return res.status(400).json({
      error: "body must have 'center' (string) & 'data' (object)",
    });
  }

  try {
    const dirName = centerName.trim().toUpperCase();
    if (!(await reqPathExists(res, dirName))) return;
    if (!(await reqFileExists(res, ninjaId + ".json", dirName))) return;

    // Yes, it does seem bad to freely allow the client to update the ninja
    // data for us (especially without validation), but at the end of the day
    // this isnt a high-tech industry project. If we want to add it in the
    // future we can, but now, it doesnt seem necessary...
    await createFile(
      `${dirName}/${ninjaId}.json`,
      JSON.stringify({
        name: (data.name ?? "unknown").toLowerCase(),
        checks: data.checks ?? "",
        previousChecks: data.previousChecks ?? "",
        lastUpdate: new Date().toDateString(),
      }),
    );

    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

module.exports = {
  updateCenterList,
  updateNinjaList,
  updateNinja,
};
