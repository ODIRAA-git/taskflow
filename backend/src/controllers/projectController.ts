
import { Response } from "express";
import { AuthRequest } from "../middleware/authMiddleware";
import * as projectService from "../services/projectService";

export const getProjects = async (req: AuthRequest, res: Response) => {
  try {
    const projects = await projectService.getAllProjects(req.userId!);
    return res.json(projects);
  } catch {
    return res.status(500).json({ message: "Failed to fetch projects" });
  }
};

export const createProject = async (req: AuthRequest, res: Response) => {
  try {
    const { name, description } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ message: "Project name is required" });
    }

    const project = await projectService.createProject(
      name.trim(),
      req.userId!,
      description
    );

    return res.status(201).json(project);
  } catch {
    return res.status(500).json({ message: "Failed to create project" });
  }
};

export const updateProject = async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const { name, description } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ message: "Project name is required" });
    }

    const project = await projectService.updateProject(
      id,
      req.userId!,
      name.trim(),
      description
    );

    return res.json(project);
  } catch (error) {
    if (error instanceof Error && error.name === "ProjectNotFoundError") {
      return res.status(404).json({ message: "Project not found" });
    }

    return res.status(500).json({ message: "Failed to update project" });
  }
};

export const deleteProject = async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    await projectService.deleteProject(id, req.userId!);
    return res.status(204).send();
  } catch (error) {
    if (error instanceof Error && error.name === "ProjectNotFoundError") {
      return res.status(404).json({ message: "Project not found" });
    }

    return res.status(500).json({ message: "Failed to delete project" });
  }
};