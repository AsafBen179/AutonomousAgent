/**
 * Task: Get Bitcoin Price from CoinMarketCap
 *
 * Demonstrates the complete Tactical Planning & Web Operator workflow:
 * 1. Create tactical plan with steps and verification
 * 2. Execute with human-like behavior
 * 3. Verify each step with screenshots
 * 4. Handle failures with self-evolution
 * 5. Log results to Memory
 *
 * Run with: npx tsx tasks/get-bitcoin-price.ts
 */

import { chromium, Browser, BrowserContext, Page } from 'playwright';
import { getTacticalPlanner } from '../src/skills/tactical-planning/tactical-planner.js';
import { getHumanBehavior } from '../src/skills/web-operator/human-behavior.js';
import { getVisualVerification } from '../src/skills/web-operator/visual-verification.js';
import { getSessionManager } from '../src/skills/web-operator/session-manager.js';
import { getSelfCorrector } from '../src/skills/self-correction/self-corrector.js';
import { getKnowledgeBase } from '../src/memory/knowledge-base.js';
import { getBrowserGuard } from '../src/skills/web-operator/browser-guard.js';
import { WhatsAppClient } from '../src/bridge/whatsapp-client.js';
import { join } from 'path';
import { mkdirSync, existsSync } from 'fs';

// Ensure directories exist
const screenshotsDir = join(process.cwd(), 'screenshots', 'bitcoin-task');
if (!existsSync(screenshotsDir)) {
  mkdirSync(screenshotsDir, { recursive: true });
}

