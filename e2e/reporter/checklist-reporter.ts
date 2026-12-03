import type { Reporter, TestCase, TestResult, FullConfig } from '@playwright/test/reporter';
import * as fs from 'fs';
import * as path from 'path';

/** Extracts [ITEM-ID] from the start of a test title, e.g. "[FR-01] No self-registration" → "FR-01" */
function extractId(title: string): string | null {
  const m = title.match(/^\[([A-Z0-9\-\.]+)\]/);
  return m ? m[1] : null;
}

type ItemStatus = 'passed' | 'failed' | 'skipped';

interface ChecklistReport {
  runAt: string;
  baseURL: string;
  summary: { passed: number; failed: number; skipped: number; total: number };
  results: Record<string, ItemStatus>;
  failures: Record<string, string>;
}

export default class ChecklistReporter implements Reporter {
  private outputFile: string;
  private results: Record<string, ItemStatus> = {};
  private failures: Record<string, string> = {};
  private baseURL = '';

  constructor(options: { outputFile?: string } = {}) {
    this.outputFile = options.outputFile ?? 'dev/e2e-results.json';
  }

  onBegin(config: FullConfig) {
    this.baseURL = config.projects[0]?.use?.baseURL ?? '';
  }

  onTestEnd(test: TestCase, result: TestResult) {
    const id = extractId(test.title);
    if (!id) return;

    const status: ItemStatus =
      result.status === 'passed'  ? 'passed'  :
      result.status === 'skipped' ? 'skipped' : 'failed';

    // If a test already failed, don't overwrite with a later pass (retries)
    if (this.results[id] !== 'failed') {
      this.results[id] = status;
    }

    if (status === 'failed') {
      const err = result.errors[0];
      this.failures[id] = err?.message?.slice(0, 200) ?? 'Unknown error';
    }
  }

  onEnd() {
    const all = Object.values(this.results);
    const report: ChecklistReport = {
      runAt: new Date().toISOString(),
      baseURL: this.baseURL,
      summary: {
        passed:  all.filter(s => s === 'passed').length,
        failed:  all.filter(s => s === 'failed').length,
        skipped: all.filter(s => s === 'skipped').length,
        total:   all.length,
      },
      results: this.results,
      failures: this.failures,
    };

    const dir = path.dirname(this.outputFile);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(this.outputFile, JSON.stringify(report, null, 2));
    console.log(`\n  Checklist report → ${this.outputFile}`);
    console.log(`  ${report.summary.passed} passed · ${report.summary.failed} failed · ${report.summary.skipped} skipped\n`);
  }
}
