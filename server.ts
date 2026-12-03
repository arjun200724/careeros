import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import type { FunctionDeclaration } from '@google/genai';
import { z } from 'zod';
import {
  ASSISTANT_SYSTEM_INSTRUCTION,
  AssistantChatRequestSchema,
  MAX_ASSISTANT_HISTORY_TURNS,
  WORKSPACE_PAGES,
  parseRawFunctionCall,
  runOfflineAssistantFallback,
} from './src/lib/assistantProtocol.ts';
import type { ProposedAction } from './src/lib/assistantProtocol.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const apiKey = process.env.GEMINI_API_KEY;
const defaultAi = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;
const modelName = process.env.GEMINI_MODEL || 'models/gemini-3.5-flash-lite';

const studentSystemInstruction =
  'Write for a college student. Use simple English and short sentences. Use common job names. Avoid jargon and buzzwords. Explain any technical word in a few simple words. Be practical and friendly.';

const DiscoverRequestSchema = z.object({
  branch: z.string().max(200),
  skills: z.array(z.any()),
  interests: z.array(z.string()),
  desiredRole: z.string().max(200),
});

const EvidenceRequestSchema = z.object({
  title: z.string().max(500),
  description: z.string().max(2000),
  technologies: z.array(z.string()),
  repoUrl: z.string().url().or(z.string().max(0)).optional(),
  contribution: z.string().max(1000),
});

const ResumeRequestSchema = z.object({
  resumeText: z.string().max(8000),
  targetRole: z.string().max(200),
});

const MentorRequestSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(2000) }))
    .max(20),
  profileContext: z.any(),
});

const assistantFunctionDeclarations: FunctionDeclaration[] = [
  {
    name: 'navigate',
    description: 'Open one of the CareerOS pages for the student.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        page: {
          type: Type.STRING,
          description: `Target page ID. Must be one of: ${WORKSPACE_PAGES.join(', ')}.`,
          enum: [...WORKSPACE_PAGES],
        },
      },
      required: ['page'],
    },
  },
  {
    name: 'complete_task',
    description: 'Propose marking an existing roadmap task as completed using its exact taskId from student context.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        taskId: {
          type: Type.STRING,
          description: 'Exact ID of the task from overdueTasks or nextTasks.',
        },
      },
      required: ['taskId'],
    },
  },
  {
    name: 'reopen_task',
    description: 'Propose reopening a completed roadmap task back to pending using its exact taskId.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        taskId: {
          type: Type.STRING,
          description: 'Exact ID of the task to reopen.',
        },
      },
      required: ['taskId'],
    },
  },
  {
    name: 'adjust_plan',
    description: 'Propose rebalancing the student remaining roadmap tasks to fit their weekly study hours.',
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'add_opportunity',
    description: 'Propose adding a hackathon, internship, scholarship, or event to the Opportunities tracker.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: 'Name of the opportunity.' },
        type: {
          type: Type.STRING,
          description: 'Category of opportunity.',
          enum: ['Hackathon', 'Internship', 'Scholarship', 'Event'],
        },
        deadline: {
          type: Type.STRING,
          description: 'Deadline date string, e.g. 2026-12-20 or 20 Dec 2026.',
        },
        skills: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Skills needed for this opportunity.',
        },
        link: {
          type: Type.STRING,
          description: 'Optional http:// or https:// URL.',
        },
      },
      required: ['name', 'type', 'deadline', 'skills'],
    },
  },
  {
    name: 'set_weekly_hours',
    description: 'Propose updating weekly study hours (integer between 3 and 25).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        hours: {
          type: Type.INTEGER,
          description: 'Weekly study hours between 3 and 25.',
        },
      },
      required: ['hours'],
    },
  },
  {
    name: 'set_target_job',
    description: 'Propose changing the student target job to a supported job ID (e.g. backend-developer, full-stack-developer, data-analyst, cloud-engineer).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        jobId: {
          type: Type.STRING,
          description: 'Target job ID or simple job name.',
        },
      },
      required: ['jobId'],
    },
  },
  {
    name: 'start_interview_practice',
    description: 'Open AI Coach and start 5-question practice interview mode for a job role.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        role: {
          type: Type.STRING,
          description: 'Common job name to practice for, e.g. Backend Developer.',
        },
      },
      required: ['role'],
    },
  },
  {
    name: 'open_compare',
    description: 'Open My Skills & Compare and load two jobs side by side.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        jobA: { type: Type.STRING, description: 'First job title to compare.' },
        jobB: { type: Type.STRING, description: 'Second job title to compare.' },
      },
      required: ['jobA', 'jobB'],
    },
  },
];

