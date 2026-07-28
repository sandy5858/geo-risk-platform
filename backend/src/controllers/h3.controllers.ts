import { Request, Response } from "express";
import { redis } from "../config/redis";

export async function loadH3Cells(
    req: Request,
    res: Response
) {
    const cells: string[] = req.body.cells;
    const key: string = req.body.key;

    const pipeline = redis.multi();

    for (const cell of cells) {
        pipeline.sAdd(key, cell);
    }

    await pipeline.exec();

    res.json({
        inserted: cells.length
    });
}