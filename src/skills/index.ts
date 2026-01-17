#!/usr/bin/env node
/**
 * Skills MCP Server
 *
 * Unified server providing:
 * - Sequential Thinking (Planning)
 * - Web Operator (Browser Automation)
 * - Memory Integration (Knowledge Base)
 * - Safety Guards (Execution + Browser)
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema
} from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';

import { getPlanner } from '../planner/planner.js';
import { getWebOperator } from './web-operator/web-operator.js';
import { getBrowserGuard } from './web-operator/browser-guard.js';
import { getKnowledgeBase } from '../memory/knowledge-base.js';

// Initialize components
const planner = getPlanner();
const webOperator = getWebOperator(false); // Run with visible browser for demo
const browserGuard = getBrowserGuard();
const kb = getKnowledgeBase();

// Tool schemas
const CreatePlanSchema = z.object({
  task_type: z.string().describe('Type: bug_fix, feature, research, automation, installation, etc.'),
  description: z.string().describe('What you want to accomplish'),
  success_criteria: z.array(z.string()).describe('How to know when done'),
  category: z.string().optional().describe('Category for memory lookup')
});

const AddPlanStepSchema = z.object({
  action: z.string().describe('Action name'),
  description: z.string().describe('What this step does'),
  dependencies: z.array(z.number()).optional().describe('Step IDs this depends on')
});

const StepUpdateSchema = z.object({
  step_id: z.number().describe('Step ID'),
  result: z.string().optional().describe('Result if completing'),
  error: z.string().optional().describe('Error if failing')
});

const NavigateSchema = z.object({
  session_id: z.string().optional().describe('Browser session ID'),
  url: z.string().describe('URL to navigate to'),
  wait_for_load: z.boolean().optional().describe('Wait for network idle')
});

const ScreenshotSchema = z.object({
  session_id: z.string().describe('Browser session ID'),
  name: z.string().optional().describe('Screenshot name'),
  full_page: z.boolean().optional().describe('Capture full page')
});

const ClickSchema = z.object({
  session_id: z.string().describe('Browser session ID'),
  selector: z.string().describe('CSS selector to click')
});

const TypeSchema = z.object({
  session_id: z.string().describe('Browser session ID'),
  selector: z.string().describe('CSS selector for input'),
  text: z.string().describe('Text to type')
});

// Create MCP Server
const server = new Server(
  {
    name: 'agent-skills',
    version: '1.0.0'
  },
  {
    capabilities: {
      tools: {}
    }
  }
);

// List all tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      // === PLANNING TOOLS ===
      {
        name: 'create_plan',
        description: `Create a multi-step execution plan for a complex task.

IMPORTANT: Call this BEFORE starting any complex task. The planner will:
1. Consult the Memory Engine for relevant past lessons
2. Generate a structured plan with steps
3. Identify potential warnings from past failures
4. Assess the risk level of the task

This enables Sequential Thinking - planning before action.`,
        inputSchema: {
          type: 'object',
          properties: {
            task_type: { type: 'string', description: 'Type of task' },
            description: { type: 'string', description: 'What to accomplish' },
            success_criteria: {
              type: 'array',
              items: { type: 'string' },
              description: 'How to know when done'
            },
            category: { type: 'string', description: 'Category for memory lookup' }
          },
          required: ['task_type', 'description', 'success_criteria']
        }
      },
      {
        name: 'add_plan_step',
        description: 'Add a custom step to the current plan',
        inputSchema: {
          type: 'object',
          properties: {
            action: { type: 'string', description: 'Action name' },
            description: { type: 'string', description: 'What this step does' },
            dependencies: {
              type: 'array',
              items: { type: 'number' },
              description: 'Step IDs this depends on'
            }
          },
          required: ['action', 'description']
        }
      },
      {
        name: 'finalize_plan',
        description: 'Mark the plan as ready for execution',
        inputSchema: { type: 'object', properties: {} }
      },
      {
        name: 'start_step',
        description: 'Begin executing a plan step',
        inputSchema: {
          type: 'object',
          properties: {
            step_id: { type: 'number', description: 'Step ID to start' }
          },
          required: ['step_id']
        }
      },
      {
        name: 'complete_step',
        description: 'Mark a step as completed',
        inputSchema: {
          type: 'object',
          properties: {
            step_id: { type: 'number', description: 'Step ID' },
            result: { type: 'string', description: 'Result of the step' }
          },
          required: ['step_id', 'result']
        }
      },
      {
        name: 'fail_step',
        description: 'Mark a step as failed (auto-saves lesson)',
        inputSchema: {
          type: 'object',
          properties: {
            step_id: { type: 'number', description: 'Step ID' },
            error: { type: 'string', description: 'Error that occurred' }
          },
          required: ['step_id', 'error']
        }
      },
      {
        name: 'complete_plan',
        description: 'Complete the entire plan (auto-saves lesson)',
        inputSchema: {
          type: 'object',
          properties: {
            success: { type: 'boolean', description: 'Whether plan succeeded' },
            summary: { type: 'string', description: 'Summary of outcome' }
          },
          required: ['success', 'summary']
        }
      },
      {
        name: 'get_plan',
        description: 'Get the current plan summary',
        inputSchema: { type: 'object', properties: {} }
      },

      // === WEB OPERATOR TOOLS ===
      {
        name: 'launch_browser',
        description: `Launch a new browser session for web automation.

The browser is controlled by Playwright and monitored by the Browser Guard.
All navigation is subject to safety checks.`,
        inputSchema: {
          type: 'object',
          properties: {
            session_id: { type: 'string', description: 'Optional session ID' }
          }
        }
      },
      {
        name: 'navigate',
        description: `Navigate to a URL with safety checks.

URLs are classified as:
- SAFE: Documentation, search engines, dev tools - auto-navigate
- CAUTION: E-commerce, email, downloads - navigate with logging
- RESTRICTED: Financial, auth, admin - requires WhatsApp approval
- BLOCKED: Malware, internal IPs, dangerous - never navigate`,
        inputSchema: {
          type: 'object',
          properties: {
            session_id: { type: 'string', description: 'Browser session ID (uses default if not specified)' },
            url: { type: 'string', description: 'URL to navigate to' },
            wait_for_load: { type: 'boolean', description: 'Wait for network idle' }
          },
          required: ['url']
        }
      },
      {
        name: 'screenshot',
        description: 'Take a screenshot of the current page for verification',
        inputSchema: {
          type: 'object',
          properties: {
            session_id: { type: 'string', description: 'Browser session ID' },
            name: { type: 'string', description: 'Screenshot name' },
            full_page: { type: 'boolean', description: 'Capture full page' }
          },
          required: ['session_id']
        }
      },
      {
        name: 'click',
        description: 'Click an element on the page',
        inputSchema: {
          type: 'object',
          properties: {
            session_id: { type: 'string', description: 'Browser session ID' },
            selector: { type: 'string', description: 'CSS selector' }
          },
          required: ['session_id', 'selector']
        }
      },
      {
        name: 'type_text',
        description: 'Type text into an input field',
        inputSchema: {
          type: 'object',
          properties: {
            session_id: { type: 'string', description: 'Browser session ID' },
            selector: { type: 'string', description: 'CSS selector for input' },
            text: { type: 'string', description: 'Text to type' }
          },
          required: ['session_id', 'selector', 'text']
        }
      },
      {
        name: 'get_page_content',
        description: 'Get the text content of the current page',
        inputSchema: {
          type: 'object',
          properties: {
            session_id: { type: 'string', description: 'Browser session ID' },
            type: { type: 'string', enum: ['text', 'html'], description: 'Content type' }
          },
          required: ['session_id']
        }
      },
      {
        name: 'classify_url',
        description: 'Check URL safety level without navigating',
        inputSchema: {
          type: 'object',
          properties: {
            url: { type: 'string', description: 'URL to classify' }
          },
          required: ['url']
        }
      },
      {
        name: 'close_browser',
        description: 'Close a browser session',
        inputSchema: {
          type: 'object',
          properties: {
            session_id: { type: 'string', description: 'Browser session ID' }
          },
          required: ['session_id']
        }
      },
      {
        name: 'list_sessions',
        description: 'List all active browser sessions',
        inputSchema: { type: 'object', properties: {} }
      }
    ]
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  switch (name) {
    // === PLANNING TOOLS ===
    case 'create_plan': {
      const parsed = CreatePlanSchema.parse(args);
      const plan = planner.createPlan(
        parsed.task_type,
        parsed.description,
        parsed.success_criteria,
        parsed.category
      );

      return {
        content: [{
          type: 'text',
          text: `📋 Plan Created: ${plan.id}\n\n` +
            `Task: ${plan.task.description}\n` +
            `Risk Level: ${plan.safety.risk_level.toUpperCase()}\n` +
            `${plan.safety.requires_approval ? '⚠️ Requires approval before execution\n' : ''}\n` +
            `📚 Lessons Consulted: ${plan.memory_context.lessons_consulted.length}\n` +
            plan.memory_context.lessons_consulted.map((l, i) =>
              `  ${i + 1}. ${l.summary}`
            ).join('\n') +
            (plan.memory_context.warnings.length > 0 ?
              `\n\n⚠️ Warnings:\n${plan.memory_context.warnings.map((w, i) =>
                `  ${i + 1}. ${w}`
              ).join('\n')}` : '') +
            `\n\n📝 Steps:\n` +
            plan.steps.map(s => `  ${s.id}. ${s.action}: ${s.description}`).join('\n') +
            `\n\nUse finalize_plan when ready to execute.`
        }]
      };
    }

    case 'add_plan_step': {
      const parsed = AddPlanStepSchema.parse(args);
      const step = planner.addStep(parsed.action, parsed.description, parsed.dependencies);

      if (!step) {
        return { content: [{ type: 'text', text: '❌ No active plan. Create one first.' }] };
      }

      return {
        content: [{ type: 'text', text: `✅ Added step ${step.id}: ${step.action}` }]
      };
    }

    case 'finalize_plan': {
      const plan = planner.finalizePlan();
      if (!plan) {
        return { content: [{ type: 'text', text: '❌ No active plan.' }] };
      }

      return {
        content: [{ type: 'text', text: `✅ Plan ${plan.id} finalized and ready for execution.` }]
      };
    }

    case 'start_step': {
      const { step_id } = args as { step_id: number };
      const step = planner.startStep(step_id);

      if (!step) {
        return { content: [{ type: 'text', text: '❌ Cannot start step (not found or dependencies not met).' }] };
      }

      return {
        content: [{ type: 'text', text: `🔄 Started step ${step_id}: ${step.action}` }]
      };
    }

    case 'complete_step': {
      const { step_id, result } = args as { step_id: number; result: string };
      const step = planner.completeStep(step_id, result);

      if (!step) {
        return { content: [{ type: 'text', text: '❌ Step not found.' }] };
      }

      return {
        content: [{ type: 'text', text: `✅ Completed step ${step_id}: ${result}` }]
      };
    }

    case 'fail_step': {
      const { step_id, error } = args as { step_id: number; error: string };
      const step = planner.failStep(step_id, error);

      if (!step) {
        return { content: [{ type: 'text', text: '❌ Step not found.' }] };
      }

      return {
        content: [{ type: 'text', text: `❌ Step ${step_id} failed: ${error}\n📝 Lesson auto-saved.` }]
      };
    }

    case 'complete_plan': {
      const { success, summary } = args as { success: boolean; summary: string };
      const plan = planner.completePlan(success, summary);

      if (!plan) {
        return { content: [{ type: 'text', text: '❌ No active plan.' }] };
      }

      return {
        content: [{
          type: 'text',
          text: `${success ? '✅' : '❌'} Plan ${plan.id} ${success ? 'completed' : 'failed'}\n` +
            `Summary: ${summary}\n` +
            `📝 Lesson saved (ID: ${plan.outcome?.lesson_saved})`
        }]
      };
    }

    case 'get_plan': {
      const summary = planner.getPlanSummary();
      return { content: [{ type: 'text', text: summary }] };
    }

    // === WEB OPERATOR TOOLS ===
    case 'launch_browser': {
      const { session_id } = args as { session_id?: string };
      const result = await webOperator.launchBrowser(session_id);

      return {
        content: [{
          type: 'text',
          text: result.success
            ? `🌐 ${result.message}\nSession ID: ${result.sessionId}`
            : `❌ ${result.message}`
        }]
      };
    }

    case 'navigate': {
      const parsed = NavigateSchema.parse(args);
      let sessionId = parsed.session_id;

      // Auto-launch browser if no session
      if (!sessionId) {
        const sessions = webOperator.listSessions();
        if (sessions.length === 0) {
          const launch = await webOperator.launchBrowser();
          if (!launch.success) {
            return { content: [{ type: 'text', text: `❌ Failed to launch browser: ${launch.message}` }] };
          }
          sessionId = launch.sessionId;
        } else {
          sessionId = sessions[0];
        }
      }

      const result = await webOperator.navigate(sessionId, parsed.url, {
        waitForLoad: parsed.wait_for_load
      });

      const emoji = {
        SAFE: '🟢',
        CAUTION: '🟡',
        RESTRICTED: '🔴',
        BLOCKED: '🚫'
      }[result.classification.level];

      if (!result.success) {
        return {
          content: [{
            type: 'text',
            text: `${emoji} Navigation failed\nURL: ${result.url}\nReason: ${result.error || result.classification.reason}`
          }]
        };
      }

      return {
        content: [{
          type: 'text',
          text: `${emoji} Navigated to: ${result.title || result.url}\nClassification: ${result.classification.level}\nSession: ${sessionId}`
        }]
      };
    }

    case 'screenshot': {
      const parsed = ScreenshotSchema.parse(args);
      const result = await webOperator.takeScreenshot(parsed.session_id, {
        name: parsed.name,
        fullPage: parsed.full_page
      });

      if (!result.success) {
        return { content: [{ type: 'text', text: '❌ Screenshot failed' }] };
      }

      return {
        content: [{
          type: 'text',
          text: `📸 Screenshot saved\nPath: ${result.path}\nURL: ${result.url}`
        }]
      };
    }

    case 'click': {
      const parsed = ClickSchema.parse(args);
      const result = await webOperator.click(parsed.session_id, parsed.selector);

      return {
        content: [{
          type: 'text',
          text: result.success ? `✅ ${result.message}` : `❌ ${result.message}`
        }]
      };
    }

    case 'type_text': {
      const parsed = TypeSchema.parse(args);
      const result = await webOperator.type(parsed.session_id, parsed.selector, parsed.text);

      return {
        content: [{
          type: 'text',
          text: result.success ? `✅ ${result.message}` : `❌ ${result.message}`
        }]
      };
    }

    case 'get_page_content': {
      const { session_id, type = 'text' } = args as { session_id: string; type?: 'text' | 'html' };
      const result = await webOperator.getPageContent(session_id, type);

      if (!result.success) {
        return { content: [{ type: 'text', text: '❌ Failed to get page content' }] };
      }

      return {
        content: [{
          type: 'text',
          text: `📄 Content from: ${result.url}\n\n${result.content.substring(0, 5000)}${result.content.length > 5000 ? '\n...(truncated)' : ''}`
        }]
      };
    }

    case 'classify_url': {
      const { url } = args as { url: string };
      const classification = browserGuard.classifyUrl(url);

      const emoji = {
        SAFE: '🟢',
        CAUTION: '🟡',
        RESTRICTED: '🔴',
        BLOCKED: '🚫'
      }[classification.level];

      return {
        content: [{
          type: 'text',
          text: `${emoji} URL Classification\n\n` +
            `URL: ${url}\n` +
            `Level: ${classification.level}\n` +
            `Category: ${classification.category}\n` +
            `Reason: ${classification.reason}\n` +
            `Requires Approval: ${classification.requiresApproval}`
        }]
      };
    }

    case 'close_browser': {
      const { session_id } = args as { session_id: string };
      const result = await webOperator.closeBrowser(session_id);

      return {
        content: [{
          type: 'text',
          text: result.success ? `✅ ${result.message}` : `❌ ${result.message}`
        }]
      };
    }

    case 'list_sessions': {
      const sessions = webOperator.listSessions();

      if (sessions.length === 0) {
        return { content: [{ type: 'text', text: '📭 No active browser sessions' }] };
      }

      const info = sessions.map(id => {
        const sessionInfo = webOperator.getSessionInfo(id);
        return `- ${id}: ${sessionInfo.url} (${sessionInfo.screenshotCount} screenshots)`;
      }).join('\n');

      return {
        content: [{ type: 'text', text: `🌐 Active Sessions:\n${info}` }]
      };
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
});

// Cleanup on exit
process.on('SIGINT', async () => {
  await webOperator.closeAll();
  process.exit(0);
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Skills MCP Server running (Planning + Web Operator)');
}

main().catch(console.error);
