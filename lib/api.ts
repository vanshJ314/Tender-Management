export async function updateTenderStatus(tenderId: string, status: string) {
  const res = await fetch(`/api/tenders/${tenderId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ status }),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || "Failed to update status");
  }

  return res.json();
}
