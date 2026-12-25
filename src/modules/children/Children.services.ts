import { Gender, Prisma } from "@prisma/client";
import { prisma } from "../../../prismaClient";
import { AppError } from "../../utils/AppError";

type Page = { skip?: number; take?: number };
type ChildData = {
  name: string;
  dateOfBirth: Date;
  gender: Gender;
  doctor?: string | null;
  hospital?: string | null;
};

// The database's unique index is what prevents duplicates.
const rejectDuplicate = (error: unknown): never => {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    throw new AppError(
      "A child with this name and date of birth already exists",
      409,
    );
  }
  throw error;
};

/** The child, only if it belongs to this user. */
const getChild = async (childId: string, userId: string) => {
  const child = await prisma.child.findFirst({
    where: { id: childId, userId },
  });
  if (!child) throw new AppError("Child not found", 404);
  return child;
};

const createChild = (data: ChildData, userId: string) =>
  prisma.child.create({ data: { ...data, userId } }).catch(rejectDuplicate);

const getChildrenByUserId = (userId: string, page: Page) =>
  prisma.child.findMany({
    where: { userId },
    orderBy: [{ dateOfBirth: "asc" }, { id: "asc" }],
    ...page,
  });

const updateChild = async (
  childId: string,
  userId: string,
  data: Partial<ChildData>,
) => {
  await getChild(childId, userId);
  return prisma.child
    .update({ where: { id: childId }, data })
    .catch(rejectDuplicate);
};

const deleteChild = async (childId: string, userId: string) => {
  await getChild(childId, userId);
  await prisma.child.delete({ where: { id: childId } });
};

const getGrowthRecords = async (childId: string, userId: string, page: Page) => {
  await getChild(childId, userId);
  return prisma.growthRecord.findMany({
    where: { childId },
    orderBy: [{ date: "asc" }, { id: "asc" }],
    ...page,
  });
};

const childService = {
  getChild,
  createChild,
  getChildrenByUserId,
  updateChild,
  deleteChild,
  getGrowthRecords,
};
export default childService;
