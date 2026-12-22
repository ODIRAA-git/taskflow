
import prisma from "../config/prisma";

export const getAllTasks = async (userId: number) => {
  return prisma.task.findMany({
    where: { userId },
    include: {
      project: true,
      user: { select: { id: true, name: true, email: true } },
    },
  });
};

export const createTask = async (
  title: string,
  priority: string,
  status: string,
  userId: number,
  projectId?: number
) => {
  if (projectId !== undefined) {
    const project = await prisma.project.findFirst({
      where: { id: projectId, ownerId: userId },
    });

    if (!project) {
      const error = new Error("Project not found");
      error.name = "ProjectNotFoundError";
      throw error;
    }
  }

  return prisma.task.create({
    data: {
      title,
      priority,
      status,
      userId,
      projectId: projectId ?? null,
    },
  });
};

export const updateTask = async (
  id: number,
  userId: number,
  title: string,
  priority: string,
  status: string,
  projectId?: number | null
) => {
  const existingTask = await prisma.task.findFirst({
    where: { id, userId },
  });

  if (!existingTask) {
    const error = new Error("Task not found");
    error.name = "TaskNotFoundError";
    throw error;
  }

  if (typeof projectId === "number") {
    const project = await prisma.project.findFirst({
      where: { id: projectId, ownerId: userId },
    });

    if (!project) {
      const error = new Error("Project not found");
      error.name = "ProjectNotFoundError";
      throw error;
    }
  }

  return prisma.task.update({
    where: { id },
    data: {
      title,
      priority,
      status,
      ...(projectId !== undefined && { projectId }),
    },
  });
};

export const deleteTask = async (id: number, userId: number) => {
  const existingTask = await prisma.task.findFirst({
    where: { id, userId },
  });

  if (!existingTask) {
    const error = new Error("TaskNotFoundError");
    error.name = "TaskNotFoundError";
    throw error;
  }

  return prisma.task.delete({
    where: { id },
  });
};