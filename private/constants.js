module.exports = {
  PORT: process.env.PORT || 3030,
  LOCAL_ENV: !process.env.NODE_ENV || process.env.NODE_ENV === "development",
  GITHUB_TOKEN: process.env.GITHUB_TOKEN || "",
  DEFAULT_NINJA_DATA: (name) => ({
    name: name,
    checks: "0".repeat(52),
    previousChecks: "0".repeat(52),
    lastUpdate: new Date().toDateString(),
  }),
};
