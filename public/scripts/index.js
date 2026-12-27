/**
 * @author Vicente G. & Code Ninjas BC Systems
 * @description Enables functionality for the landing page.
 */

const updateCenterList = async function (name, isCreating) {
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
    alert("Failed to update the center list");
    return;
  }

  const data = await response.json();
  if (data.success) {
    window.location.reload();
  }
};

const addCenterHandler = (event) => {
  event.stopPropagation();
  event.target.setAttribute("disabled", true);

  const center = prompt("Enter the new Center's initials (CNXX):");
  if (center) updateCenterList(center, true);
};

const removeCenterHandler = (event) => {
  event.stopPropagation();
  event.target.setAttribute("disabled", true);

  const center = prompt("Enter the initials of the Center to delete (CNXX):");
  if (center) updateCenterList(center, false);
};

const removeCtxMenuHandler = (event) => {
  const textNode = event.target.parentNode.parentNode.querySelector("button");
  updateCenterList(textNode.textContent, false);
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
