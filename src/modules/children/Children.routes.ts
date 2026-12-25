import { Router } from "express";
import { verifyToken } from "../../middleware/auth";
import childrenController from "./Children.controller";

const router = Router();

router.post("/children", verifyToken, childrenController.createChild);
router.get("/children", verifyToken, childrenController.getChildren);
router.get("/children/:childId", verifyToken, childrenController.getChild);
router.patch("/children/:childId", verifyToken, childrenController.updateChild);
router.delete("/children/:childId", verifyToken, childrenController.deleteChild);
// The app calls /growth-records; /growthRecords is kept for older clients.
router.get(
  ["/children/:childId/growth-records", "/children/:childId/growthRecords"],
  verifyToken,
  childrenController.getGrowthRecords,
);

export default router;
