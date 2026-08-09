import { Router } from "express";
import { getH3CellsByKey, loadH3Cells } from "../controllers/h3.controllers";

const router = Router();

router.post("/load", loadH3Cells);
router.get("/by-key/:key", getH3CellsByKey);

export default router;