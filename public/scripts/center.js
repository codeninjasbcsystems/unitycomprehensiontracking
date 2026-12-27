/**
 * @author Vicente G. & Code Ninjas BC Systems
 * @description Enables functionality for the center (ninja manager) page.
 */

const centerName = document.body.dataset.center;

const updateNinjaList = async function (name, isCreating) {
  const response = await fetch("../api/update-ninjas", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      create: isCreating,
      center: centerName,
      name: name,
    }),
  });

  if (!response.ok) {
    alert("Failed to update the ninja list");
    return;
  }

  const data = await response.json();
  if (data.success) {
    window.location.reload();
  }
};

const addNinjaHandler = (event) => {
  event.stopPropagation();
  event.target.setAttribute("disabled", true);

  const name = prompt("Enter the new ninja's full name:");
  if (!name) return;

  if (!name.trim().includes(" ")) {
    alert("Failed: Please enter the FULL name");
    return;
  }

  updateNinjaList(name, true);
};

const removeNinjaHandler = (event) => {
  event.stopPropagation();
  event.target.setAttribute("disabled", true);

  const name = prompt("Enter the full name of the ninja to delete:");
  if (name) updateNinjaList(name, false);
};

const removeCtxMenuHandler = (event) => {
  const textNode = event.target.parentNode.parentNode.querySelector("button");

  updateNinjaList(textNode.textContent, false);
};

const addNinjaBtn = document.getElementById("add-ninja-btn");
const removeNinjaBtn = document.getElementById("remove-ninja-btn");
const ctxRemove = document.querySelectorAll(
  `context-menu button[class="remove"]`,
);

addNinjaBtn.addEventListener("click", addNinjaHandler);
removeNinjaBtn.addEventListener("click", removeNinjaHandler);
ctxRemove.forEach((node) =>
  node.addEventListener("click", removeCtxMenuHandler),
);
