import { apiFetch } from "./apiFetch";

const API_URL = "http://localhost:5001/api/projects";

export const getProjects = async () => {
  const response = await apiFetch(API_URL);

  if (!response.ok) {
    throw new Error("Failed to fetch projects");
  }

  return response.json();
};

export const createProject = async (
  name: string,
  description: string
) => {
  const response = await apiFetch(API_URL, {
    method: "POST",
    body: JSON.stringify({
      name,
      description,
    }),
  });

  if (!response.ok) {
    throw new Error("Failed to create project");
  }

  return response.json();
};
export const updateProject = async (
  id: number,
  name: string,
  description: string
) => {
  const response = await apiFetch(`${API_URL}/${id}`, {
    method: "PUT",
    body: JSON.stringify({
      name,
      description,
    }),
  });

  if (!response.ok) {
    throw new Error("Failed to update project");
  }

  return response.json();
};
export const deleteProject = async (id: number) => {
  const response = await apiFetch(`${API_URL}/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error("Failed to delete project");
  }
};