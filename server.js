const express = require("express");
const fs = require("fs/promises");
const path = require("path");
const { randomUUID } = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.resolve(process.env.DATA_FILE || "./data/jobs.json");
const PUBLIC_DIR = path.join(__dirname, "public");

const STAGES = ["Applied", "Screening", "Interview", "Offer", "Rejected"];
const PRIORITIES = ["Low", "Medium", "High"];

app.use(express.json());
app.use(express.static(PUBLIC_DIR));

async function ensureStore() {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });

  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, JSON.stringify(seedJobs(), null, 2));
  }
}

async function readJobs() {
  await ensureStore();
  const raw = await fs.readFile(DATA_FILE, "utf8");
  return JSON.parse(raw);
}

async function writeJobs(jobs) {
  await fs.writeFile(DATA_FILE, JSON.stringify(jobs, null, 2));
}

function seedJobs() {
  const today = new Date();
  const iso = (offset) => {
    const date = new Date(today);
    date.setDate(today.getDate() + offset);
    return date.toISOString().slice(0, 10);
  };

  return [
    {
      id: randomUUID(),
      company: "Northstar Labs",
      role: "Junior Full Stack Developer",
      location: "Bengaluru, Hybrid",
      stage: "Interview",
      priority: "High",
      appliedDate: iso(-8),
      nextAction: "Prepare API design examples",
      nextActionDate: iso(2),
      notes: "Recruiter liked the project-first portfolio angle.",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: randomUUID(),
      company: "Finleaf",
      role: "Software Engineer Intern",
      location: "Remote",
      stage: "Screening",
      priority: "Medium",
      appliedDate: iso(-4),
      nextAction: "Send availability for phone screen",
      nextActionDate: iso(1),
      notes: "Emphasize React, REST APIs, and ownership.",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: randomUUID(),
      company: "BrightDesk",
      role: "Frontend Developer",
      location: "Pune",
      stage: "Applied",
      priority: "Low",
      appliedDate: iso(-1),
      nextAction: "Follow up with portfolio link",
      nextActionDate: iso(6),
      notes: "Strong design systems role; highlight UI polish.",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ];
}

function normalize(value) {
  return String(value || "").trim();
}

function validateJob(input) {
  const job = {
    company: normalize(input.company),
    role: normalize(input.role),
    location: normalize(input.location),
    stage: normalize(input.stage || "Applied"),
    priority: normalize(input.priority || "Medium"),
    appliedDate: normalize(input.appliedDate),
    nextAction: normalize(input.nextAction),
    nextActionDate: normalize(input.nextActionDate),
    notes: normalize(input.notes)
  };

  const errors = {};
  if (!job.company) errors.company = "Company is required.";
  if (!job.role) errors.role = "Role is required.";
  if (!STAGES.includes(job.stage)) errors.stage = "Stage is invalid.";
  if (!PRIORITIES.includes(job.priority)) errors.priority = "Priority is invalid.";
  if (!job.appliedDate) errors.appliedDate = "Applied date is required.";
  if (job.nextActionDate && Number.isNaN(Date.parse(job.nextActionDate))) {
    errors.nextActionDate = "Next action date is invalid.";
  }
  if (Number.isNaN(Date.parse(job.appliedDate))) {
    errors.appliedDate = "Applied date is invalid.";
  }

  return { job, errors };
}

function buildSummary(jobs) {
  const byStage = STAGES.reduce((acc, stage) => ({ ...acc, [stage]: 0 }), {});
  jobs.forEach((job) => {
    byStage[job.stage] = (byStage[job.stage] || 0) + 1;
  });

  const upcoming = jobs
    .filter((job) => job.nextActionDate)
    .sort((a, b) => a.nextActionDate.localeCompare(b.nextActionDate))
    .slice(0, 3);

  return {
    total: jobs.length,
    active: jobs.filter((job) => !["Offer", "Rejected"].includes(job.stage)).length,
    interviews: jobs.filter((job) => job.stage === "Interview").length,
    offers: jobs.filter((job) => job.stage === "Offer").length,
    byStage,
    upcoming
  };
}

app.get("/api/health", (req, res) => {
  res.json({ ok: true, app: "career-pulse" });
});

app.get("/api/jobs", async (req, res, next) => {
  try {
    const jobs = await readJobs();
    const query = normalize(req.query.q).toLowerCase();
    const stage = normalize(req.query.stage);
    const priority = normalize(req.query.priority);

    const filtered = jobs
      .filter((job) => !query || [job.company, job.role, job.location, job.notes].join(" ").toLowerCase().includes(query))
      .filter((job) => !stage || job.stage === stage)
      .filter((job) => !priority || job.priority === priority)
      .sort((a, b) => {
        const dateCompare = (a.nextActionDate || "9999-12-31").localeCompare(b.nextActionDate || "9999-12-31");
        return dateCompare || b.updatedAt.localeCompare(a.updatedAt);
      });

    res.json(filtered);
  } catch (error) {
    next(error);
  }
});

app.get("/api/summary", async (req, res, next) => {
  try {
    res.json(buildSummary(await readJobs()));
  } catch (error) {
    next(error);
  }
});

app.post("/api/jobs", async (req, res, next) => {
  try {
    const { job, errors } = validateJob(req.body);
    if (Object.keys(errors).length) return res.status(400).json({ errors });

    const now = new Date().toISOString();
    const newJob = { id: randomUUID(), ...job, createdAt: now, updatedAt: now };
    const jobs = await readJobs();
    jobs.push(newJob);
    await writeJobs(jobs);
    res.status(201).json(newJob);
  } catch (error) {
    next(error);
  }
});

app.put("/api/jobs/:id", async (req, res, next) => {
  try {
    const { job, errors } = validateJob(req.body);
    if (Object.keys(errors).length) return res.status(400).json({ errors });

    const jobs = await readJobs();
    const index = jobs.findIndex((item) => item.id === req.params.id);
    if (index === -1) return res.status(404).json({ message: "Job not found." });

    jobs[index] = {
      ...jobs[index],
      ...job,
      updatedAt: new Date().toISOString()
    };
    await writeJobs(jobs);
    res.json(jobs[index]);
  } catch (error) {
    next(error);
  }
});

app.delete("/api/jobs/:id", async (req, res, next) => {
  try {
    const jobs = await readJobs();
    const nextJobs = jobs.filter((job) => job.id !== req.params.id);
    if (jobs.length === nextJobs.length) return res.status(404).json({ message: "Job not found." });

    await writeJobs(nextJobs);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "index.html"));
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ message: "Something went wrong. Please try again." });
});

ensureStore().then(() => {
  app.listen(PORT, () => {
    console.log(`Career Pulse is running at http://localhost:${PORT}`);
  });
});
