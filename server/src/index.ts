import express, { Request, Response } from "express";
import dotenv from "dotenv";
import bodyParser from "body-parser";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
/* ROUTE IMPORTS */
import projectRoutes from "./routes/projectRoutes";
import taskRoutes from "./routes/taskRoutes";
import searchRoutes from "./routes/searchRoutes";
import userRoutes from "./routes/userRoutes";
import teamRoutes from "./routes/teamRoutes";
/* ADHD COMPANION ROUTES */
import moodRoutes from "./routes/moodRoutes";
import personalizationRoutes from "./routes/personalizationRoutes";
import focusSessionRoutes from "./routes/focusSessionRoutes";
import taskEngagementRoutes from "./routes/taskEngagementRoutes";
import biorhythmRoutes from "./routes/biorhythmRoutes";

/* CONFIGURATIONS */
dotenv.config();
const app = express();
app.use(express.json());
app.use(helmet());
app.use(helmet.crossOriginResourcePolicy({ policy: "cross-origin" }));
app.use(morgan("common"));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: false }));
app.use(cors());

/* ROUTES */
app.get("/", (req, res) => {
  res.send("This is home route");
});

app.use("/projects", projectRoutes);
app.use("/tasks", taskRoutes);
app.use("/search", searchRoutes);
app.use("/users", userRoutes);
app.use("/teams", teamRoutes);
/* ADHD COMPANION ROUTES */
app.use("/mood", moodRoutes);
app.use("/personalization", personalizationRoutes);
app.use("/focus-sessions", focusSessionRoutes);
app.use("/task-engagement", taskEngagementRoutes);
app.use("/biorhythm", biorhythmRoutes);

/* SERVER */
const port = Number(process.env.PORT) || 3000;
app.listen(port, "0.0.0.0", () => {
  console.log(`Server running on part ${port}`);
});
