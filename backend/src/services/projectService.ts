import prisma from "../config/prisma";

export const getAllProjects = async (userId: number) => {
  return prisma.project.findMany({
    where: { ownerId: userId },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      tasks: true,
    },
  });
};

export const createProject = async (
  name: string,
  userId: number,
  description?: string
) => {
  return prisma.project.create({
   data: {
  name,
  ownerId: userId,
  ...(description !== undefined && { description }),
},
  });
};

export const updateProject = async (
  id: number,
  userId: number,
  name: string,
  description?: string
) => {
  const existingProject = await prisma.project.findFirst({
    where: { id, ownerId: userId },
  });

  if (!existingProject) {
    const error = new Error("Project not found");
    error.name = "ProjectNotFoundError";
    throw error;
  }

  return prisma.project.update({
    where: { id },
    data: {
  name,
  ...(description !== undefined && { description }),
},
  });
};

export const deleteProject = async (id: number, userId: number) => {
  const existingProject = await prisma.project.findFirst({
    where: { id, ownerId: userId },
  });

  if (!existingProject) {
    const error = new Error("Project not found");
    error.name = "ProjectNotFoundError";
    throw error;
  }

  return prisma.project.delete({ where: { id } });
};