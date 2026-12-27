/**
 * @author Vicente G. & Code Ninjas BC Systems
 * @description Connects API endpoints to the express server.
 */

// prettier-ignore
const {
  getCenters,
  getNinjas,
  getNinja,
} = require("./apis/entity-getter.js");
const {
  updateCenterList,
  updateNinjaList,
  updateNinja,
} = require("./apis/entity-update.js");

module.exports = {
  getCenters,
  getNinjas,
  getNinja,
  updateCenterList,
  updateNinjaList,
  updateNinja,
};
