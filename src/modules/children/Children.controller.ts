import { Request, Response } from "express";
import { userIdOf } from "../../middleware/auth";
import { pagination } from "../../utils/validation";
import childService from "./Children.services";
import { createChildSchema, updateChildSchema } from "./Children.schemas";

type ChildParams = { childId: string };

const createChild = async (req: Request, res: Response) => {
  const data = createChildSchema.parse(req.body ?? {});
  const child = await childService.createChild(data, userIdOf(req));
  res.status(201).json({ message: "Child created successfully", child });
};

const getChildren = async (req: Request, res: Response) => {
  const children = await childService.getChildrenByUserId(
    userIdOf(req),
    pagination.parse(req.query),
  );
  res
    .status(200)
    .json({ message: "Children retrieved successfully", children });
};

const getChild = async (req: Request<ChildParams>, res: Response) => {
  const child = await childService.getChild(req.params.childId, userIdOf(req));
  res.status(200).json({ message: "Child retrieved successfully", child });
};

const updateChild = async (req: Request<ChildParams>, res: Response) => {
  const data = updateChildSchema.parse(req.body ?? {});
  const child = await childService.updateChild(
    req.params.childId,
    userIdOf(req),
    data,
  );
  res.status(200).json({ message: "Child updated successfully", child });
};

const deleteChild = async (req: Request<ChildParams>, res: Response) => {
  await childService.deleteChild(req.params.childId, userIdOf(req));
  res.status(204).send();
};

const getGrowthRecords = async (req: Request<ChildParams>, res: Response) => {
  const records = await childService.getGrowthRecords(
    req.params.childId,
    userIdOf(req),
    pagination.parse(req.query),
  );
  res
    .status(200)
    .json({ message: "Growth records retrieved successfully", records });
};

const childrenController = {
  createChild,
  getChildren,
  getChild,
  updateChild,
  deleteChild,
  getGrowthRecords,
};
export default childrenController;
