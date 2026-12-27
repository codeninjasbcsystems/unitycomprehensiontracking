/**
 * @author Vicente G. & Code Ninjas BC Systems
 * @version 2026.1.0.0
 * @description Main entry point for the server. It sets up the Express application,
 *              configures middleware, and defines routes for handling requests.
 */

/* Module Imports */
const express = require("express");
require("dotenv").config();
require("ejs");

/* Local Imports */
const { fetchAPI } = require("./private/utils.js");
const {
  getCenters,
  getNinjas,
  getNinja,
  updateCenterList,
  updateNinjaList,
  updateNinja,
} = require("./private/api.js");

/* Setup */
const PUBLIC_ROUTE = __dirname + "/public/";
const { PORT } = require("./private/constants.js");

const app = express();
app.set("trust proxy", 1);
app.set("view engine", "ejs");
app.set("views", `${__dirname}/private/views`);

/* Route Setup */
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static(PUBLIC_ROUTE));

app.use((req, _res, next) => {
  // Allow req.query to be writable as express ver 5.x disables writing to req.query
  Object.defineProperty(req, "query", {
    ...Object.getOwnPropertyDescriptor(req, "query"),
    value: req.query,
    writable: true,
  });
  next();
});

/* API */
app.get("/api/centers", getCenters);
app.get("/api/:centerName/ninjas", getNinjas);
app.get("/api/:centerName/:ninjaId", getNinja);

app.post("/api/update-center", updateCenterList);
app.post("/api/update-ninjas", updateNinjaList);
app.post("/api/update-ninja/:centerName/:ninjaId", updateNinja);

/* Pages */
app.get("/", async (req, res) => {
  const centerList = await fetchAPI(getCenters, req);

  res.render("index", {
    centers: centerList,
  });
});
app.get("/center/:centerName", async (req, res) => {
  const ninjaList = await fetchAPI(getNinjas, req);

  if (ninjaList.error) {
    res.status(404);
    res.render("404");
    return;
  }

  res.render("center", {
    name: req.params.centerName,
    ninjas: ninjaList,
  });
});
app.get("/progress/:centerName/:ninjaId", async (req, res) => {
  const info = await fetchAPI(getNinja, req);

  res.render("progress", {
    centerName: req.params.centerName,
    ninjaId: req.params.ninjaId,
    name: info.name ?? "unknown",
    progress: info.checks ?? "",
    previousChecks: info.previousChecks ?? "",
    lastUpdate: info.lastUpdate,
  });
});

app.use((_, res) => {
  res.status(404);
  res.render("404");
});

/* Start server */
app.listen(PORT, () => {
  console.log(`[!] Server running on port: ${PORT}`);
});
