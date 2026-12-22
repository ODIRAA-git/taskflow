
import { Response } from "express";
import { AuthRequest } from "../middleware/authMiddleware";
import * as taskService from "../services/taskService";

export const getTasks = async (req: AuthRequest, res: Response) => {
  try {
    const tasks = await taskService.getAllTasks(req.userId!);
    return res.json(tasks);
  } catch {
    return res.status(500).json({
      message: "Failed to fetch tasks",
    });
  }
};

export const createTask = async (req: AuthRequest, res: Response) => {
  try {
    const { title, priority, status, projectId } = req.body;

    if (!title || typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        message: "Task title is required",
      });
    }

    const parsedProjectId =
      projectId === undefined || projectId === null || projectId === ""
        ? undefined
        : Number(projectId);

    if (
      parsedProjectId !== undefined &&
      (!Number.isInteger(parsedProjectId) || parsedProjectId <= 0)
    ) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const task = await taskService.createTask(
      title.trim(),
      priority || "Medium",
      status || "To Do",
      req.userId!,
      parsedProjectId
    );

    return res.status(201).json(task);
  } catch (error) {
    if (error instanceof Error && error.name === "ProjectNotFoundError") {
      return res.status(404).json({ message: "Project not found" });
    }

    return res.status(500).json({
      message: "Failed to create task",
    });
  }
};

export const updateTask = async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    const { title, priority, status, projectId } = req.body;

    if (!title || typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        message: "Task title is required",
      });
    }

    // undefined = leave the task's project unchanged, null = unlink it
    const parsedProjectId =
      projectId === undefined
        ? undefined
        : projectId === null || projectId === ""
          ? null
          : Number(projectId);

    if (
      typeof parsedProjectId === "number" &&
      (!Number.isInteger(parsedProjectId) || parsedProjectId <= 0)
    ) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const task = await taskService.updateTask(
      id,
      req.userId!,
      title.trim(),
      priority || "Medium",
      status || "To Do",
      parsedProjectId
    );

    return res.json(task);
  } catch (error) {
    if (error instanceof Error && error.name === "TaskNotFoundError") {
      return res.status(404).json({ message: "Task not found" });
    }

    if (error instanceof Error && error.name === "ProjectNotFoundError") {
      return res.status(404).json({ message: "Project not found" });
    }

    return res.status(500).json({
      message: "Failed to update task",
    });
  }
};

export const deleteTask = async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    await taskService.deleteTask(id, req.userId!);

    return res.status(204).send();
  } catch (error) {
    if (error instanceof Error && error.name === "TaskNotFoundError") {
      return res.status(404).json({ message: "Task not found" });
    }

    return res.status(500).json({
      message: "Failed to delete task",
    });
  }
};