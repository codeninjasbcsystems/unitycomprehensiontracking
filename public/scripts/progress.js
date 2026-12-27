/**
 * @author Vicente G. & Code Ninjas BC Systems
 * @description Enables functionality for the ninja comprehension page.
 */

import { Events } from "https://cdn.jsdelivr.net/gh/SharkPool-SP/js-utils/Events.js";
import { postNinjaUpdate } from "./utils/student-progress-post.js";
import { renderComprehensionChecks } from "./utils/checkbox-renderer.js";

const state = {
  center: document.body.dataset.center,
  ninjaId: document.body.dataset.ninjaId,
  name: document.body.dataset.name,
  checks: document.body.dataset.checks,
  previousChecks: document.body.dataset.previousChecks,
  currentBelt: "bronze",
  currentBeltNode: document.querySelector(".belt-selector button.active"),
  ptsEarnedSession: 0,
  ptsEarnedTotal: 0,
};

// Expose state to global scope
window._state = state;

/* Select Belt Comprehension List */
const beltSelector = document.querySelector(".belt-selector");
beltSelector.addEventListener("click", (event) => {
  event.stopPropagation();

  const btn = event.target.closest("button");
  if (!btn) return;

  state.currentBeltNode.classList.remove("active");
  state.currentBelt = btn.textContent.toLowerCase();
  state.currentBeltNode = btn;
  btn.classList.add("active");
  renderComprehensionChecks(state);
});

/* Update a Ninja's name */
const nameInput = document.getElementById("ninja-name-input");
nameInput.addEventListener("input", (event) => {
  const newName = event.target.value;

  state.name = newName.trim().toLowerCase();
});

/* Update the progression of a Ninja */
const postUpdateBtn = document.getElementById("post-update-btn");
postUpdateBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  event.target.setAttribute("disabled", true);

  postNinjaUpdate(state);
});

/* Update a specific item in the comprehension list */
Events.on("PROGRESS_UPDATE", (item, isChecked) => {
  // prettier-ignore
  state.checks = state.checks.slice(0, item.id)
    + (isChecked + 0) // convert to a bit (0 or 1)
    + state.checks.slice(item.id + 1);

  if (isChecked) {
    state.ptsEarnedSession += item.points;
    state.ptsEarnedTotal += item.points;
  } else {
    state.ptsEarnedSession -= item.points;
    state.ptsEarnedTotal -= item.points;
  }

  Events.emit("UPDATE_PTS_COUNTERS");
});

/* Updates the point counters */
Events.on("UPDATE_PTS_COUNTERS", () => {
  const ptsEarned = document.getElementById("points-earned");
  const ptsSession = document.getElementById("points-session");

  ptsEarned.style.setProperty("--num", state.ptsEarnedTotal);
  ptsSession.style.setProperty("--num", state.ptsEarnedSession);
});

renderComprehensionChecks(state);
