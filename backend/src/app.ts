import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import h3Routes from "./routes/h3.routes";
import weatherRoutes from "./routes/weather.routes";

const app = express();

app.use(cors());
app.use(helmet());
app.use(morgan("dev"));
app.use(express.json());

app.use("/api/h3", h3Routes);
app.use("/api/weather", weatherRoutes);

export default app;