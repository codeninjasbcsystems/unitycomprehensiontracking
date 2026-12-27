/**
 * @author Vicente G. & Code Ninjas BC Systems
 * @description Enables functionality for the landing page.
 */

const enable = (node) => {
  node.removeAttribute("disabled");
};

const disable = (node) => {
  node.setAttribute("disabled", true);
};

const updateCenterList = async function (name, isCreating, node) {
  disable(node);

  const response = await fetch("./api/update-center", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      create: isCreating,
      name: name,
    }),
  });

  if (!response.ok) {
    enable(node);
    alert("Failed to update the center list");
    return;
  }

  const data = await response.json();
  if (data.success) {
    window.location.reload();
    return;
  }

  enable(node);
};

const addCenterHandler = (event) => {
  event.stopPropagation();

  const center = prompt("Enter the new Center's initials (CNXX):");
  if (center) updateCenterList(center, true, event.target);
};

const removeCenterHandler = (event) => {
  event.stopPropagation();

  const center = prompt("Enter the initials of the Center to delete (CNXX):");
  if (center) updateCenterList(center, false, event.target);
};

const removeCtxMenuHandler = (event) => {
  const textNode = event.target.parentNode.parentNode.querySelector("button");
  updateCenterList(textNode.textContent, false, event.target);
};

const addCenterBtn = document.getElementById("add-center-btn");
const removeCenterBtn = document.getElementById("remove-center-btn");
const ctxRemove = document.querySelectorAll(
  `context-menu button[class="remove"]`,
);

addCenterBtn.addEventListener("click", addCenterHandler);
removeCenterBtn.addEventListener("click", removeCenterHandler);
ctxRemove.forEach((node) =>
  node.addEventListener("click", removeCtxMenuHandler),
);
