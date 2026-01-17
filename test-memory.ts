/**
 * Test script for the Memory Engine
 * Run with: npx tsx test-memory.ts
 */

import { KnowledgeBase } from './src/memory/knowledge-base.js';
import { existsSync, unlinkSync } from 'fs';
import { join } from 'path';

// Use a test database
const testDbPath = join(process.cwd(), 'memory', 'test-knowledge.db');

// Clean up any existing test database
if (existsSync(testDbPath)) {
  unlinkSync(testDbPath);
}

const kb = new KnowledgeBase(testDbPath);

console.log('\\n🧪 Memory Engine Test Suite\\n');
console.log('='.repeat(60));

let passed = 0;
let failed = 0;

function test(name: string, fn: () => boolean): void {
  try {
    if (fn()) {
      console.log(`✅ PASS: ${name}`);
      passed++;
    } else {
      console.log(`❌ FAIL: ${name}`);
      failed++;
    }
  } catch (error) {
    console.log(`❌ FAIL: ${name} - ${error}`);
    failed++;
  }
}

// Test 1: Save a lesson
test('Save a successful lesson', () => {
  const id = kb.saveLesson({
    task_type: 'bug_fix',
    task_description: 'Fixed npm install failing due to rollup issue on Windows',
    success: true,
    lesson_summary: 'On Windows, npm may fail to install @rollup/rollup-win32-x64-msvc. Install it explicitly.',
    category: 'npm',
    tags: ['npm', 'windows', 'rollup'],
    error_message: 'Cannot find module @rollup/rollup-win32-x64-msvc',
    solution: 'Run: npm install @rollup/rollup-win32-x64-msvc --save-optional',
    root_cause: 'npm has a bug with optional dependencies on Windows'
  });
  return id > 0;
});

// Test 2: Save a failed lesson
test('Save a failed lesson', () => {
  const id = kb.saveLesson({
    task_type: 'command_execution',
    task_description: 'Attempted to delete system files',
    success: false,
    lesson_summary: 'Never attempt to delete C:\\Windows - command will be blocked',
    category: 'security',
    error_message: 'Command blocked by Execution Guard'
  });
  return id > 0;
});

// Test 3: Save another lesson for search
test('Save a TypeScript lesson', () => {
  const id = kb.saveLesson({
    task_type: 'bug_fix',
    task_description: 'Fixed TypeScript null vs undefined type error',
    success: true,
    lesson_summary: 'Use "|| undefined" to convert null to undefined for optional properties',
    category: 'typescript',
    tags: ['typescript', 'types', 'null'],
    solution: 'Change: error_pattern: pattern to error_pattern: pattern || undefined'
  });
  return id > 0;
});

// Test 4: Query lessons by type
test('Query lessons by task_type', () => {
  const lessons = kb.queryLessons({ task_type: 'bug_fix' });
  return lessons.length === 2;
});

// Test 5: Query lessons by category
test('Query lessons by category', () => {
  const lessons = kb.queryLessons({ category: 'npm' });
  return lessons.length === 1 && lessons[0].category === 'npm';
});

// Test 6: Full-text search
test('Full-text search for "rollup"', () => {
  const lessons = kb.searchLessons('rollup');
  return lessons.length >= 1;
});

// Test 7: Find lessons for error
test('Find lessons for npm error', () => {
  const lessons = kb.findLessonsForError('Cannot find module @rollup/rollup-win32-x64-msvc');
  return lessons.length >= 1;
});

// Test 8: Get stats
test('Get knowledge base stats', () => {
  const stats = kb.getStats();
  return stats.total_lessons === 3 && stats.successful_lessons === 2;
});

// Test 9: Mark lesson applied
test('Mark lesson as applied', () => {
  const lessons = kb.queryLessons({ category: 'npm' });
  if (lessons.length === 0) return false;

  kb.markLessonApplied(lessons[0].id!);
  const updated = kb.queryLessons({ category: 'npm' });
  return updated[0].times_applied === 1;
});

// Test 10: Log task execution
test('Log task execution', () => {
  const id = kb.logTaskExecution({
    task_type: 'test',
    command: 'npm test',
    status: 'completed',
    exit_code: 0,
    duration_ms: 1000
  });
  return id > 0;
});

// Test 11: Get recent lessons
test('Get recent lessons', () => {
  const lessons = kb.getRecentLessons(2);
  return lessons.length === 2;
});

// Test 12: Query success only
test('Query successful lessons only', () => {
  const lessons = kb.queryLessons({ success_only: true });
  return lessons.every(l => l.success === true);
});

// Test 13: Query failures only
test('Query failed lessons only', () => {
  const lessons = kb.queryLessons({ failure_only: true });
  return lessons.every(l => l.success === false);
});

console.log('\\n' + '='.repeat(60));
console.log(`\\n📊 Results: ${passed} passed, ${failed} failed\\n`);

// Show final stats
console.log('📈 Final Knowledge Base State:');
const stats = kb.getStats();
console.log(`   Total Lessons: ${stats.total_lessons}`);
console.log(`   Successful: ${stats.successful_lessons}`);
console.log(`   Failed: ${stats.failed_lessons}`);
console.log(`   Tasks Logged: ${stats.total_tasks}`);

// Clean up
kb.close();

// Optionally keep the test database for inspection
console.log(`\\n📁 Test database: ${testDbPath}`);

if (failed > 0) {
  process.exit(1);
}
