import { Router } from "express";
import { loadH3Cells } from "../controllers/h3.controllers";

const router = Router();

router.post("/load", loadH3Cells);

export default router;