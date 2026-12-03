export const JOB_NAME_MAP: Record<string, string> = {
  'Backend Engineer': 'Backend Developer',
  'Full-Stack Engineer': 'Full-Stack Developer',
  'Software Engineering': 'Software Developer',
  'Data Analytics': 'Data Analyst',
  'AI/ML': 'AI / Machine Learning Developer',
  'Cloud/DevOps': 'Cloud Engineer',
  'Cybersecurity': 'Security Analyst',
  'Product Management': 'Product Manager',
  'UI/UX': 'UI/UX Designer'
};

export function getSimpleJobName(role: string): string {
  return JOB_NAME_MAP[role] || role;
}

export const SIDEBAR_LABELS = {
  command: 'Home',
  discovery: 'About Me & Jobs',
  xray: 'My Skills & Compare',
  roadmap: 'My Plan',
  proof: 'My Projects & Resume',
  mentor: 'AI Coach',
  chat: 'Google Chat'
};
