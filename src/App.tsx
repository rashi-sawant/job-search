import { useState } from "react";
import axios from "axios";
import "./App.css";

type Job = {
  id?: string;
  title: string;
  company: string;
  location?: string;
  employmentType?: string;
  postedAt?: string;
  description: string;
  applyLink: string;
  match?: number;
};

export default function JobAssistant() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [query, setQuery] = useState("frontend developer");
  const [location, setLocation] = useState("New Jersey");
  const [country, setCountry] = useState("USA");
  const [datePosted, setDatePosted] = useState("all");
  const [resumeText, setResumeText] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [coverLetters, setCoverLetters] = useState<Record<string, string>>({});
  const [coverLetterErrors, setCoverLetterErrors] = useState<
    Record<string, string>
  >({});
  const [generatingFor, setGeneratingFor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchJobs = async () => {
    try {
      setLoading(true);

      const response = await axios.get("http://localhost:5001/jobs", {
        params: {
          query,
          location,
          country,
        },
      });

      const data: Job[] = response.data?.jobs || [];
      setJobs(data.slice(0, 20));
    } catch (error) {
      console.error("Error fetching jobs:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleResumeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setResumeFile(file);

    const reader = new FileReader();
    reader.onload = () => {
      setResumeText(reader.result as string);
    };
    reader.readAsText(file);
  };

  const calculateMatch = (resume: string, desc: string) => {
    if (!resume) return 0;

    const resumeWords = resume.toLowerCase().split(/\W+/);
    const descWords = desc.toLowerCase().split(/\W+/);

    let matchCount = 0;

    descWords.forEach((word) => {
      if (resumeWords.includes(word)) matchCount++;
    });

    return Math.min(100, Math.round((matchCount / descWords.length) * 100));
  };

  const sortedJobs = jobs
    .map((job) => ({
      ...job,
      match: calculateMatch(resumeText, job.description),
    }))
    .sort((a, b) => (b.match || 0) - (a.match || 0));

  const generateCoverLetter = async (job: Job) => {
    const jobKey = job.id ?? `${job.company}-${job.title}`;
    setGeneratingFor(jobKey);

    try {
      setCoverLetterErrors((prev) => ({ ...prev, [jobKey]: "" }));

      const response = await axios.post(
        "http://localhost:5001/cover-letter",
        {
          resumeText,
          job,
          ui: {
            query,
            location,
            country,
            date_posted: datePosted,
          },
        }
      );

      const coverLetter = response.data?.coverLetter;

      setCoverLetters((prev) => ({
        ...prev,
        [jobKey]: coverLetter,
      }));
    } catch (error) {
      console.error("Cover letter error:", error);

      setCoverLetterErrors((prev) => ({
        ...prev,
        [jobKey]: "Failed to generate cover letter",
      }));
    } finally {
      setGeneratingFor(null);
    }
  };

  return (
    <div className="job-assistant">
      <h2 className="job-assistant__title">Job Search Assistant</h2>

      <div className="job-assistant__form">
        <div className="job-assistant__field">
          <div className="job-assistant__label">Title *</div>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="job-assistant__control"
          />
        </div>

        <div className="job-assistant__field">
          <div className="job-assistant__label">Location</div>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="job-assistant__control"
          />
        </div>

        <div className="job-assistant__field">
          <div className="job-assistant__label">Country</div>
          <input
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="job-assistant__control"
          />
        </div>

        <button
          type="button"
          onClick={fetchJobs}
          className="job-assistant__submit"
        >
          {loading ? "Searching..." : "Search Jobs"}
        </button>
      </div>

      <br />

      <div className="job-assistant__resume">
        <input type="file" onChange={handleResumeUpload} />
      </div>

      <br />

      {sortedJobs.map((job, index) => (
        <div key={job.id ?? index} className="job-assistant__card">
          <h3>{job.title}</h3>
          <p>
            <strong>{job.company}</strong>
          </p>
          <p>{job.location}</p>

          <p>Match: {job.match ?? 0}%</p>

          <a href={job.applyLink} target="_blank" rel="noreferrer">
            Apply Here
          </a>

          <details>
            <summary>Description</summary>
            <p className="job-assistant__description">{job.description}</p>
          </details>

          <button
            onClick={() => generateCoverLetter(job)}
            className="job-assistant__cover-letter-btn"
          >
            {generatingFor === (job.id ?? `${job.company}-${job.title}`)
              ? "Generating..."
              : "Generate Cover Letter"}
          </button>

          {coverLetters[job.id ?? `${job.company}-${job.title}`] && (
            <details>
              <summary>Cover Letter</summary>
              <pre>{coverLetters[job.id ?? `${job.company}-${job.title}`]}</pre>
            </details>
          )}

          {coverLetterErrors[job.id ?? `${job.company}-${job.title}`] && (
            <p className="job-assistant__error">
              {
                coverLetterErrors[
                  job.id ?? `${job.company}-${job.title}`
                ]
              }
            </p>
          )}
        </div>
      ))}
    </div>
  );
}