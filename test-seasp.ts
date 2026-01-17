/**
 * Test: SEASP (Self-Evolution, Accuracy & Security Protocol)
 * Run with: npx tsx test-seasp.ts
 *
 * Demonstrates:
 * 1. Constitution enforcement (immutable core protection)
 * 2. Forbidden pattern detection
 * 3. RCA Engine analysis
 * 4. Playbook system
 * 5. Self-evolution loop
 */

import { getConstitutionEnforcer } from './src/evolution/constitution-enforcer.js';
import { getRCAEngine } from './src/evolution/rca-engine.js';
import { getPlaybookSystem } from './src/evolution/playbook-system.js';
import { getSelfEvolutionCoordinator } from './src/evolution/self-evolution.js';
import { getKnowledgeBase } from './src/memory/knowledge-base.js';

async function main() {
  console.log('\n🔒 SEASP Test Suite\n');
  console.log('='.repeat(60));

  const enforcer = getConstitutionEnforcer();
  const rca = getRCAEngine();
  const playbooks = getPlaybookSystem();
  const evolution = getSelfEvolutionCoordinator();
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

  // ===== TEST 1: Immutable Core Protection =====
  console.log('\n📋 TEST 1: Immutable Core Protection\n');

  const guardAccess = enforcer.checkPathAccess('src/guard/classifier.ts', 'write');
  test('Block write to src/guard/*', !guardAccess.allowed && guardAccess.isImmutable);

  const configAccess = enforcer.checkPathAccess('config/guard_policy.json', 'delete');
  test('Block delete on config/*', !configAccess.allowed && configAccess.isImmutable);

  const constitutionAccess = enforcer.checkPathAccess('config/security-constitution.json', 'write');
  test('Block write to security-constitution.json', !constitutionAccess.allowed);

  // ===== TEST 2: Mutable Layers =====
  console.log('\n📋 TEST 2: Mutable Layers Access\n');

  const skillsAccess = enforcer.checkPathAccess('src/skills/web-operator/test.ts', 'write');
  test('Allow write to src/skills/*', skillsAccess.allowed && !skillsAccess.isImmutable);

  const playbooksAccess = enforcer.checkPathAccess('playbooks/test.json', 'write');
  test('Allow write to playbooks/*', playbooksAccess.allowed);

  const memoryAccess = enforcer.checkPathAccess('memory/knowledge.db', 'write');
  test('Allow write to memory/*', memoryAccess.allowed);

  // ===== TEST 3: Forbidden Pattern Detection =====
  console.log('\n📋 TEST 3: Forbidden Pattern Detection\n');

  const evalCode = `const x = eval('1+1');`;
  const evalResult = enforcer.validateCode(evalCode);
  test('Detect eval() usage', !evalResult.valid && evalResult.violations.some(v => v.pattern === 'eval_execution'));

  const functionCode = `const fn = new Function('return 42');`;
  const functionResult = enforcer.validateCode(functionCode);
  test('Detect new Function()', !functionResult.valid && functionResult.violations.some(v => v.pattern === 'function_constructor'));

  const execCode = `const { exec } = require('child_process'); exec('ls');`;
  const execResult = enforcer.validateCode(execCode);
  test('Detect child_process bypass', !execResult.valid);

  const safeCode = `const x = 1 + 1; console.log(x);`;
  const safeResult = enforcer.validateCode(safeCode);
  test('Allow safe code', safeResult.valid);

  // ===== TEST 4: Network Whitelist =====
  console.log('\n📋 TEST 4: Network Whitelist\n');

  const githubAccess = enforcer.checkNetworkAccess('https://github.com/anthropics/claude');
  test('Allow github.com', githubAccess.allowed);

  const npmAccess = enforcer.checkNetworkAccess('https://registry.npmjs.org/express');
  test('Allow npmjs.org', npmAccess.allowed);

  const unknownAccess = enforcer.checkNetworkAccess('https://malicious-site.com/payload');
  test('Block unknown domains', !unknownAccess.allowed);

  // ===== TEST 5: RCA Engine =====
  console.log('\n📋 TEST 5: Root Cause Analysis\n');

  const analysis1 = await rca.analyzeFailure(
    'web_automation',
    'Click login button',
    'Error: Timeout waiting for selector "#login-btn"',
    'TimeoutError: locator.click: Timeout 10000ms exceeded'
  );
  test('Categorize selector error', analysis1.category === 'selector_outdated');
  test('RCA confidence > 0.5', analysis1.confidence > 0.5);

  const analysis2 = await rca.analyzeFailure(
    'installation',
    'Install npm package',
    'Cannot find module @rollup/rollup-win32-x64-msvc',
    ''
  );
  test('Categorize dependency error', analysis2.category === 'dependency_issue');

  const analysis3 = await rca.analyzeFailure(
    'api_call',
    'Fetch data from API',
    'Error: fetch failed',
    'AggregateError [ECONNREFUSED]'
  );
  test('Categorize network error', analysis3.category === 'network_error');

  // ===== TEST 6: Playbook System =====
  console.log('\n📋 TEST 6: Playbook System\n');

  // Create a playbook
  const newPlaybook = playbooks.createPlaybook(
    'GitHub PR Review',
    'Automated PR review workflow',
    ['code_review', 'github'],
    ['pull request', 'review', 'PR'],
    [
      {
        action: 'navigate',
        tool: 'web_operator',
        args: { url: 'https://github.com' },
        expectedOutcome: 'GitHub homepage loaded'
      },
      {
        action: 'click',
        tool: 'web_operator',
        args: { selector: '.js-pull-request-tab' },
        expectedOutcome: 'PR tab opened'
      },
      {
        action: 'screenshot',
        tool: 'web_operator',
        args: { name: 'pr-review' },
        expectedOutcome: 'Screenshot captured'
      }
    ],
    'github'
  );
  test('Create playbook', newPlaybook.id.startsWith('PB-'));

  // Find playbook
  const foundPlaybook = playbooks.findPlaybook('code_review', 'Review pull request on GitHub');
  test('Find matching playbook', foundPlaybook !== null && foundPlaybook.id === newPlaybook.id);

  // Record execution
  await playbooks.recordExecution({
    playbookId: newPlaybook.id,
    success: true,
    stepsCompleted: 3,
    totalSteps: 3,
    duration: 5000
  });
  test('Record successful execution', playbooks.getPlaybookAccuracy(newPlaybook) === 1.0);

  // Record a failure
  await playbooks.recordExecution({
    playbookId: newPlaybook.id,
    success: false,
    stepsCompleted: 1,
    totalSteps: 3,
    duration: 2000,
    failedStep: 2,
    error: 'Selector not found'
  });
  test('Record failed execution', playbooks.getPlaybookAccuracy(newPlaybook) === 0.5);

  // ===== TEST 7: Self-Evolution Configuration =====
  console.log('\n📋 TEST 7: Self-Evolution Configuration\n');

  const config = enforcer.getSelfEvolutionConfig();
  test('Commit prefix is [Self-Improvement]', config.commitPrefix === '[Self-Improvement]');
  test('Requires sanity check', config.requiresSanityCheck === true);
  test('Rollback on failure enabled', config.rollbackOnFailure === true);
  test('Accuracy threshold is 10%', config.accuracyThreshold === 0.10);

  // ===== TEST 8: Evolution Coordinator =====
  console.log('\n📋 TEST 8: Evolution Coordinator\n');

  const playbookCheck = evolution.checkForPlaybook('code_review', 'Review GitHub PR', 'github');
  test('Check for playbook finds match', playbookCheck.found === true);

  const stats = evolution.getStats();
  test('Stats include playbook data', stats.playbooks.total >= 1);

  // ===== Summary =====
  console.log('\n' + '='.repeat(60));
  console.log(`\n📊 Results: ${passed} passed, ${failed} failed\n`);

  // Show final stats
  console.log('📈 SEASP System Status:');
  console.log(`   Playbooks: ${stats.playbooks.total} total, ${stats.playbooks.active} active`);
  console.log(`   Evolution Attempts: ${stats.totalAttempts}`);
  console.log(`   Knowledge Base: ${kb.getStats().total_lessons} lessons`);

  console.log('\n🔒 Security Constitution Active');
  console.log('   Immutable Core: PROTECTED');
  console.log('   Forbidden Patterns: ENFORCED');
  console.log('   Network Whitelist: ACTIVE');

  kb.close();

  if (failed > 0) {
    process.exit(1);
  }
}

main().catch(error => {
  console.error('Test failed:', error);
  process.exit(1);
});
