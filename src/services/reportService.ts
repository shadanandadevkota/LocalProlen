import { Report } from "../types";

export async function fetchReports(): Promise<Report[]> {
  const res = await fetch("/api/reports");
  return res.json();
}

export async function createReport(report: Partial<Report>): Promise<Report> {
  const res = await fetch("/api/reports", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(report),
  });
  return res.json();
}

export async function updateReport(id: string, updates: Partial<Report>): Promise<Report> {
  const res = await fetch(`/api/reports/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates),
  });
  return res.json();
}

export async function deleteReport(id: string): Promise<void> {
  await fetch(`/api/reports/${id}`, { method: "DELETE" });
}
