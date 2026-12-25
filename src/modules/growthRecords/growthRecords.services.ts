import { prisma } from "../../../prismaClient";
import { AppError } from "../../utils/AppError";

type RecordData = { height: number; weight: number; date?: Date };

/** The record, only if its child belongs to this user. */
const getGrowthRecord = async (growthRecordId: string, userId: string) => {
  const record = await prisma.growthRecord.findFirst({
    where: { id: growthRecordId, child: { userId } },
  });
  if (!record) throw new AppError("Access denied", 403);
  return record;
};

const createGrowthRecord = async (
  { height, weight, date }: RecordData,
  childId: string,
  userId: string,
) => {
  const child = await prisma.child.findFirst({
    where: { id: childId, userId },
  });
  if (!child) throw new AppError("Access denied", 403);

  return prisma.growthRecord.create({
    data: { height, weight, date: date ?? new Date(), childId },
  });
};

const updateGrowthRecord = async (
  growthRecordId: string,
  userId: string,
  data: Partial<RecordData>,
) => {
  await getGrowthRecord(growthRecordId, userId);
  return prisma.growthRecord.update({ where: { id: growthRecordId }, data });
};

const deleteGrowthRecord = async (growthRecordId: string, userId: string) => {
  await getGrowthRecord(growthRecordId, userId);
  await prisma.growthRecord.delete({ where: { id: growthRecordId } });
};

const growthRecordService = {
  getGrowthRecord,
  createGrowthRecord,
  updateGrowthRecord,
  deleteGrowthRecord,
};
export default growthRecordService;
