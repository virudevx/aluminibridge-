import type { StudentPreferences } from "@/lib/types/domain";

export const DEMO_STUDENT_PREFERENCES: StudentPreferences = {
  id: "demo-student-pref-01",
  profileId: "demo-student",
  fullName: "Aarav Kulkarni",
  email: "",
  campusName: "Sahyadri Institute of Technology (Demo Campus)",
  department: "Computer Engineering",
  graduationYear: 2027,
  skills: ["React", "TypeScript", "JavaScript", "SQL", "Git", "System Design"],
  targetCompanies: ["Microsoft", "Atlassian"],
  targetRoles: ["Frontend Engineer"],
  preferredCities: ["Pune", "Bengaluru", "Remote"],
  objective: "interview_preparation",
  introduction:
    "Final-year Computer Engineering student building React and TypeScript web projects, preparing for frontend engineering interviews.",
  portfolioUrl: "https://github.com/demo-aarav-kulkarni",
  isDemo: true,
};

export const SUGGESTED_DEPARTMENTS = [
  "Computer Engineering",
  "Information Technology",
  "Electronics & Telecommunication",
  "Data Science",
  "Mechanical Engineering",
  "Design",
];

export const SUGGESTED_SKILLS = [
  "React",
  "TypeScript",
  "JavaScript",
  "Next.js",
  "SQL",
  "Git",
  "System Design",
  "Node.js",
  "Python",
  "Java",
  "Go",
  "Docker",
  "Kubernetes",
  "AWS",
  "Figma",
  "PostgreSQL",
  "Tailwind CSS",
  "REST APIs",
];

export const SUGGESTED_COMPANIES = [
  "Microsoft",
  "Atlassian",
  "Google",
  "TCS",
  "Flipkart",
  "Razorpay",
  "Zomato",
  "Infosys",
  "Amazon",
  "Swiggy",
];

export const SUGGESTED_ROLES = [
  "Frontend Engineer",
  "Backend Engineer",
  "Full Stack Engineer",
  "Software Engineer",
  "Data Analyst",
  "Data Scientist",
  "Product Manager",
  "Product Designer",
  "Cloud Engineer",
  "DevOps Engineer",
];

export const SUGGESTED_CITIES = [
  "Pune",
  "Bengaluru",
  "Hyderabad",
  "Mumbai",
  "Delhi NCR",
  "Remote",
];
