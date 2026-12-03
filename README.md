## Chosen Challenge Vertical
AI-Powered Career OS: From Career Confusion to Career Clarity
# CareerOS: Your Future. Decoded. Your Career. Designed.

## Project Links
- **Live Demo:** https://careeros-weld-eight.vercel.app/
- **GitHub Repository:** https://github.com/arjun200724/careeros

---


**AI-Powered Career OS: From Career Confusion to Career Clarity.**
Many college and high school students face overwhelming career confusion — unsure which career path to choose, how to build proven skills, or which hackathons and internships to pursue. CareerOS connects confusion to clarity through a unified AI-powered platform.

---

## Chosen Students & Journey
1. **Aarav (B.Tech CSE, 4th Year)**: Aiming for Backend Developer roles, balancing coursework with hackathons, currently overcoming workload delays with Career Guardian.
2. **Sneha (Class 10 Student)**: Exploring high school stream options (MPC, BiPC, Polytechnic) via an interactive aptitude and interest quiz.

---

## Building Blocks Used
1. **Build Your Roadmap**: Adaptive 12-week learning plans with task checklists and weekly hours tracking.
2. **Discover Opportunities**: Opportunity tracker for hackathons, internships, and scholarships with automated urgency and skill match calculations.
3. **Build and Showcase**: Proof-of-Skill passport and evidence rubric grading.
4. **Personal AI Career Agent & Ask CareerOS**: A global "Ask CareerOS" assistant panel available on every page (synced with AI Coach) that reads live student context and uses whitelisted Gemini function calling with inline confirmation controls before changing any data.

---

## Global "Ask CareerOS" Assistant
- **Available Everywhere**: Fixed bottom-right **Ask CareerOS** button opens a 380px right-side panel on desktop (full-screen drawer on mobile) that stays open across page switches and shares conversation history with the **AI Coach** workspace.
- **Live Context**: Every message sends a compact summary of the current page, student profile, target job, Job Ready Score breakdown, top 3 skill gaps, overdue and next tasks, upcoming opportunities with days left, and this week's action plan.
- **Whitelisted Actions & Confirmation**: Uses Gemini function calling restricted to a Zod-validated whitelist (`navigate`, `complete_task`, `reopen_task`, `adjust_plan`, `add_opportunity`, `set_weekly_hours`, `set_target_job`, `start_interview_practice`, `open_compare`). Navigation and comparisons run right away; all state-changing actions require clicking **Confirm** on an inline `"Do this?"` card and recalculate scores via the deterministic engine.
- **Security & Offline Demo Mode**: `GEMINI_API_KEY` stays server-side only (`POST /api/assistant/chat`), inputs are validated with Zod (max 2,000 characters, last 10 turns, 20 req/min rate limit), replies render as plain text, and an **Offline demo** fallback handles core commands (`open roadmap`, `show my score`, `what is next`, `adjust my plan`) when Live AI is unavailable.

---

## The Agent Loop
Profile Assessment → Deterministic Readiness Engine → Adaptive Roadmap Generation → Opportunity Matching → Weekly Action Plan → Ask CareerOS Assistant & Guardian Recalibration.

---

## Scalability Notes
- **Database**: Easily migrate from client-side localStorage to Firebase Firestore for cross-device persistence.
- **Opportunities Feed**: Plug in live third-party APIs (Devpost, LinkedIn, Internshala) for real-time hackathon and internship feeds.

---

## Assumptions & Limitations
- **Assumptions**: Students commit 8-15 hours weekly and provide accurate project descriptions.
- **Limitations**: AI rubric evaluation analyzes student-submitted descriptions and is not repository code inspection or accredited certification. Readiness metrics are illustrative preparation guides, not guaranteed job placement predictions.

---

## 3-Minute Demo Script (Aarav's Journey)
1. **Minute 0-1 (Home, Guardian & Ask CareerOS)**: Open CareerOS with Aarav. Notice the Guardian alert ("You are falling behind" with 3 overdue tasks). Click **Ask CareerOS** at the bottom-right, ask `"Show my score"` or `"Adjust my plan"`, and confirm the inline action card to watch the roadmap and score update live.
2. **Minute 1-2 (Opportunities & Weekly Plan)**: Switch to **Opportunities** (or ask the panel `"Open opportunities"`). See hackathons and internships sorted by urgency and skill match %. Check the Weekly Action Plan on Home and click "Accept" or "Done" on tasks.
3. **Minute 2-3 (AI Coach & Interview Practice)**: Ask `"Start interview practice"` or open **AI Coach** to see the same synced conversation, answer technical questions one by one, and review the feedback summary.
