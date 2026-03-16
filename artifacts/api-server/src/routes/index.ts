import { Router, type IRouter } from "express";
import healthRouter from "./health";
import pesertaRouter from "./peserta";
import kuponRouter from "./kupon";
import nfcRouter from "./nfc";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/peserta", pesertaRouter);
router.use("/kupon", kuponRouter);
router.use("/nfc", nfcRouter);

export default router;
