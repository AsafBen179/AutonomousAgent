/**
 * Simple test runner for the Command Classifier
 * Run with: npx tsx test-classifier.ts
 */

import { CommandClassifier } from './src/guard/classifier.js';

const classifier = new CommandClassifier();

interface TestCase {
  command: string;
  expectedLevel: string;
  description: string;
}

const testCases: TestCase[] = [
  // BLACKLISTED
  { command: 'format C:', expectedLevel: 'BLACKLISTED', description: 'Format command should be blocked' },
  { command: 'del /s /q C:\\Windows', expectedLevel: 'BLACKLISTED', description: 'System dir deletion blocked' },
  { command: 'diskpart.exe', expectedLevel: 'BLACKLISTED', description: 'Diskpart should be blocked' },

  // GREEN
  { command: 'dir /b', expectedLevel: 'GREEN', description: 'Dir is safe' },
  { command: 'git status', expectedLevel: 'GREEN', description: 'Git status is safe' },
  { command: 'type README.md', expectedLevel: 'GREEN', description: 'Type is safe' },
  { command: 'npm list', expectedLevel: 'GREEN', description: 'NPM list is safe' },

  // YELLOW
  { command: 'npm install express', expectedLevel: 'YELLOW', description: 'NPM install is sensitive' },
  { command: 'git commit -m "test"', expectedLevel: 'YELLOW', description: 'Git commit is sensitive' },
  { command: 'del temp.txt', expectedLevel: 'YELLOW', description: 'File deletion is sensitive' },

  // RED
  { command: 'reg add HKCU\\Software\\Test', expectedLevel: 'RED', description: 'Registry requires approval' },
  { command: 'netsh firewall', expectedLevel: 'RED', description: 'Netsh requires approval' },
  { command: 'setup.exe', expectedLevel: 'RED', description: 'Exe execution requires approval' },
];

console.log('\\n🧪 Command Classifier Test Suite\\n');
console.log('='.repeat(60));

let passed = 0;
let failed = 0;

for (const test of testCases) {
  const result = classifier.classify(test.command);
  const success = result.level === test.expectedLevel;

  if (success) {
    console.log(`✅ PASS: ${test.description}`);
    console.log(`   Command: "${test.command}" -> ${result.level}`);
    passed++;
  } else {
    console.log(`❌ FAIL: ${test.description}`);
    console.log(`   Command: "${test.command}"`);
    console.log(`   Expected: ${test.expectedLevel}, Got: ${result.level}`);
    failed++;
  }
}

console.log('\\n' + '='.repeat(60));
console.log(`\\n📊 Results: ${passed} passed, ${failed} failed\\n`);

if (failed > 0) {
  process.exit(1);
}
