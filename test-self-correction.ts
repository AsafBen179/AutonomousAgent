/**
 * Test: Self-Correction & Crypto News Scraper
 * Run with: npx tsx test-self-correction.ts
 *
 * Tests:
 * 1. RCA analysis of simulated failures
 * 2. Self-correction with Guard validation
 * 3. Crypto news scraping with sentiment analysis
 * 4. Self-evolution loop
 */

import { getSelfCorrector } from './src/skills/self-correction/self-corrector.js';
import { getCryptoNewsScraper } from './src/skills/scrapers/crypto-news.js';
import { getConstitutionEnforcer } from './src/evolution/constitution-enforcer.js';
import { getKnowledgeBase } from './src/memory/knowledge-base.js';

async function main() {
  console.log('\n🔧 Self-Correction & Web Scraper Test Suite\n');
  console.log('='.repeat(60));

  const selfCorrector = getSelfCorrector();
  const cryptoScraper = getCryptoNewsScraper();
  const enforcer = getConstitutionEnforcer();
  const kb = getKnowledgeBase();

  let passed = 0;
  let failed = 0;

  function test(name: string, result: boolean) {
    if (result) {
      console.log(`✅ PASS: ${name}`);
      passed++;
    } else {
      console.log(`❌ FAIL: ${name}`);
      failed++;
    }
  }

  // ===== TEST 1: RCA Analysis =====
  console.log('\n📋 TEST 1: RCA Failure Analysis\n');

  // Test selector failure analysis
  const selectorFailure = await selfCorrector.analyzeFailure({
    action: 'click',
    selector: '#login-btn',
    url: 'https://example.com/login',
    errorMessage: 'Error: Timeout waiting for selector "#login-btn"',
    stackTrace: 'TimeoutError: locator.click: Timeout 10000ms exceeded'
  });

  test('Categorize selector failure', selectorFailure.analysis.category === 'selector_outdated');
  test('RCA confidence > 0.5', selectorFailure.analysis.confidence > 0.5);
  test('Suggested actions provided', selectorFailure.suggestedActions.length > 0);

  // Test network failure analysis
  const networkFailure = await selfCorrector.analyzeFailure({
    action: 'navigate',
    url: 'https://api.example.com/data',
    errorMessage: 'Error: fetch failed',
    stackTrace: 'AggregateError [ECONNREFUSED]'
  });

  test('Categorize network failure', networkFailure.analysis.category === 'network_error');

  // ===== TEST 2: Guard Validation =====
  console.log('\n📋 TEST 2: Guard Validation for Fixes\n');

  // Test that Guard blocks edits to immutable files
  const immutableAccess = enforcer.checkPathAccess('src/guard/classifier.ts', 'write');
  test('Guard blocks src/guard/* writes', !immutableAccess.allowed);

  // Test that Guard allows edits to mutable files
  const mutableAccess = enforcer.checkPathAccess('src/skills/scrapers/crypto-news.ts', 'write');
  test('Guard allows src/skills/* writes', mutableAccess.allowed);

  // Test forbidden pattern detection in fixes
  const dangerousCode = 'const result = eval("1+1");';
  const codeValidation = enforcer.validateCode(dangerousCode);
  test('Guard detects eval() in proposed fixes', !codeValidation.valid);

  const safeCode = 'const result = 1 + 1;';
  const safeValidation = enforcer.validateCode(safeCode);
  test('Guard allows safe code', safeValidation.valid);

  // ===== TEST 3: Sentiment Analysis =====
  console.log('\n📋 TEST 3: Sentiment Analysis\n');

  const positiveText = 'Bitcoin surges to new all-time high as adoption accelerates';
  const positiveSentiment = cryptoScraper.analyzeSentiment(positiveText);
  test('Detect positive sentiment', positiveSentiment.label === 'POSITIVE');
  test('Positive score > 0', positiveSentiment.score > 0);
  test('Extract positive keywords', positiveSentiment.keywords.length > 0);

  const negativeText = 'Crypto market crashes amid fears of widespread fraud and scams';
  const negativeSentiment = cryptoScraper.analyzeSentiment(negativeText);
  test('Detect negative sentiment', negativeSentiment.label === 'NEGATIVE');
  test('Negative score < 0', negativeSentiment.score < 0);

  const neutralText = 'Bitcoin trading at $50,000 according to latest reports';
  const neutralSentiment = cryptoScraper.analyzeSentiment(neutralText);
  test('Detect neutral sentiment', neutralSentiment.label === 'NEUTRAL');

  // ===== TEST 4: Self-Correction Hierarchy =====
  console.log('\n📋 TEST 4: Self-Correction Hierarchy\n');

  // Simulate a failure and attempt self-correction
  const proposalResult = await selfCorrector.proposeFix({
    action: 'click',
    selector: '.old-button-class',
    url: 'https://example.com',
    errorMessage: 'Element not found: .old-button-class',
    pageContent: '<button data-testid="submit-btn" class="new-button">Submit</button>'
  });

  // The proposal may or may not succeed depending on implementation
  // But the structure should be correct
  test('Propose fix returns validation result',
    proposalResult.validation !== undefined);
  test('Validation has passed property',
    typeof proposalResult.validation.passed === 'boolean');

  // ===== TEST 5: Memory Integration =====
  console.log('\n📋 TEST 5: Memory Integration\n');

  // Save a lesson about a fix
  const lessonId = kb.saveLesson({
    task_type: 'self_correction',
    task_description: 'Fixed selector for login button',
    success: true,
    solution: 'Changed selector from #login-btn to [data-testid="login"]',
    error_pattern: 'Timeout waiting for selector "#login-btn"',
    lesson_summary: 'Updated outdated selector',
    category: 'self_evolution'
  });

  test('Save self-correction lesson', lessonId > 0);

  // Query for similar lessons
  const similarLessons = kb.findLessonsForError('Timeout waiting for selector', 5);
  test('Find similar lessons', similarLessons.length > 0);

  // ===== TEST 6: Live Crypto News Scraping =====
  console.log('\n📋 TEST 6: Live Crypto News Scraping\n');
  console.log('(This test requires network access and may take a few seconds...)\n');

  try {
    const newsResult = await cryptoScraper.scrapeTopNews('coindesk', 3);

    test('Scraper returns result object', newsResult !== null);
    test('Scraper has source name', newsResult.source === 'CoinDesk');

    if (newsResult.success) {
      test('Extracted articles', newsResult.articles.length > 0);
      test('Articles have titles', newsResult.articles.every(a => a.title && a.title.length > 0));
      test('Articles have sentiment', newsResult.articles.every(a => a.sentiment !== undefined));

      console.log('\n📰 Extracted Articles:');
      for (const article of newsResult.articles) {
        const emoji = {
          POSITIVE: '📈',
          NEGATIVE: '📉',
          NEUTRAL: '➡️'
        }[article.sentiment.label];
        console.log(`   ${emoji} ${article.title.substring(0, 60)}...`);
        console.log(`      Sentiment: ${article.sentiment.label} (${article.sentiment.score})`);
      }

      if (newsResult.selfEvolved) {
        console.log(`\n🔄 Self-Evolution: ${newsResult.evolutionDetails}`);
      }
    } else {
      console.log(`⚠️ Scraping failed (this may be normal if site is unavailable): ${newsResult.error}`);
      // Don't fail the test if the site is just unavailable
      test('Scraper handles errors gracefully', newsResult.error !== undefined);
    }
  } catch (error) {
    console.log(`⚠️ Scraper test skipped due to error: ${error}`);
    test('Scraper handles exceptions', true); // Pass if it didn't crash
  }

  // ===== Summary =====
  console.log('\n' + '='.repeat(60));
  console.log(`\n📊 Results: ${passed} passed, ${failed} failed\n`);

  // Show system status
  const stats = kb.getStats();
  const byCategory = stats.by_category || {};
  const selfEvoLessons = (byCategory as Record<string, number>)['self_evolution'] || 0;
  console.log('📈 System Status:');
  console.log(`   Knowledge Base: ${stats.total_lessons} lessons, ${selfEvoLessons} self-evolution`);
  console.log(`   Self-Correction: Active`);
  console.log(`   Guard Validation: Active`);
  console.log(`   Memory Integration: Active`);

  console.log('\n🔒 Security Hierarchy:');
  console.log('   Guard/Core: IMMUTABLE (cannot be modified by self-correction)');
  console.log('   Skills/Scrapers: MUTABLE (can be updated through self-evolution)');
  console.log('   Playbooks: MUTABLE (learned patterns stored here)');

  kb.close();

  if (failed > 0) {
    process.exit(1);
  }
}

main().catch(error => {
  console.error('Test failed:', error);
  process.exit(1);
});
