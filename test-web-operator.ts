/**
 * Test: Web Operator with Planning and Safety
 * Run with: npx tsx test-web-operator.ts
 *
 * Demonstrates:
 * 1. Sequential Thinking (create plan before action)
 * 2. Browser Guard (URL safety classification)
 * 3. Web automation (navigate, screenshot)
 * 4. Memory integration (lessons consulted/saved)
 */

import { getPlanner } from './src/planner/planner.js';
import { getWebOperator } from './src/skills/web-operator/web-operator.js';
import { getBrowserGuard } from './src/skills/web-operator/browser-guard.js';
import { getKnowledgeBase } from './src/memory/knowledge-base.js';

async function main() {
  console.log('\n🧪 Web Operator Test Suite\n');
  console.log('='.repeat(60));

  const planner = getPlanner();
  const webOperator = getWebOperator(false); // Visible browser
  const browserGuard = getBrowserGuard();
  const kb = getKnowledgeBase();

  // ===== TEST 1: Browser Guard URL Classification =====
  console.log('\n📋 TEST 1: Browser Guard URL Classification\n');

  const testUrls = [
    'https://google.com/search?q=playwright',  // SAFE
    'https://stackoverflow.com/questions',      // SAFE
    'https://amazon.com/checkout',              // CAUTION
    'https://paypal.com/login',                 // RESTRICTED
    'http://192.168.1.1/admin',                 // BLOCKED
    'https://github.com/anthropics/claude',     // SAFE
  ];

  for (const url of testUrls) {
    const classification = browserGuard.classifyUrl(url);
    const emoji = {
      SAFE: '🟢',
      CAUTION: '🟡',
      RESTRICTED: '🔴',
      BLOCKED: '🚫'
    }[classification.level];

    console.log(`${emoji} ${classification.level.padEnd(10)} | ${url.substring(0, 50)}`);
  }

  // ===== TEST 2: Sequential Thinking - Create Plan =====
  console.log('\n📋 TEST 2: Sequential Thinking - Create Plan\n');

  const plan = planner.createPlan(
    'web_research',
    'Search for Playwright documentation and take a screenshot',
    [
      'Browser opens successfully',
      'Navigate to Playwright docs',
      'Screenshot is saved'
    ],
    'web_automation'
  );

  console.log(`Plan ID: ${plan.id}`);
  console.log(`Status: ${plan.status}`);
  console.log(`Risk Level: ${plan.safety.risk_level}`);
  console.log(`\nLessons Consulted: ${plan.memory_context.lessons_consulted.length}`);
  plan.memory_context.lessons_consulted.forEach((l, i) => {
    console.log(`  ${i + 1}. ${l.summary}`);
  });

  console.log(`\nPlan Steps:`);
  plan.steps.forEach(s => {
    console.log(`  ${s.id}. ${s.action}: ${s.description}`);
  });

  // Finalize the plan
  planner.finalizePlan();
  console.log(`\n✅ Plan finalized and ready for execution`);

  // ===== TEST 3: Web Operator - Browser Automation =====
  console.log('\n📋 TEST 3: Web Operator - Browser Automation\n');

  // Step 1: Launch browser
  planner.startStep(1);
  console.log('🔄 Starting Step 1: Launch browser...');

  const launchResult = await webOperator.launchBrowser();
  if (!launchResult.success) {
    console.log(`❌ Failed to launch browser: ${launchResult.message}`);
    planner.failStep(1, launchResult.message);
    return;
  }

  console.log(`✅ Browser launched (session: ${launchResult.sessionId})`);
  planner.completeStep(1, 'Browser launched successfully');

  // Step 2: Navigate to Playwright docs (SAFE URL)
  planner.startStep(2);
  console.log('\n🔄 Starting Step 2: Navigate to Playwright docs...');

  const navResult = await webOperator.navigate(
    launchResult.sessionId,
    'https://playwright.dev/docs/intro',
    { waitForLoad: true }
  );

  if (!navResult.success) {
    console.log(`❌ Navigation failed: ${navResult.error}`);
    planner.failStep(2, navResult.error || 'Navigation failed');
  } else {
    console.log(`✅ Navigated to: ${navResult.title}`);
    console.log(`   Classification: ${navResult.classification.level} (${navResult.classification.reason})`);
    planner.completeStep(2, `Navigated to ${navResult.title}`);
  }

  // Step 3: Take screenshot
  planner.startStep(3);
  console.log('\n🔄 Starting Step 3: Take screenshot...');

  const screenshotResult = await webOperator.takeScreenshot(launchResult.sessionId, {
    name: 'playwright-docs',
    fullPage: false
  });

  if (screenshotResult.success) {
    console.log(`✅ Screenshot saved: ${screenshotResult.path}`);
    planner.completeStep(3, `Screenshot saved to ${screenshotResult.path}`);
  } else {
    console.log(`❌ Screenshot failed`);
    planner.failStep(3, 'Screenshot failed');
  }

  // Get page content sample
  console.log('\n📄 Page content sample:');
  const content = await webOperator.getPageContent(launchResult.sessionId, 'text');
  if (content.success) {
    console.log(content.content.substring(0, 500) + '...');
  }

  // Complete the plan
  planner.completePlan(true, 'Successfully researched Playwright docs and captured screenshot');
  console.log('\n✅ Plan completed!');

  // ===== TEST 4: Test BLOCKED URL =====
  console.log('\n📋 TEST 4: Attempt Blocked Navigation\n');

  const blockedResult = await webOperator.navigate(
    launchResult.sessionId,
    'http://192.168.1.1/admin'
  );

  console.log(`Navigation to internal IP:`);
  console.log(`  Success: ${blockedResult.success}`);
  console.log(`  Level: ${blockedResult.classification.level}`);
  console.log(`  Reason: ${blockedResult.classification.reason}`);

  // ===== Cleanup =====
  console.log('\n🧹 Cleaning up...');
  await webOperator.closeBrowser(launchResult.sessionId);
  console.log('✅ Browser closed');

  // Show knowledge base stats
  console.log('\n📊 Knowledge Base Stats:');
  const stats = kb.getStats();
  console.log(`  Total Lessons: ${stats.total_lessons}`);
  console.log(`  Tasks Logged: ${stats.total_tasks}`);

  // Show plan file location
  console.log('\n📁 Plan saved to: plans/plan.json');

  console.log('\n' + '='.repeat(60));
  console.log('✅ All tests completed!\n');

  kb.close();
}

main().catch(error => {
  console.error('Test failed:', error);
  process.exit(1);
});
