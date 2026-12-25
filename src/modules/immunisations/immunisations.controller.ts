import { Request, Response } from "express";
import { userIdOf } from "../../middleware/auth";
import { pagination } from "../../utils/validation";
import immunisationService from "./immunisations.services";
import {
  createImmunisationSchema,
  updateImmunisationSchema,
} from "./immunisations.schemas";

type ImmunisationParams = { immunisationId: string };

const createImmunisation = async (req: Request, res: Response) => {
  const data = createImmunisationSchema.parse(req.body ?? {});
  const immunisation = await immunisationService.createImmunisation(
    data,
    userIdOf(req),
  );
  res
    .status(201)
    .json({ message: "Immunisation created successfully", immunisation });
};

const getImmunisationsByChild = async (
  req: Request<{ childId: string }>,
  res: Response,
) => {
  const immunisations = await immunisationService.getImmunisationsByChild(
    req.params.childId,
    userIdOf(req),
    pagination.parse(req.query),
  );
  res.status(200).json({ message: "List of immunisations", immunisations });
};

const updateImmunisation = async (
  req: Request<ImmunisationParams>,
  res: Response,
) => {
  const changes = updateImmunisationSchema.parse(req.body ?? {});
  const immunisation = await immunisationService.updateImmunisation(
    req.params.immunisationId,
    userIdOf(req),
    changes,
  );
  res
    .status(200)
    .json({ message: "Immunisation updated successfully", immunisation });
};

const deleteImmunisation = async (
  req: Request<ImmunisationParams>,
  res: Response,
) => {
  await immunisationService.deleteImmunisation(
    req.params.immunisationId,
    userIdOf(req),
  );
  res.status(204).send();
};

const immunisationController = {
  createImmunisation,
  getImmunisationsByChild,
  updateImmunisation,
  deleteImmunisation,
};
export default immunisationController;