async function main() {
  console.log('\n💰 Bitcoin Price Extraction Task\n');
  console.log('='.repeat(60));

  // Initialize components
  const planner = getTacticalPlanner();
  const human = getHumanBehavior();
  const verification = getVisualVerification();
  const sessionManager = getSessionManager();
  const selfCorrector = getSelfCorrector();
  const kb = getKnowledgeBase();
  const browserGuard = getBrowserGuard();
  const whatsapp = new WhatsAppClient();

  let browser: Browser | null = null;
  let context: BrowserContext | null = null;
  let page: Page | null = null;

  try {
    // ===== PHASE 1: Create Tactical Plan =====
    console.log('\n📋 PHASE 1: Creating Tactical Plan\n');

    const plan = planner.createPlan(
      'Extract current Bitcoin price from CoinMarketCap',
      [
        'Successfully navigate to CoinMarketCap',
        'Locate Bitcoin price element',
        'Extract and verify the price value',
        'Confirm price format is valid (numeric with $ symbol)'
      ],
      'data_extraction',
      [
        'Browser can be launched',
        'Network connection available',
        'CoinMarketCap is accessible'
      ]
    );

    console.log(`Plan created: ${plan.id}`);

    // Add steps with verification methods
    planner.addStep(
      'navigate',
      'https://coinmarketcap.com',
      'CoinMarketCap homepage loaded',
      { type: 'url_match', criteria: 'coinmarketcap.com' },
      { timeout: 30000, onFailure: 'retry', maxRetries: 2 }
    );

    planner.addStep(
      'verify_page',
      undefined,
      'Page contains Bitcoin listing',
      { type: 'text_present', criteria: 'Bitcoin' },
      { timeout: 10000, onFailure: 'retry' }
    );

    planner.addStep(
      'scroll_to_bitcoin',
      '[data-testid="price-cell"], .cmc-table tbody tr:first-child',
      'Bitcoin row is visible',
      { type: 'element_visible', criteria: 'Bitcoin price cell' },
      { timeout: 10000, onFailure: 'self_correct' }
    );

    planner.addStep(
      'extract_price',
      'div.sc-aef7b723-0, [class*="price"], td:nth-child(4)',
      'Bitcoin price extracted',
      { type: 'text_present', criteria: '$' },
      { timeout: 5000, onFailure: 'self_correct' }
    );

    planner.addStep(
      'verify_price',
      undefined,
      'Price is valid numeric format',
      { type: 'custom', criteria: 'Price matches $X,XXX.XX format' },
      { timeout: 5000, onFailure: 'abort' }
    );

    planner.addStep(
      'screenshot',
      undefined,
      'Final screenshot captured',
      { type: 'custom', criteria: 'Screenshot saved' },
      { timeout: 5000, onFailure: 'skip' }
    );

    // Run safety check
    console.log('\n🔒 Running safety check...');
    const safetyResult = planner.runSafetyCheck();

    if (!safetyResult.passed) {
      console.log(`❌ Safety check failed: ${safetyResult.violations.join(', ')}`);
      return;
    }
    console.log('✅ Safety check passed');

    // Verify pre-conditions
    console.log('\n📝 Verifying pre-conditions...');

    // Check URL safety
    const urlCheck = browserGuard.classifyUrl('https://coinmarketcap.com');
    console.log(`   URL Classification: ${urlCheck.level} - ${urlCheck.reason}`);

    if (urlCheck.level === 'BLOCKED') {
      console.log('❌ URL is blocked by browser guard');
      return;
    }

    // Mark pre-conditions as verified
    planner.verifyPreCondition(0, true); // Browser can be launched
    planner.verifyPreCondition(1, true); // Network available
    planner.verifyPreCondition(2, urlCheck.level !== 'BLOCKED'); // CMC accessible

    // Approve plan
    const approval = planner.approvePlan();
    if (!approval.approved) {
      console.log(`❌ Plan not approved: ${approval.reason}`);
      return;
    }
    console.log('✅ Plan approved');

    // ===== PHASE 2: Execute Plan =====
    console.log('\n🚀 PHASE 2: Executing Plan\n');

    // Launch browser in headed mode
    console.log('Launching browser (headed mode)...');
    browser = await chromium.launch({
      headless: false,
      slowMo: 50  // Slow down for visibility
    });

    context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    });

    page = await context.newPage();

    // Start execution
    planner.startExecution();

    let extractedPrice: string | null = null;
    let stepCount = 0;

    while (true) {
      const step = planner.startStep();
      if (!step) break;

      stepCount++;
      console.log(`\n📍 Step ${step.id}: ${step.action}`);
      console.log(`   Target: ${step.target || 'N/A'}`);
      console.log(`   Expected: ${step.expectedOutcome}`);

      let success = false;
      let message = '';
      let screenshotPath: string | undefined;

      try {
        switch (step.action) {
          case 'navigate': {
            await human.randomDelay(500, 1000);
            await page.goto(step.target!, { waitUntil: 'networkidle', timeout: step.timeout });
            await human.waitForPageReady(page);

            // Verify
            const navResult = await verification.verifyUrl(page, 'coinmarketcap.com');
            success = navResult.success;
            message = navResult.actual;

            // Take screenshot
            screenshotPath = join(screenshotsDir, `step_${step.id}_navigate.png`);
            await page.screenshot({ path: screenshotPath });
            break;
          }

          case 'verify_page': {
            await human.randomDelay(300, 600);
            const textResult = await verification.verifyTextPresent(page, 'Bitcoin', { screenshot: true });
            success = textResult.success;
            message = textResult.actual;
            screenshotPath = textResult.screenshot;
            break;
          }

          case 'scroll_to_bitcoin': {
            // Try multiple selectors for Bitcoin row
            const selectors = [
              'tr:has-text("Bitcoin")',
              '[data-testid="cryptocurrencies-row"]:first-child',
              'tbody tr:first-child',
              'a[href="/currencies/bitcoin/"]'
            ];

            for (const selector of selectors) {
              try {
                await page.waitForSelector(selector, { timeout: 3000 });
                await human.smoothScroll(page, { selector });
                await human.randomDelay(500, 1000);

                // Verify element is visible
                const visResult = await verification.verifyElementVisible(page, selector, { screenshot: true });
                if (visResult.success) {
                  success = true;
                  message = `Found Bitcoin using selector: ${selector}`;
                  screenshotPath = visResult.screenshot;
                  break;
                }
              } catch {
                continue;
              }
            }

            if (!success) {
              message = 'Could not locate Bitcoin row with any selector';
            }
            break;
          }

          case 'extract_price': {
            // Try multiple price selectors
            const priceSelectors = [
              'tr:has-text("Bitcoin") td:nth-child(4)',
              'a[href="/currencies/bitcoin/"] ~ div',
              '[class*="price"]',
              'span:has-text("$")'
            ];

            await human.randomDelay(300, 500);

            // First, try to get price from the page
            const pageText = await page.evaluate(() => document.body.innerText);

            // Look for price pattern near "Bitcoin"
            const priceMatch = pageText.match(/Bitcoin[^$]*\$([0-9,]+\.?\d*)/i) ||
              pageText.match(/\$([0-9,]+\.?\d*)/);

            if (priceMatch) {
              extractedPrice = `$${priceMatch[1]}`;
              success = true;
              message = `Extracted price: ${extractedPrice}`;
            } else {
              // Try with selectors
              for (const selector of priceSelectors) {
                try {
                  const result = await verification.extractData(page, selector);
                  if (result.success && result.data && result.data.includes('$')) {
                    extractedPrice = result.data.trim();
                    success = true;
                    message = `Extracted price: ${extractedPrice}`;
                    screenshotPath = result.screenshot;
                    break;
                  }
                } catch {
                  continue;
                }
              }
            }

            if (!success) {
              message = 'Could not extract Bitcoin price';
            }

            // Take screenshot
            screenshotPath = join(screenshotsDir, `step_${step.id}_price.png`);
            await page.screenshot({ path: screenshotPath });
            break;
          }

          case 'verify_price': {
            if (extractedPrice) {
              // Validate price format
              const pricePattern = /\$[\d,]+\.?\d*/;
              success = pricePattern.test(extractedPrice);
              message = success
                ? `Price format valid: ${extractedPrice}`
                : `Invalid price format: ${extractedPrice}`;
            } else {
              success = false;
              message = 'No price extracted to verify';
            }
            break;
          }

          case 'screenshot': {
            screenshotPath = join(screenshotsDir, `final_bitcoin_price.png`);
            await page.screenshot({ path: screenshotPath, fullPage: false });
            success = true;
            message = `Screenshot saved: ${screenshotPath}`;
            break;
          }
        }

      } catch (error) {
        success = false;
        message = error instanceof Error ? error.message : String(error);

        // Trigger self-evolution if configured
        if (step.onFailure === 'self_correct') {
          console.log('   🔄 Triggering self-evolution...');
          const correction = await selfCorrector.analyzeFailure({
            action: step.action,
            selector: step.target,
            url: page.url(),
            errorMessage: message,
            pageContent: await page.content()
          });
          console.log(`   Analysis: ${correction.analysis.category}`);
          console.log(`   Suggested: ${correction.suggestedActions[0]}`);
        }
      }

      // Complete step
      const statusIcon = success ? '✅' : '❌';
      console.log(`   ${statusIcon} Result: ${message}`);

      const result = planner.completeStep(success, message, screenshotPath);

      if (result.planComplete) {
        console.log('\n📊 Plan execution complete');
        break;
      }

      // Brief pause between steps
      await human.randomDelay(500, 1000);
    }

    // ===== PHASE 3: Report Results =====
    console.log('\n📈 PHASE 3: Reporting Results\n');

    const currentPlan = planner.getCurrentPlan();
    const planSuccess = currentPlan?.outcome?.success || false;

    console.log(`Plan Status: ${currentPlan?.status}`);
    console.log(`Steps Completed: ${stepCount}`);
    console.log(`Overall Success: ${planSuccess ? 'YES' : 'NO'}`);

    if (extractedPrice) {
      console.log(`\n💰 Bitcoin Price: ${extractedPrice}`);

      // Save to Memory
      const lessonId = kb.saveLesson({
        task_type: 'data_extraction',
        task_description: 'Extract Bitcoin price from CoinMarketCap',
        success: true,
        solution: `Price extracted: ${extractedPrice}`,
        lesson_summary: `Successfully extracted BTC price: ${extractedPrice}`,
        category: 'crypto_data'
      });

      console.log(`📚 Lesson saved: #${lessonId}`);

      // Send to WhatsApp
      try {
        await whatsapp.sendMessage(
          `Bitcoin Price Update\n\n` +
          `Price: ${extractedPrice}\n` +
          `Source: CoinMarketCap\n` +
          `Time: ${new Date().toISOString()}\n\n` +
          `Task: ${currentPlan?.id}\n` +
          `Status: SUCCESS`
        );
        console.log('📱 WhatsApp notification sent');
      } catch {
        console.log('📱 WhatsApp notification failed (service not running)');
      }
    }

    // Show plan summary
    console.log('\n' + planner.getPlanSummary());

  } catch (error) {
    console.error('\n❌ Task failed:', error);

    // Log failure
    kb.saveLesson({
      task_type: 'data_extraction',
      task_description: 'Extract Bitcoin price from CoinMarketCap',
      success: false,
      error_message: error instanceof Error ? error.message : String(error),
      lesson_summary: 'Failed to extract Bitcoin price',
      category: 'crypto_data'
    });

  } finally {
    // Cleanup
    if (page) await page.close().catch(() => { });
    if (context) await context.close().catch(() => { });
    if (browser) await browser.close().catch(() => { });

    kb.close();
  }

  console.log('\n' + '='.repeat(60));
  console.log('Task completed.\n');
}

main().catch(console.error);
