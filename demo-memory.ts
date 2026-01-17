/**
 * Demo: Memory Engine in Action
 * Run with: npx tsx demo-memory.ts
 */

import { getKnowledgeBase } from './src/memory/knowledge-base.js';

const kb = getKnowledgeBase();

console.log('\n🧠 Memory Engine Demo\n');
console.log('='.repeat(60));

// Save a REAL lesson from today's development
console.log('\n📝 Saving lesson from today\'s actual development...');

const lessonId = kb.saveLesson({
  task_type: 'bug_fix',
  task_description: 'Vitest tests failing with rollup module not found error on Windows',
  success: true,
  lesson_summary: 'On Windows, npm fails to install rollup native binaries. Install @rollup/rollup-win32-x64-msvc explicitly.',
  category: 'npm',
  tags: ['npm', 'windows', 'rollup', 'vitest', 'native-modules'],
  error_message: 'Cannot find module @rollup/rollup-win32-x64-msvc',
  root_cause: 'npm has a bug with optional dependencies (https://github.com/npm/cli/issues/4828)',
  solution: 'npm install @rollup/rollup-win32-x64-msvc --save-optional',
  attempts_before_success: 3
});

console.log(`✅ Lesson saved with ID: ${lessonId}`);

// Also save the WhatsApp API lesson
const lesson2Id = kb.saveLesson({
  task_type: 'bug_fix',
  task_description: 'WhatsApp API returning 400 error when sending messages',
  success: true,
  lesson_summary: 'WhatsApp API expects "phoneNumber" field, not "to". Also requires countryCode.',
  category: 'api',
  tags: ['whatsapp', 'api', 'integration'],
  error_message: 'WhatsApp API error: 400',
  root_cause: 'Wrong field name in JSON payload',
  solution: 'Use { phoneNumber: "...", message: "...", countryCode: "972" } format'
});

console.log(`✅ Lesson saved with ID: ${lesson2Id}`);

// Now simulate starting a new task - query for relevant lessons
console.log('\n🔍 Simulating: Starting a new npm-related task...');
console.log('   prepare_for_task({ task_type: "installation", category: "npm" })\n');

const lessons = kb.queryLessons({
  category: 'npm',
  limit: 5
});

if (lessons.length > 0) {
  console.log(`📚 Found ${lessons.length} relevant lesson(s):\n`);
  lessons.forEach((lesson, i) => {
    console.log(`${i + 1}. ${lesson.success ? '✅' : '❌'} ${lesson.lesson_summary}`);
    if (lesson.solution) {
      console.log(`   💡 Solution: ${lesson.solution}`);
    }
    console.log('');
  });
}

// Simulate encountering the same error again
console.log('\n🔍 Simulating: Encountering rollup error again...');
console.log('   find_solution({ error_message: "Cannot find module @rollup..." })\n');

const solutions = kb.findLessonsForError('Cannot find module @rollup/rollup-win32-x64-msvc');

if (solutions.length > 0) {
  console.log('💡 Found solution(s):\n');
  solutions.forEach((s, i) => {
    console.log(`${i + 1}. ${s.lesson_summary}`);
    console.log(`   Solution: ${s.solution}`);
    console.log(`   Applied: ${s.times_applied} time(s)`);
    console.log('');
  });

  // Mark as applied
  kb.markLessonApplied(solutions[0].id!);
  console.log(`✨ Marked lesson ${solutions[0].id} as applied (relevance boosted)`);
}

// Show final stats
console.log('\n📊 Knowledge Base Stats:');
const stats = kb.getStats();
console.log(`   Total Lessons: ${stats.total_lessons}`);
console.log(`   Successful: ${stats.successful_lessons}`);
console.log(`   Failed: ${stats.failed_lessons}`);
console.log(`   Tasks Logged: ${stats.total_tasks}`);

console.log('\n' + '='.repeat(60));
console.log('\n✅ Memory Engine is working! The agent now remembers and learns.\n');

kb.close();
