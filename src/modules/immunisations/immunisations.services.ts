import { Prisma } from "@prisma/client";
import { prisma } from "../../../prismaClient";
import { AppError } from "../../utils/AppError";

type Page = { skip?: number; take?: number };
type ImmunisationData = {
  vaccineId: string;
  dueDate: Date;
  childId: string;
  administered: boolean;
  administeredDate?: Date | null;
};
type ImmunisationChanges = {
  administered?: boolean;
  administeredDate?: Date | null;
  dueDate?: Date;
};

const assertDateMatchesStatus = (administered: boolean, givenOn?: Date | null) => {
  if (!administered && givenOn) {
    throw new AppError("A vaccine that was not given cannot have a date given", 400);
  }
};

const assertOwnsChild = async (childId: string, userId: string) => {
  const child = await prisma.child.findFirst({
    where: { id: childId, userId },
  });
  if (!child) throw new AppError("Access denied", 403);
};

const assertOwnsImmunisation = async (id: string, userId: string) => {
  const immunisation = await prisma.immunisation.findFirst({
    where: { id, child: { userId } },
  });
  if (!immunisation) throw new AppError("Access denied", 403);
  return immunisation;
};

const createImmunisation = async (data: ImmunisationData, userId: string) => {
  await assertOwnsChild(data.childId, userId);
  assertDateMatchesStatus(data.administered, data.administeredDate);
  try {
    return await prisma.immunisation.create({ data });
  } catch (error) {
    // The app's sync queue treats 409 as "already saved".
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError("Immunisation already recorded", 409);
    }
    throw error;
  }
};

const getImmunisationsByChild = async (
  childId: string,
  userId: string,
  page: Page,
) => {
  await assertOwnsChild(childId, userId);
  return prisma.immunisation.findMany({
    where: { childId },
    orderBy: [{ dueDate: "asc" }, { id: "asc" }],
    ...page,
  });
};

const updateImmunisation = async (
  id: string,
  userId: string,
  changes: ImmunisationChanges,
) => {
  const current = await assertOwnsImmunisation(id, userId);
  const administered = changes.administered ?? current.administered;
  assertDateMatchesStatus(administered, changes.administeredDate);
  return prisma.immunisation.update({
    where: { id },
    // Marking a vaccine as not given also removes the date it was given.
    data: administered ? changes : { ...changes, administeredDate: null },
  });
};

const deleteImmunisation = async (id: string, userId: string) => {
  await assertOwnsImmunisation(id, userId);
  await prisma.immunisation.delete({ where: { id } });
};

const immunisationService = {
  createImmunisation,
  getImmunisationsByChild,
  updateImmunisation,
  deleteImmunisation,
};
export default immunisationService;
