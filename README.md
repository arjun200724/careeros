# CareerOS: Your Future. Decoded. Your Career. Designed.

## 1. Chosen Vertical
**AI-Powered Career OS: From Career Confusion to Career Clarity.** 
Many college and high school students face overwhelming career confusion — unsure which career path to choose, how to build proven skills, or which hackathons and internships to pursue. CareerOS connects confusion to clarity through a unified AI-powered platform.

---

## 2. Approach and Logic
CareerOS uses a deterministic calculation engine combined with verified project evidence and an AI assistant. 
- **Example Decision Logic**: When student Aarav's consistency drops below 60% or he accumulates more than 2 overdue tasks, the **Career Guardian** calculates a workload overflow. Clicking "Fix my plan" (or asking Ask CareerOS to "adjust my plan") automatically redistributes remaining uncompleted tasks across subsequent weeks so that no week exceeds Aarav's 10 hours/week study limit, updating his Job Ready Score instantly.

---

## 3. How It Works
1. **Command Center & Guardian**: Real-time Job Ready Score, workload alerts, Next Best Action tracking, and weekly action plans.
2. **About Me & Jobs**: Persona profiles (Aarav, Priya, Sneha, Blank), skill assessments, and career discovery.
3. **My Skills & Compare**: Skill radar charts, skill calibration, and side-by-side job comparisons with study pacing.
4. **My Plan**: 12-week structured roadmaps with task completion checklists and estHours tracking.
5. **Opportunities**: Tracker for hackathons, internships, and events with automated urgency tags and skill match percentages.
6. **My Projects & Resume**: Proof-of-Skill project submission with 5-criterion rubric evaluation and resume helper.
7. **AI Coach & Ask CareerOS**: Global assistant drawer available on every page, supporting Zod-validated whitelisted actions (`navigate`, `complete_task`, `adjust_plan`, etc.) with confirmation controls.

---

## 4. Assumptions
- Students commit 8–20 hours weekly to their learning roadmaps.
- Project evidence submissions accurately describe the student's implementation.

---

## 5. Tech Stack
- **Frontend**: React 19, Vite 8, TypeScript, Tailwind CSS 4, Recharts, Lucide React.
- **Backend**: Node.js, Express (with Vite dev middleware integration).
- **AI**: `@google/genai` SDK using `gemini-3.5-flash-lite` with function calling and server-side secret protection.
- **Validation & Testing**: Zod, Vitest.

---

## 6. Setup Steps
1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and set your server-side `GEMINI_API_KEY`:
   ```bash
   cp .env.example .env
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

---

## 7. How to Run Tests
Run the unit test suite with Vitest:
```bash
npm test
```
