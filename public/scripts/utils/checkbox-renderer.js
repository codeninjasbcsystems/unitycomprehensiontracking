import { Events } from "https://cdn.jsdelivr.net/gh/SharkPool-SP/js-utils/Events.js";
import checklist from "../../checklist.json" with { type: "json" };

const template = document.getElementById("check-item-template");
const list = document.getElementById("checklist-container");

const clearList = () => {
  // Skip the first child since its the template.
  const children = Array.from(list.children);
  for (let i = children.length - 1; i > 0; i--) {
    list.children[i].remove();
  }
};

const newCheckItem = (item, isCheckedSession, isCheckedBefore) => {
  const node = template.cloneNode(true);
  node.removeAttribute("style");
  node.id = "check-" + item.id;
  node.querySelector("input").checked = isCheckedSession || isCheckedBefore;
  node.querySelector(".check-label").textContent = item.text;
  node.querySelector(".check-points").textContent = item.points;

  if (isCheckedBefore) {
    node.setAttribute("disabled", true);
  }
  if (item.points >= 10) {
    node.querySelector(".check-points").style.color = "#e00000";
  } else if (item.points >= 8) {
    node.querySelector(".check-points").style.color = "#ebac00";
  }

  node.addEventListener("input", (event) => {
    event.stopPropagation();

    Events.emit("PROGRESS_UPDATE", item, event.target.checked);
  });

  list.appendChild(node);
};

const renderComprehensionChecks = (state) => {
  clearList();

  let ptsTotalCount = 0;
  let ptsEarnedCount = 0;
  for (const item of checklist[state.currentBelt]) {
    const isCheckedBefore = state.previousChecks.charAt(item.id) == 1;
    const isCheckedSession = state.checks.charAt(item.id) == 1;

    newCheckItem(item, isCheckedSession, isCheckedBefore);
    ptsTotalCount += item.points;
    if (isCheckedSession || isCheckedBefore) {
      ptsEarnedCount += item.points;
    }
  }

  // Call updates to the point counters
  const ptsAvailiable = document.getElementById("points-available");
  ptsAvailiable.textContent = ptsTotalCount;
  state.ptsEarnedTotal = ptsEarnedCount;
  Events.emit("UPDATE_PTS_COUNTERS");
};

export { renderComprehensionChecks };
