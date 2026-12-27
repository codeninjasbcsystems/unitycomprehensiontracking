export async function postNinjaUpdate(state) {
  const apiURL = `../../api/update-ninja/${state.center}/${state.ninjaId}`;
  const response = await fetch(apiURL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: state.name,
      checks: state.checks,
      previousChecks: state.checks,
    }),
  });

  if (!response.ok) {
    alert(`Failed to update ${state.name}'s progress`);
    return;
  }

  const data = await response.json();
  if (data.success) {
    window.location.reload();
  }
}