function offlineFallback(action: string) {
  return {
    mode: 'offline-demo',
    warning: 'Sample output, not real AI (Gemini API key missing).',
    action,
    timestamp: new Date().toISOString(),
  };
}

export function createRateLimiter(maxPerMin = 20, windowMs = 60 * 1000) {
  const requestCounts = new Map<string, { count: number; resetTime: number }>();
  return function rateLimit(req: Request, res: Response, next: NextFunction) {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    let record = requestCounts.get(ip);
    if (!record || now > record.resetTime) {
      record = { count: 1, resetTime: now + windowMs };
      requestCounts.set(ip, record);
      return next();
    }
    if (record.count >= maxPerMin) {
      return res.status(429).json({
        error: 'Too many requests. Please wait a minute and try again.',
      });
    }
    record.count++;
    next();
  };
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('AI request timed out')), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export interface CreateAppOptions {
  aiClient?: GoogleGenAI | null;
  maxRequestsPerMin?: number;
}

export function createApp(options: CreateAppOptions = {}) {
  const ai = options.aiClient !== undefined ? options.aiClient : defaultAi;
  const app = express();

  app.use(express.json({ limit: '1mb' }));

  // Handle malformed JSON safely without leaking stack traces
  app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
    if (err && (err.type === 'entity.parse.failed' || err instanceof SyntaxError)) {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
    if (err && err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Request payload is too large.' });
    }
    return next(err);
  });

  app.use('/api', createRateLimiter(options.maxRequestsPerMin ?? 20));

  app.post('/api/career/discover', async (req: Request, res: Response) => {
    try {
      const parse = DiscoverRequestSchema.safeParse(req.body);
      if (!parse.success) {
        return res.status(400).json({ error: 'Invalid request payload' });
      }

      if (!ai) {
        return res.json({
          ...offlineFallback('discover'),
          careers: [
            {
              id: 'backend-developer',
              title: 'Backend Developer',
              domain: 'Software & Cloud',
              rationale: 'Matches your coding skills and interest in building fast server systems.',
              matchingSkills: ['TypeScript', 'Node.js'],
              missingSkills: ['PostgreSQL & SQL', 'Docker & Cloud', 'System Architecture'],
              requiredKnowledge: ['API: a way for apps to talk', 'Database indexes'],
              difficultyTier: 'Intermediate',
              effortWeeks: 12,
              effortAssumptions: 'Based on 12 hours of study each week.',
              starterProjects: ['Fast API gateway', 'Redis cache server'],
              challenges: ['Managing heavy traffic', 'Database locking'],
              nextAction: 'Complete database search module',
            },
            {
              id: 'full-stack-developer',
              title: 'Full-Stack Developer',
              domain: 'Web Apps',
              rationale: 'Combines frontend user interfaces with backend server logic.',
              matchingSkills: ['TypeScript', 'React & Vite', 'Node.js'],
              missingSkills: ['System Architecture', 'CI/CD Pipelines'],
              requiredKnowledge: ['State management', 'REST APIs'],
              difficultyTier: 'Intermediate',
              effortWeeks: 10,
              effortAssumptions: 'Assumes 10 hours/week and basic JavaScript knowledge.',
              starterProjects: ['Real-time chat board', 'Online store app'],
              challenges: ['Syncing client data', 'Page load speed'],
              nextAction: 'Build a full-stack CRUD app',
            },
            {
              id: 'data-analyst',
              title: 'Data Analyst',
              domain: 'Data & Analytics',
              rationale: 'Focuses on querying data and building charts to answer business questions.',
              matchingSkills: ['Excel', 'SQL'],
              missingSkills: ['Python for Data Analysis', 'Tableau & Data Viz'],
              requiredKnowledge: ['SQL joins', 'Data cleaning'],
              difficultyTier: 'Entry',
              effortWeeks: 8,
              effortAssumptions: 'Assumes 12 hours/week commitment.',
              starterProjects: ['Sales trends dashboard', 'Customer retention report'],
              challenges: ['Messy spreadsheet data', 'Outliers'],
              nextAction: 'Practice SQL window functions',
            },
          ],
        });
      }

      const prompt = `${studentSystemInstruction}
    Analyze the student profile and return top 3 suitable career paths using common job names (Backend Developer, Full-Stack Developer, Data Analyst, Cloud Engineer, etc.).
    User Profile: <user_data>${JSON.stringify(parse.data)}</user_data>
    IMPORTANT: This score is only a guide. It does not predict getting a job.`;

      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              careers: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    domain: { type: Type.STRING },
                    rationale: { type: Type.STRING },
                    matchingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                    missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                    requiredKnowledge: { type: Type.ARRAY, items: { type: Type.STRING } },
                    difficultyTier: { type: Type.STRING },
                    effortWeeks: { type: Type.NUMBER },
                    effortAssumptions: { type: Type.STRING },
                    starterProjects: { type: Type.ARRAY, items: { type: Type.STRING } },
                    challenges: { type: Type.ARRAY, items: { type: Type.STRING } },
                    nextAction: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'title',
                    'domain',
                    'rationale',
                    'matchingSkills',
                    'missingSkills',
                    'requiredKnowledge',
                    'difficultyTier',
                    'effortWeeks',
                    'effortAssumptions',
                    'starterProjects',
                    'challenges',
                    'nextAction',
                  ],
                },
              },
            },
            required: ['careers'],
          },
        },
      });

      const data = JSON.parse(response.text || '{}');
      return res.json({ mode: 'ai-generated', ...data });
    } catch (err) {
      console.error('Discover error:', err);
      return res.status(503).json({ error: 'AI service temporarily unavailable.' });
    }
  });

  app.post('/api/evidence/evaluate', async (req: Request, res: Response) => {
    try {
      const parse = EvidenceRequestSchema.safeParse(req.body);
      if (!parse.success) {
        return res.status(400).json({ error: 'Invalid request payload' });
      }

      if (!ai) {
        return res.json({
          ...offlineFallback('evidence-evaluate'),
          rubricScores: {
            technicalRelevance: 18,
            implementationDepth: 18,
            problemSolving: 17,
            complexity: 17,
            clarity: 18,
          },
          totalScore: 88,
          justification:
            'AI checked your project description. This is not an official certificate. Strong technical scope and clear implementation details.',
          improvementTips: ['Add automated tests', 'Include performance notes in your README file'],
        });
      }

      const prompt = `${studentSystemInstruction}
    Evaluate the submitted project evidence against a 5-criterion rubric (Technical Relevance, Implementation Depth, Problem-Solving, Complexity, Clarity). Each criterion scored 0-20.
    Project Data: <evidence>${JSON.stringify(parse.data)}</evidence>
    IMPORTANT: AI checked your project description. This is not an official certificate.`;

      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              rubricScores: {
                type: Type.OBJECT,
                properties: {
                  technicalRelevance: { type: Type.NUMBER },
                  implementationDepth: { type: Type.NUMBER },
                  problemSolving: { type: Type.NUMBER },
                  complexity: { type: Type.NUMBER },
                  clarity: { type: Type.NUMBER },
                },
                required: [
                  'technicalRelevance',
                  'implementationDepth',
                  'problemSolving',
                  'complexity',
                  'clarity',
                ],
              },
              totalScore: { type: Type.NUMBER },
              justification: { type: Type.STRING },
              improvementTips: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['rubricScores', 'totalScore', 'justification', 'improvementTips'],
          },
        },
      });

      const data = JSON.parse(response.text || '{}');
      return res.json({ mode: 'ai-generated', ...data });
    } catch (err) {
      console.error('Evidence evaluation error:', err);
      return res.status(503).json({ error: 'AI service unavailable.' });
    }
  });

  app.post('/api/resume/analyze', async (req: Request, res: Response) => {
    try {
      const parse = ResumeRequestSchema.safeParse(req.body);
      if (!parse.success) {
        return res.status(400).json({ error: 'Invalid request payload' });
      }

      if (!ai) {
        return res.json({
          ...offlineFallback('resume-analyze'),
          strengths: ['Clear project titles', 'Good mention of modern tech stack (TypeScript, Node)'],
          missingKeywords: ['CI/CD', 'Database Indexing', 'Unit Testing'],
          suggestions: [
            'Quantify project impact (e.g. improved speed by 20%)',
            'Highlight teamwork in hackathons',
          ],
          alignmentFeedback:
            'Your resume accurately reflects your technical projects but can emphasize reliability more strongly.',
        });
      }

      const prompt = `${studentSystemInstruction}
    Analyze the resume text against target role ${parse.data.targetRole}. Never invent experience, metrics, marks or qualifications.
    Resume: <resume>${parse.data.resumeText}</resume>`;

      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
              suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
              alignmentFeedback: { type: Type.STRING },
            },
            required: ['strengths', 'missingKeywords', 'suggestions', 'alignmentFeedback'],
          },
        },
      });

      const data = JSON.parse(response.text || '{}');
      return res.json({ mode: 'ai-generated', ...data });
    } catch (err) {
      console.error('Resume analyze error:', err);
      return res.status(503).json({ error: 'AI service unavailable.' });
    }
  });

  app.post('/api/mentor/chat', async (req: Request, res: Response) => {
    try {
      const parse = MentorRequestSchema.safeParse(req.body);
      if (!parse.success) {
        return res.status(400).json({ error: 'Invalid request payload' });
      }

      const { messages, profileContext } = parse.data;

      if (!ai) {
        return res.json({
          ...offlineFallback('mentor-chat'),
          reply:
            'Sample output, not real AI. Make sure to complete your weekly plan and add project evidence to improve your Job Ready Score.',
        });
      }

      const systemInstruction = `${studentSystemInstruction}
    You are CareerOS AI Coach, an expert mentor for college students.
    Student Profile & Readiness Context: <context>${JSON.stringify(profileContext)}</context>
    Keep answers concise, practical, and friendly.`;

      const formattedMessages = messages.map((m) => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.content }],
      }));

      const chatSession = ai.chats.create({
        model: modelName,
        config: {
          systemInstruction,
        },
        history: formattedMessages.slice(0, -1),
      });

      const latestMessage = messages[messages.length - 1].content;
      const result = await chatSession.sendMessage({ message: latestMessage });

      return res.json({
        mode: 'ai-generated',
        reply: result.text || 'I am here to guide your career. What would you like to explore next?',
      });
    } catch (err) {
      console.error('Mentor chat error:', err);
      return res.status(503).json({ error: 'AI service unavailable.' });
    }
  });

  app.post('/api/assistant/chat', async (req: Request, res: Response) => {
    try {
      const parse = AssistantChatRequestSchema.safeParse(req.body);
      if (!parse.success) {
        return res.status(400).json({
          error:
            'Invalid chat request. Messages must be non-empty and under 2,000 characters.',
        });
      }

      const { messages, context } = parse.data;
      const trimmedMessages = messages.slice(-(MAX_ASSISTANT_HISTORY_TURNS * 2));
      const latestUserMessage =
        [...trimmedMessages].reverse().find((m) => m.role === 'user')?.content ||
        trimmedMessages[trimmedMessages.length - 1].content;

      if (!ai) {
        return res.json(runOfflineAssistantFallback(latestUserMessage, context));
      }

      const contextMessage = `<student_context>${JSON.stringify(context)}</student_context>`;
      const contents = trimmedMessages.map((m, idx) => {
        const isLast = idx === trimmedMessages.length - 1;
        if (m.role === 'user') {
          const wrappedText = isLast
            ? `${contextMessage}\n<user_message>${m.content}</user_message>`
            : `<user_message>${m.content}</user_message>`;
          return {
            role: 'user' as const,
            parts: [{ text: wrappedText }],
          };
        }
        return {
          role: 'model' as const,
          parts: [{ text: m.content }],
        };
      });

      const response = await withTimeout(
        ai.models.generateContent({
          model: modelName,
          contents,
          config: {
            systemInstruction: ASSISTANT_SYSTEM_INSTRUCTION,
            tools: [{ functionDeclarations: assistantFunctionDeclarations }],
          },
        }),
        20000
      );

      const proposedActions: ProposedAction[] = [];
      const functionCalls = response.functionCalls || [];
      for (const call of functionCalls) {
        const validated = parseRawFunctionCall(call.name, call.args);
        if (validated) {
          proposedActions.push(validated);
        }
      }

      const textReply = (response.text || '').trim();
      const reply =
        textReply ||
        (proposedActions.length > 0
          ? 'I prepared the requested action for you below.'
          : 'I checked your current CareerOS data. Ask me about your score, next task, or plan.');

      return res.json({
        mode: 'ai-generated',
        reply,
        proposedActions,
      });
    } catch (err) {
      console.error('Assistant chat error:', err);
      const safeParse = AssistantChatRequestSchema.safeParse(req.body);
      if (safeParse.success) {
        const msgs = safeParse.data.messages;
        const latest =
          [...msgs].reverse().find((m) => m.role === 'user')?.content ||
          msgs[msgs.length - 1].content;
        const fallback = runOfflineAssistantFallback(latest, safeParse.data.context);
        return res.json({
          ...fallback,
          warning: 'Live AI is currently unavailable. Showing Offline demo mode.',
        });
      }
      return res.status(503).json({
        error: 'Assistant is temporarily unavailable. Please try again shortly.',
      });
    }
  });

  app.post('/api/career/class10-streams', async (req: Request, res: Response) => {
    try {
      const { answers } = req.body;
      if (!ai) {
        return res.json({
          ...offlineFallback('class10-streams'),
          streams: [
            {
              name: 'MPC Stream (Math, Physics, Chemistry)',
              reason: 'Strong match for your math and logic aptitude.',
              subjects: ['Mathematics', 'Physics', 'Chemistry', 'Computer Science'],
              starterPlan:
                'Week 1-4: Algebra basics. Week 5-8: Motion physics. Week 9-12: Basic HTML project.',
            },
            {
              name: 'Polytechnic Diploma in Computer Engineering',
              reason: 'Great for hands-on learners who want practical tech skills early.',
              subjects: ['Programming Fundamentals', 'Basic Electronics', 'Applied Math'],
              starterPlan:
                'Week 1-4: Logic gates. Week 5-8: Python basics. Week 9-12: Calculator app project.',
            },
            {
              name: 'BiPC Stream (Biology, Physics, Chemistry)',
              reason: 'Fits your interest in science experiments and life sciences.',
              subjects: ['Biology', 'Chemistry', 'Physics'],
              starterPlan:
                'Week 1-4: Cell biology. Week 5-8: Chemical bonding. Week 9-12: Science fair project.',
            },
          ],
        });
      }

      const prompt = `${studentSystemInstruction}
    Based on the Class 10 student quiz answers: <quiz>${JSON.stringify(answers)}</quiz>, suggest 3 stream or course paths after Class 10 (e.g. MPC, BiPC, MEC/CEC, Polytechnic, ITI) with reasons, subjects to focus on, and a 12-week starter plan. No cutoff, salary or placement numbers. Label as General guidance.`;

      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              streams: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    reason: { type: Type.STRING },
                    subjects: { type: Type.ARRAY, items: { type: Type.STRING } },
                    starterPlan: { type: Type.STRING },
                  },
                  required: ['name', 'reason', 'subjects', 'starterPlan'],
                },
              },
            },
            required: ['streams'],
          },
        },
      });

      const data = JSON.parse(response.text || '{}');
      return res.json({ mode: 'ai-generated', ...data });
    } catch (err) {
      console.error('Class 10 streams error:', err);
      return res.status(503).json({ error: 'AI service unavailable.' });
    }
  });

  return app;
}

export const app = createApp();

async function startServer() {
  const isProduction =
    process.env.NODE_ENV === 'production' || process.env.npm_lifecycle_event === 'start';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareerOS server running on http://localhost:${PORT}`);
  });
}

if (!process.env.VITEST) {
  startServer();
}
