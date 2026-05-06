import "dotenv/config";
import express from "express";
import axios from "axios";
import cors from "cors";
const OpenAI = require("openai");

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.get("/jobs", async (req, res) => {
  try {
    const { query = "", location = "", country = "USA" } = req.query;

    const hasQuery = query.trim().length > 0;
    const hasLocation = location.trim().length > 0;

    if (!hasQuery && !hasLocation) {
      return res.status(400).json({
        error: "Please provide query and/or location",
      });
    }

    const response = await axios.get(
      "https://api.adzuna.com/v1/api/jobs/us/search/1",
      {
        params: {
          app_id: process.env.ADZUNA_APP_ID,
          app_key: process.env.ADZUNA_APP_KEY,
          what: query,
          where: location,
          results_per_page: 20,
        },
      }
    );

    const rawJobs = response?.data?.results ?? [];

    const jobs = rawJobs.map((j) => ({
      id: j.id,
      title: j.title,
      company: j.company?.display_name,
      location: j.location?.display_name,
      description: j.description,
      applyLink: j.redirect_url,
      employmentType: j.contract_type,
      postedAt: j.created,
    }));

    res.json({ jobs });
  } catch (error) {
    console.error("Job fetch error:", error.message);
    res.status(500).json({ error: "Failed to fetch jobs" });
  }
});

app.post("/cover-letter", async (req, res) => {
    try {
      const { resumeText, job, ui } = req.body;
  
      const prompt = `
  Write a cover letter for:
  
  Title: ${job.title}
  Company: ${job.company}
  
  Resume:
  ${resumeText}
  `;
  
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "user", content: prompt },
        ],
      });
  
      const coverLetter = response.choices[0].message.content;
  
      res.json({ coverLetter });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Cover letter failed" });
    }
  });

app.listen(5000, () => {
  console.log("Server running on http://localhost:5000");
});