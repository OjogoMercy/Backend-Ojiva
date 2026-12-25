import { Request, Response } from "express";
import { userIdOf } from "../../middleware/auth";
import growthRecordService from "./growthRecords.services";
import {
  createRecordSchema,
  updateRecordSchema,
} from "./growthRecords.schemas";

type RecordParams = { growthRecordId: string };

const createNewRecord = async (req: Request, res: Response) => {
  const { childId, ...data } = createRecordSchema.parse(req.body ?? {});
  const growthRecord = await growthRecordService.createGrowthRecord(
    data,
    childId,
    userIdOf(req),
  );
  res
    .status(201)
    .json({ message: "Growth record created successfully", growthRecord });
};

const getRecord = async (req: Request<RecordParams>, res: Response) => {
  const growthRecord = await growthRecordService.getGrowthRecord(
    req.params.growthRecordId,
    userIdOf(req),
  );
  res
    .status(200)
    .json({ message: "Growth record retrieved successfully", growthRecord });
};

const updateRecord = async (req: Request<RecordParams>, res: Response) => {
  const data = updateRecordSchema.parse(req.body ?? {});
  const growthRecord = await growthRecordService.updateGrowthRecord(
    req.params.growthRecordId,
    userIdOf(req),
    data,
  );
  res
    .status(200)
    .json({ message: "Record updated successfully", growthRecord });
};

const deleteRecord = async (req: Request<RecordParams>, res: Response) => {
  await growthRecordService.deleteGrowthRecord(
    req.params.growthRecordId,
    userIdOf(req),
  );
  res.status(204).send();
};

const growthRecordsController = {
  createNewRecord,
  getRecord,
  updateRecord,
  deleteRecord,
};
export default growthRecordsController;
