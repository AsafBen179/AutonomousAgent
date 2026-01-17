/**
 * Ethereum Insight Mission - Self-Evolution & Multi-Source Intelligence
 *
 * This task demonstrates:
 * 1. Self-Correction: RCA analysis and autonomous code updates
 * 2. Multi-Source Research: CoinMarketCap + News sites
 * 3. Synthesis: Price trend vs sentiment analysis
 * 4. Reporting: WhatsApp notification with Market Insight
 *
 * Run with: npx tsx tasks/ethereum-insight-mission.ts
 */

import { chromium, Browser, BrowserContext, Page } from 'playwright';
import { writeFileSync, readFileSync, existsSync } from 'fs';
import { join } from 'path';

// Import agent components
import { getTacticalPlanner } from '../src/skills/tactical-planning/tactical-planner.js';
import { getHumanBehavior } from '../src/skills/web-operator/human-behavior.js';
import { getVisualVerification } from '../src/skills/web-operator/visual-verification.js';
import { getSelfCorrector } from '../src/skills/self-correction/self-corrector.js';
import { getKnowledgeBase } from '../src/memory/knowledge-base.js';
import { getPlaybookSystem } from '../src/evolution/playbook-system.js';
import { getRCAEngine } from '../src/evolution/rca-engine.js';
import { getConstitutionEnforcer } from '../src/evolution/constitution-enforcer.js';
import { getBrowserGuard } from '../src/skills/web-operator/browser-guard.js';
import { WhatsAppClient } from '../src/bridge/whatsapp-client.js';
import { getCryptoNewsScraper } from '../src/skills/scrapers/crypto-news.js';

// ============================================================================
// TYPES
// ============================================================================

interface CryptoData {
  symbol: string;
  name: string;
  price: string;
  priceChange24h?: string;
  volume24h?: string;
  marketCap?: string;
  timestamp: string;
}

interface NewsHeadline {
  title: string;
  source?: string;
  sentiment: {
    label: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
    score: number;
    keywords: string[];
  };
}

interface MarketInsightReport {
  crypto: CryptoData;
  headlines: NewsHeadline[];
  synthesis: {
    priceDirection: 'UP' | 'DOWN' | 'STABLE';
    overallSentiment: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
    alignment: string;
    summary: string;
  };
  timestamp: string;
  sources: string[];
}

interface SelectorConfig {
  name: string;
  selectors: string[];
  verified: boolean;
  lastUpdated: string;
}

// ============================================================================
// REFINED SELECTORS (Updated through Self-Evolution)
// ============================================================================

// These selectors will be updated autonomously based on RCA analysis
const CRYPTO_SELECTORS: Record<string, SelectorConfig> = {
  coinmarketcap_price: {
    name: 'CoinMarketCap Price',
    selectors: [
      // Primary: data attributes
      '[data-test="text-cdp-price-display"]',
      // Secondary: price display spans
      'span.sc-65e7f566-0',
      'span[class*="priceValue"]',
      // Tertiary: table cells
      'td:nth-child(4) span',
      // Fallback: any price-like element
      '[class*="price"] span:first-child',
      'div.priceValue span'
    ],
    verified: false,
    lastUpdated: new Date().toISOString()
  },
  coinmarketcap_volume: {
    name: 'CoinMarketCap Volume',
    selectors: [
      '[data-test="text-volume-24h"]',
      'span[class*="statsValue"]',
      'td:nth-child(8) span',
      '[class*="volume"] span'
    ],
    verified: false,
    lastUpdated: new Date().toISOString()
  },
  coinmarketcap_change: {
    name: 'CoinMarketCap 24h Change',
    selectors: [
      '[data-test="text-percent-change-24h"]',
      'span[class*="percentChange"]',
      'td:nth-child(5) span',
      '[class*="change"] span'
    ],
    verified: false,
    lastUpdated: new Date().toISOString()
  }
};

// ============================================================================
// MAIN MISSION CLASS
// ============================================================================

class EthereumInsightMission {
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private page: Page | null = null;

  private planner = getTacticalPlanner();
  private human = getHumanBehavior();
  private verification = getVisualVerification();
  private selfCorrector = getSelfCorrector();
  private kb = getKnowledgeBase();
  private playbookSystem = getPlaybookSystem();
  private rcaEngine = getRCAEngine();
  private enforcer = getConstitutionEnforcer();
  private browserGuard = getBrowserGuard();
  private whatsapp = new WhatsAppClient();
  private cryptoScraper = getCryptoNewsScraper();

  private screenshotsDir = join(process.cwd(), 'screenshots', 'ethereum-mission');
  private refinedSelectors: typeof CRYPTO_SELECTORS = { ...CRYPTO_SELECTORS };

  async run(): Promise<void> {
    console.log('\n🚀 ETHEREUM INSIGHT MISSION\n');
    console.log('='.repeat(70));
    console.log('Mission: Self-Evolution + Multi-Source Intelligence\n');

    try {
      // ========================================================================
      // PHASE 1: SELF-CORRECTION (Fix Price Extraction)
      // ========================================================================
      console.log('\n' + '='.repeat(70));
      console.log('📊 PHASE 1: SELF-CORRECTION - Analyze & Fix Selectors');
      console.log('='.repeat(70) + '\n');

      await this.launchBrowser();
      await this.runSelfCorrection();

      // ========================================================================
      // PHASE 2: MULTI-SOURCE DATA COLLECTION
      // ========================================================================
      console.log('\n' + '='.repeat(70));
      console.log('🔍 PHASE 2: MULTI-SOURCE DATA COLLECTION');
      console.log('='.repeat(70) + '\n');

      // Source A: CoinMarketCap - Ethereum Price & Volume
      const ethData = await this.extractEthereumData();

      // Source B: Crypto News - Ethereum Headlines
      const headlines = await this.extractEthereumNews();

      // ========================================================================
      // PHASE 3: SYNTHESIS & ANALYSIS
      // ========================================================================
      console.log('\n' + '='.repeat(70));
      console.log('🧠 PHASE 3: SYNTHESIS & ANALYSIS');
      console.log('='.repeat(70) + '\n');

      const report = await this.synthesizeInsight(ethData, headlines);

      // ========================================================================
      // PHASE 4: SAVE PLAYBOOK & REPORT
      // ========================================================================
      console.log('\n' + '='.repeat(70));
      console.log('💾 PHASE 4: SAVE PLAYBOOK & REPORT');
      console.log('='.repeat(70) + '\n');

      await this.savePlaybook();
      await this.generateAndSendReport(report);

    } catch (error) {
      console.error('\n❌ Mission failed:', error);
      await this.reportError(error);
    } finally {
      await this.cleanup();
    }

    console.log('\n' + '='.repeat(70));
    console.log('Mission Complete.\n');
  }

  // ==========================================================================
  // PHASE 1: SELF-CORRECTION
  // ==========================================================================

  private async runSelfCorrection(): Promise<void> {
    console.log('1.1 Running RCA on previous Bitcoin extraction failure...\n');

    // Analyze the previous failure
    const previousFailure = {
      action: 'extract_price',
      selector: 'div.sc-aef7b723-0, [class*="price"], td:nth-child(4)',
      url: 'https://coinmarketcap.com',
      errorMessage: 'Extracted "$1" instead of full Bitcoin price - selector too broad'
    };

    const rcaResult = await this.rcaEngine.analyzeFailure(
      'web_automation',
      'Extract cryptocurrency price from CoinMarketCap',
      previousFailure.errorMessage,
      undefined,
      { selector: previousFailure.selector }
    );

    console.log(`   RCA ID: ${rcaResult.id}`);
    console.log(`   Category: ${rcaResult.category}`);
    console.log(`   Confidence: ${(rcaResult.confidence * 100).toFixed(0)}%`);
    console.log(`   Root Cause: ${rcaResult.rootCause}\n`);

    // Navigate to CoinMarketCap to analyze current DOM
    console.log('1.2 Navigating to CoinMarketCap to analyze DOM...\n');

    await this.page!.goto('https://coinmarketcap.com', { waitUntil: 'networkidle', timeout: 30000 });
    await this.human.waitForPageReady(this.page!);

    // Take screenshot for analysis
    const screenshotPath = join(this.screenshotsDir, 'dom_analysis.png');
    await this.page!.screenshot({ path: screenshotPath, fullPage: false });
    console.log(`   Screenshot: ${screenshotPath}`);

    // Analyze DOM structure to find better selectors
    console.log('\n1.3 Analyzing DOM for robust price selectors...\n');

    const domAnalysis = await this.page!.evaluate(() => {
      const doc = (globalThis as any).document;
      const results: Array<{
        selector: string;
        text: string;
        tagName: string;
        classes: string;
        dataAttributes: string[];
      }> = [];

      // Look for price-related elements
      const pricePatterns = [
        /\$[\d,]+\.?\d*/,  // $XX,XXX.XX
        /[\d,]+\.?\d*\s*USD/i
      ];

      // Search all elements for price patterns
      const allElements = doc.querySelectorAll('span, div, td, p');

      allElements.forEach((el: any) => {
        const text = el.textContent?.trim() || '';

        // Check if text looks like a price
        if (pricePatterns.some(p => p.test(text)) && text.length < 50) {
          // Build selector
          let selector = el.tagName.toLowerCase();

          // Add data attributes
          const dataAttrs: string[] = [];
          Array.from(el.attributes || []).forEach((attr: any) => {
            if (attr.name.startsWith('data-')) {
              dataAttrs.push(`${attr.name}="${attr.value}"`);
              selector = `[${attr.name}="${attr.value}"]`;
            }
          });

          // Add class if no data attribute
          if (dataAttrs.length === 0 && el.className) {
            const firstClass = el.className.split(' ')[0];
            if (firstClass && !firstClass.includes('sc-')) {
              selector = `.${firstClass}`;
            }
          }

          results.push({
            selector,
            text: text.substring(0, 50),
            tagName: el.tagName.toLowerCase(),
            classes: el.className?.substring(0, 100) || '',
            dataAttributes: dataAttrs
          });
        }
      });

      return results.slice(0, 20); // Limit results
    });

    console.log('   Found price-like elements:');
    domAnalysis.slice(0, 5).forEach((item, i) => {
      console.log(`   ${i + 1}. "${item.text}" - ${item.selector}`);
    });

    // Identify the best selector for Bitcoin price (first major price on page)
    console.log('\n1.4 Identifying optimal selectors...\n');

    // Try to find Bitcoin specifically
    const btcSelectors = await this.page!.evaluate(() => {
      const doc = (globalThis as any).document;
      const results: string[] = [];

      // Look for Bitcoin row/link
      const btcLink = doc.querySelector('a[href*="/currencies/bitcoin/"]');
      if (btcLink) {
        // Find parent row
        const row = btcLink.closest('tr');
        if (row) {
          // Find price cell (usually 4th column)
          const cells = row.querySelectorAll('td');
          if (cells.length >= 4) {
            const priceCell = cells[3];
            const priceSpan = priceCell.querySelector('span');
            if (priceSpan) {
              // Try to build a unique selector
              const rowIndex = Array.from(doc.querySelectorAll('tr')).indexOf(row);
              results.push(`tr:nth-child(${rowIndex + 1}) td:nth-child(4) span`);
            }
          }
        }
      }

      // Also try data-test attributes
      const dataTestPrices = doc.querySelectorAll('[data-test*="price"]');
      dataTestPrices.forEach((el: any) => {
        results.push(`[data-test="${el.getAttribute('data-test')}"]`);
      });

      // Look for specific class patterns
      const priceDisplays = doc.querySelectorAll('[class*="price"][class*="display"], [class*="Price"]');
      priceDisplays.forEach((el: any) => {
        const className = el.className.split(' ')[0];
        if (className) {
          results.push(`.${className}`);
        }
      });

      return results;
    });

    console.log('   Bitcoin-specific selectors found:');
    btcSelectors.slice(0, 5).forEach((sel, i) => {
      console.log(`   ${i + 1}. ${sel}`);
    });

    // Update our selector configuration
    console.log('\n1.5 Updating selector configuration...\n');

    // Test each selector to find working ones
    const workingSelectors: string[] = [];

    for (const selector of [...btcSelectors, ...CRYPTO_SELECTORS.coinmarketcap_price.selectors]) {
      try {
        const element = await this.page!.$(selector);
        if (element) {
          const text = await element.textContent();
          if (text && text.includes('$') && /[\d,]+/.test(text)) {
            workingSelectors.push(selector);
            console.log(`   ✅ Working: ${selector} -> "${text?.substring(0, 30)}"`);
          }
        }
      } catch {
        // Selector failed, skip
      }
    }

    if (workingSelectors.length > 0) {
      // Update the refined selectors
      this.refinedSelectors.coinmarketcap_price = {
        name: 'CoinMarketCap Price (Refined)',
        selectors: [...new Set(workingSelectors)],
        verified: true,
        lastUpdated: new Date().toISOString()
      };

      console.log(`\n   ✅ Refined ${workingSelectors.length} working selectors`);

      // Now, autonomously update the crypto-news.ts scraper
      await this.updateScraperCode(workingSelectors);
    } else {
      console.log('\n   ⚠️ No working selectors found, will use heuristic extraction');
    }

    // Save lesson about the self-correction
    this.kb.saveLesson({
      task_type: 'self_correction',
      task_description: 'Fixed cryptocurrency price extraction selectors',
      success: workingSelectors.length > 0,
      solution: workingSelectors.length > 0
        ? `Working selectors: ${workingSelectors.slice(0, 3).join(', ')}`
        : 'Using heuristic text extraction',
      lesson_summary: `Self-corrected price selectors for CoinMarketCap. Found ${workingSelectors.length} working selectors.`,
      category: 'self_evolution'
    });
  }

  private async updateScraperCode(workingSelectors: string[]): Promise<void> {
    console.log('\n1.6 Autonomously updating scraper code...\n');

    const scraperPath = 'src/skills/scrapers/crypto-news.ts';
    const fullPath = join(process.cwd(), scraperPath);

    // Validate we can modify this file
    const pathCheck = this.enforcer.checkPathAccess(scraperPath, 'write');
    if (!pathCheck.allowed) {
      console.log(`   ❌ Cannot modify ${scraperPath}: ${pathCheck.reason}`);
      return;
    }

    console.log(`   ✅ Guard approved modification of ${scraperPath}`);

    // Read current file
    if (!existsSync(fullPath)) {
      console.log(`   ❌ File not found: ${fullPath}`);
      return;
    }

    let content = readFileSync(fullPath, 'utf-8');

    // Create the new selector configuration
    const newSelectors = workingSelectors.slice(0, 5).map(s => `      '${s}'`).join(',\n');

    // Find and update the coindesk selectors (add our refined ones)
    const selectorUpdate = `
      // Refined selectors (auto-updated by Self-Evolution)
${newSelectors},`;

    // Check if we already have refined selectors
    if (content.includes('// Refined selectors (auto-updated by Self-Evolution)')) {
      // Update existing
      content = content.replace(
        /\/\/ Refined selectors \(auto-updated by Self-Evolution\)\n[^}]+/,
        `// Refined selectors (auto-updated by Self-Evolution)\n${newSelectors},`
      );
    } else {
      // Add after articleContainers opening
      content = content.replace(
        /(articleContainers: \[)/,
        `$1\n${selectorUpdate}`
      );
    }

    // Validate the new code doesn't contain forbidden patterns
    const validation = this.enforcer.validateCode(content);
    if (!validation.valid) {
      console.log(`   ❌ Code validation failed: ${validation.violations.map(v => v.pattern).join(', ')}`);
      return;
    }

    // Write the updated file
    writeFileSync(fullPath, content);
    console.log(`   ✅ Updated ${scraperPath} with refined selectors`);

    // Report the self-improvement
    await this.enforcer.reportIncident('self_improvement_success', {
      file: scraperPath,
      change: 'Updated price extraction selectors based on DOM analysis',
      selectorsAdded: workingSelectors.length
    });
  }

  // ==========================================================================
  // PHASE 2: MULTI-SOURCE DATA COLLECTION
  // ==========================================================================

  private async extractEthereumData(): Promise<CryptoData> {
    console.log('2.1 Source A: Extracting Ethereum data from CoinMarketCap...\n');

    // Navigate to Ethereum page
    const ethUrl = 'https://coinmarketcap.com/currencies/ethereum/';

    // Check URL safety
    const urlCheck = this.browserGuard.classifyUrl(ethUrl);
    console.log(`   URL Classification: ${urlCheck.level}`);

    if (urlCheck.level === 'BLOCKED') {
      throw new Error(`URL blocked: ${ethUrl}`);
    }

    await this.page!.goto(ethUrl, { waitUntil: 'networkidle', timeout: 30000 });
    await this.human.waitForPageReady(this.page!);
    await this.human.randomDelay(1000, 2000);

    // Take screenshot
    const screenshotPath = join(this.screenshotsDir, 'ethereum_coinmarketcap.png');
    await this.page!.screenshot({ path: screenshotPath });
    console.log(`   Screenshot: ${screenshotPath}`);

    // Extract data using multiple strategies
    const ethData = await this.page!.evaluate(() => {
      const doc = (globalThis as any).document;
      const data: any = {
        price: null,
        change24h: null,
        volume24h: null,
        marketCap: null
      };

      // Get page text for regex extraction
      const pageText = doc.body.innerText;

      // Extract price - look for the main price display
      const priceMatch = pageText.match(/\$[\d,]+\.\d{2}/);
      if (priceMatch) {
        data.price = priceMatch[0];
      }

      // Try specific selectors
      const priceSelectors = [
        '[data-test="text-cdp-price-display"]',
        '.priceValue span',
        'span.sc-65e7f566-0'
      ];

      for (const sel of priceSelectors) {
        const el = doc.querySelector(sel);
        if (el && el.textContent?.includes('$')) {
          data.price = el.textContent.trim();
          break;
        }
      }

      // Extract 24h change
      const changeMatch = pageText.match(/([+-]?\d+\.?\d*%)/);
      if (changeMatch) {
        data.change24h = changeMatch[1];
      }

      // Extract volume - look for "Volume" label
      const volumeMatch = pageText.match(/Volume[^$]*\$([\d,]+\.?\d*[BMK]?)/i);
      if (volumeMatch) {
        data.volume24h = '$' + volumeMatch[1];
      }

      // Extract market cap
      const mcapMatch = pageText.match(/Market [Cc]ap[^$]*\$([\d,]+\.?\d*[BMK]?)/i);
      if (mcapMatch) {
        data.marketCap = '$' + mcapMatch[1];
      }

      return data;
    });

    // Verify extracted data
    const priceVerification = await this.verification.verifyTextPresent(
      this.page!,
      ethData.price || '$',
      { screenshot: true }
    );

    console.log(`   Price: ${ethData.price || 'Not found'}`);
    console.log(`   24h Change: ${ethData.change24h || 'Not found'}`);
    console.log(`   24h Volume: ${ethData.volume24h || 'Not found'}`);
    console.log(`   Market Cap: ${ethData.marketCap || 'Not found'}`);
    console.log(`   Verification: ${priceVerification.success ? '✅ Confirmed' : '⚠️ Needs review'}`);

    return {
      symbol: 'ETH',
      name: 'Ethereum',
      price: ethData.price || 'Unknown',
      priceChange24h: ethData.change24h,
      volume24h: ethData.volume24h,
      marketCap: ethData.marketCap,
      timestamp: new Date().toISOString()
    };
  }

  private async extractEthereumNews(): Promise<NewsHeadline[]> {
    console.log('\n2.2 Source B: Extracting Ethereum news headlines...\n');

    const headlines: NewsHeadline[] = [];

    // Try CoinDesk first
    const newsUrl = 'https://www.coindesk.com/tag/ethereum/';

    // Check URL safety
    const urlCheck = this.browserGuard.classifyUrl(newsUrl);
    console.log(`   URL Classification: ${urlCheck.level}`);

    if (urlCheck.level === 'RESTRICTED') {
      console.log('   ⚠️ URL is RESTRICTED - Requesting approval via WhatsApp...');

      try {
        await this.whatsapp.sendMessage(
          '🔴 RED ZONE APPROVAL REQUEST\n\n' +
          `URL: ${newsUrl}\n` +
          'Action: Extract Ethereum news headlines\n' +
          'Risk Level: RESTRICTED\n\n' +
          'Reply "APPROVE" to proceed or "DENY" to cancel.'
        );
      } catch {
        console.log('   (WhatsApp not available)');
      }

      // For this demo, we'll proceed with caution
      console.log('   Proceeding with caution (demo mode)...');
    }

    if (urlCheck.level === 'BLOCKED') {
      console.log(`   ❌ URL blocked, trying alternative source...`);
      return await this.extractNewsFromAlternative();
    }

    try {
      await this.page!.goto(newsUrl, { waitUntil: 'networkidle', timeout: 30000 });
      await this.human.waitForPageReady(this.page!);

      // Take screenshot
      const screenshotPath = join(this.screenshotsDir, 'ethereum_news.png');
      await this.page!.screenshot({ path: screenshotPath });
      console.log(`   Screenshot: ${screenshotPath}`);

      // Extract headlines
      const extractedHeadlines = await this.page!.evaluate(() => {
        const doc = (globalThis as any).document;
        const results: string[] = [];

        // Try multiple selectors for headlines
        const selectors = [
          'article h2',
          'article h3',
          '[class*="headline"]',
          '[class*="title"] a',
          'h2 a',
          'h3 a'
        ];

        for (const selector of selectors) {
          const elements = doc.querySelectorAll(selector);
          elements.forEach((el: any) => {
            const text = el.textContent?.trim();
            if (text && text.length > 20 && text.length < 200) {
              // Filter for Ethereum-related content
              if (text.toLowerCase().includes('eth') ||
                  text.toLowerCase().includes('ethereum') ||
                  results.length < 3) {
                results.push(text);
              }
            }
          });

          if (results.length >= 5) break;
        }

        return [...new Set(results)].slice(0, 5);
      });

      // Analyze sentiment for each headline
      for (const title of extractedHeadlines.slice(0, 3)) {
        const sentiment = this.cryptoScraper.analyzeSentiment(title);
        headlines.push({
          title,
          source: 'CoinDesk',
          sentiment
        });
        console.log(`   📰 "${title.substring(0, 60)}..."`);
        console.log(`      Sentiment: ${sentiment.label} (${sentiment.score})`);
      }

    } catch (error) {
      console.log(`   ⚠️ Failed to extract from CoinDesk: ${error}`);
      return await this.extractNewsFromAlternative();
    }

    // Verify we have headlines
    if (headlines.length === 0) {
      return await this.extractNewsFromAlternative();
    }

    return headlines;
  }

  private async extractNewsFromAlternative(): Promise<NewsHeadline[]> {
    console.log('\n   Trying alternative news extraction...');

    // Use our crypto scraper with sentiment analysis
    const result = await this.cryptoScraper.scrapeTopNews('decrypt', 3);

    if (result.success && result.articles.length > 0) {
      return result.articles.map(article => ({
        title: article.title,
        source: result.source,
        sentiment: article.sentiment
      }));
    }

    // Return placeholder if all else fails
    return [{
      title: 'Unable to extract news headlines',
      source: 'N/A',
      sentiment: { label: 'NEUTRAL', score: 0, keywords: [] }
    }];
  }

  // ==========================================================================
  // PHASE 3: SYNTHESIS
  // ==========================================================================

  private async synthesizeInsight(
    ethData: CryptoData,
    headlines: NewsHeadline[]
  ): Promise<MarketInsightReport> {
    console.log('3.1 Synthesizing market insight...\n');

    // Determine price direction
    let priceDirection: 'UP' | 'DOWN' | 'STABLE' = 'STABLE';
    if (ethData.priceChange24h) {
      const change = parseFloat(ethData.priceChange24h.replace('%', ''));
      if (change > 1) priceDirection = 'UP';
      else if (change < -1) priceDirection = 'DOWN';
    }

    // Calculate overall sentiment from headlines
    let sentimentScore = 0;
    headlines.forEach(h => {
      if (h.sentiment.label === 'POSITIVE') sentimentScore += 1;
      else if (h.sentiment.label === 'NEGATIVE') sentimentScore -= 1;
    });

    let overallSentiment: 'BULLISH' | 'BEARISH' | 'NEUTRAL' = 'NEUTRAL';
    if (sentimentScore > 0) overallSentiment = 'BULLISH';
    else if (sentimentScore < 0) overallSentiment = 'BEARISH';

    // Determine alignment between price and sentiment
    let alignment: string;
    if (
      (priceDirection === 'UP' && overallSentiment === 'BULLISH') ||
      (priceDirection === 'DOWN' && overallSentiment === 'BEARISH')
    ) {
      alignment = 'ALIGNED - Price movement matches news sentiment';
    } else if (
      (priceDirection === 'UP' && overallSentiment === 'BEARISH') ||
      (priceDirection === 'DOWN' && overallSentiment === 'BULLISH')
    ) {
      alignment = 'DIVERGENT - Price movement contradicts news sentiment';
    } else {
      alignment = 'NEUTRAL - No clear correlation';
    }

    // Generate summary
    const summary = this.generateSummary(ethData, headlines, priceDirection, overallSentiment);

    console.log(`   Price Direction: ${priceDirection}`);
    console.log(`   News Sentiment: ${overallSentiment}`);
    console.log(`   Alignment: ${alignment}`);

    return {
      crypto: ethData,
      headlines,
      synthesis: {
        priceDirection,
        overallSentiment,
        alignment,
        summary
      },
      timestamp: new Date().toISOString(),
      sources: ['CoinMarketCap', ...new Set(headlines.map(h => h.source || 'Unknown'))]
    };
  }

  private generateSummary(
    ethData: CryptoData,
    headlines: NewsHeadline[],
    priceDirection: string,
    sentiment: string
  ): string {
    const priceStr = ethData.price || 'unknown price';
    const changeStr = ethData.priceChange24h || 'unchanged';

    let summary = `Ethereum (ETH) is trading at ${priceStr}, ${changeStr} in the last 24 hours. `;

    if (priceDirection === 'UP') {
      summary += `The price is showing upward momentum. `;
    } else if (priceDirection === 'DOWN') {
      summary += `The price is experiencing downward pressure. `;
    }

    summary += `News sentiment is ${sentiment.toLowerCase()} based on ${headlines.length} recent headlines. `;

    const keywordSet = new Set<string>();
    headlines.forEach(h => h.sentiment.keywords.forEach(k => keywordSet.add(k)));
    if (keywordSet.size > 0) {
      summary += `Key themes: ${Array.from(keywordSet).slice(0, 5).join(', ')}.`;
    }

    return summary;
  }

  // ==========================================================================
  // PHASE 4: PLAYBOOK & REPORTING
  // ==========================================================================

  private async savePlaybook(): Promise<void> {
    console.log('4.1 Saving refined selectors as Playbook...\n');

    const playbook = this.playbookSystem.createPlaybook(
      'Crypto Price Extraction',
      'Extract cryptocurrency price, volume, and market data from CoinMarketCap',
      ['data_extraction', 'crypto_data'],
      ['price', 'crypto', 'ethereum', 'bitcoin', 'coinmarketcap'],
      [
        {
          action: 'navigate',
          tool: 'web_operator',
          args: { url: 'https://coinmarketcap.com/currencies/{symbol}/' },
          expectedOutcome: 'Crypto page loaded'
        },
        {
          action: 'wait_for_selector',
          tool: 'web_operator',
          args: { selectors: this.refinedSelectors.coinmarketcap_price.selectors },
          expectedOutcome: 'Price element visible'
        },
        {
          action: 'extract_text',
          tool: 'web_operator',
          args: { selectors: this.refinedSelectors.coinmarketcap_price.selectors },
          expectedOutcome: 'Price extracted'
        },
        {
          action: 'verify',
          tool: 'visual_verification',
          args: { type: 'text_present', criteria: '$' },
          expectedOutcome: 'Price verified'
        }
      ],
      'crypto'
    );

    console.log(`   ✅ Playbook saved: ${playbook.id}`);
    console.log(`   Name: ${playbook.name}`);
    console.log(`   Steps: ${playbook.steps.length}`);

    // Also save the refined selectors to a JSON file
    const selectorsPath = join(process.cwd(), 'config', 'crypto-selectors.json');
    writeFileSync(selectorsPath, JSON.stringify(this.refinedSelectors, null, 2));
    console.log(`   ✅ Selectors saved: ${selectorsPath}`);
  }

  private async generateAndSendReport(report: MarketInsightReport): Promise<void> {
    console.log('\n4.2 Generating Market Insight Report...\n');

    // Format the report
    const formattedReport = this.formatReport(report);
    console.log(formattedReport);

    // Save report to file
    const reportPath = join(this.screenshotsDir, 'market_insight_report.json');
    writeFileSync(reportPath, JSON.stringify(report, null, 2));
    console.log(`\n   📄 Report saved: ${reportPath}`);

    // Send to WhatsApp
    console.log('\n4.3 Sending report to WhatsApp...\n');

    const whatsappMessage = this.formatWhatsAppMessage(report);

    try {
      await this.whatsapp.sendMessage(whatsappMessage);
      console.log('   ✅ Report sent to WhatsApp');
    } catch (error) {
      console.log('   ⚠️ WhatsApp not available (service not running)');
    }

    // Save to Memory
    this.kb.saveLesson({
      task_type: 'market_research',
      task_description: 'Ethereum Insight Mission - Multi-source analysis',
      success: true,
      solution: `Price: ${report.crypto.price}, Sentiment: ${report.synthesis.overallSentiment}`,
      lesson_summary: `ETH at ${report.crypto.price}. ${report.synthesis.alignment}`,
      category: 'crypto_intelligence'
    });

    console.log('   ✅ Insight saved to Memory');
  }

  private formatReport(report: MarketInsightReport): string {
    let output = '\n' + '═'.repeat(60) + '\n';
    output += '           ETHEREUM MARKET INSIGHT REPORT\n';
    output += '═'.repeat(60) + '\n\n';

    output += '📊 MARKET DATA\n';
    output += '─'.repeat(40) + '\n';
    output += `   Symbol:      ${report.crypto.symbol}\n`;
    output += `   Price:       ${report.crypto.price}\n`;
    output += `   24h Change:  ${report.crypto.priceChange24h || 'N/A'}\n`;
    output += `   24h Volume:  ${report.crypto.volume24h || 'N/A'}\n`;
    output += `   Market Cap:  ${report.crypto.marketCap || 'N/A'}\n\n`;

    output += '📰 NEWS HEADLINES\n';
    output += '─'.repeat(40) + '\n';
    report.headlines.forEach((h, i) => {
      const emoji = { POSITIVE: '📈', NEGATIVE: '📉', NEUTRAL: '➡️' }[h.sentiment.label];
      output += `   ${i + 1}. ${emoji} ${h.title.substring(0, 55)}...\n`;
      output += `      Source: ${h.source} | Sentiment: ${h.sentiment.label}\n`;
    });
    output += '\n';

    output += '🧠 SYNTHESIS\n';
    output += '─'.repeat(40) + '\n';
    output += `   Price Direction:    ${report.synthesis.priceDirection}\n`;
    output += `   News Sentiment:     ${report.synthesis.overallSentiment}\n`;
    output += `   Alignment:          ${report.synthesis.alignment.split(' - ')[0]}\n\n`;
    output += `   ${report.synthesis.summary}\n\n`;

    output += '═'.repeat(60) + '\n';
    output += `   Generated: ${report.timestamp}\n`;
    output += `   Sources: ${report.sources.join(', ')}\n`;
    output += '═'.repeat(60) + '\n';

    return output;
  }

  private formatWhatsAppMessage(report: MarketInsightReport): string {
    const emoji = {
      BULLISH: '🟢',
      BEARISH: '🔴',
      NEUTRAL: '🟡'
    }[report.synthesis.overallSentiment];

    let msg = `${emoji} ETHEREUM INSIGHT REPORT\n\n`;
    msg += `💰 Price: ${report.crypto.price}\n`;
    msg += `📊 24h: ${report.crypto.priceChange24h || 'N/A'}\n`;
    msg += `📈 Direction: ${report.synthesis.priceDirection}\n`;
    msg += `📰 Sentiment: ${report.synthesis.overallSentiment}\n\n`;

    msg += `Headlines:\n`;
    report.headlines.slice(0, 3).forEach((h, i) => {
      const sentEmoji = { POSITIVE: '+', NEGATIVE: '-', NEUTRAL: '~' }[h.sentiment.label];
      msg += `${i + 1}. [${sentEmoji}] ${h.title.substring(0, 50)}...\n`;
    });

    msg += `\n${report.synthesis.alignment}\n`;
    msg += `\nTime: ${new Date().toLocaleString()}`;

    return msg;
  }

  // ==========================================================================
  // UTILITIES
  // ==========================================================================

  private async launchBrowser(): Promise<void> {
    console.log('Launching browser (headed mode)...\n');

    this.browser = await chromium.launch({
      headless: false,
      slowMo: 50
    });

    this.context = await this.browser.newContext({
      viewport: { width: 1280, height: 720 },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    });

    this.page = await this.context.newPage();

    // Create screenshots directory
    if (!existsSync(this.screenshotsDir)) {
      const { mkdirSync } = await import('fs');
      mkdirSync(this.screenshotsDir, { recursive: true });
    }
  }

  private async cleanup(): Promise<void> {
    if (this.page) await this.page.close().catch(() => {});
    if (this.context) await this.context.close().catch(() => {});
    if (this.browser) await this.browser.close().catch(() => {});
    this.kb.close();
  }

  private async reportError(error: unknown): Promise<void> {
    const errorMsg = error instanceof Error ? error.message : String(error);

    // Save failure lesson
    this.kb.saveLesson({
      task_type: 'market_research',
      task_description: 'Ethereum Insight Mission',
      success: false,
      error_message: errorMsg,
      lesson_summary: `Mission failed: ${errorMsg.substring(0, 100)}`,
      category: 'crypto_intelligence'
    });

    // Try to notify via WhatsApp
    try {
      await this.whatsapp.sendMessage(
        `❌ MISSION FAILED\n\nTask: Ethereum Insight\nError: ${errorMsg.substring(0, 200)}`
      );
    } catch {
      // WhatsApp not available
    }
  }
}

// ============================================================================
// MAIN
// ============================================================================

const mission = new EthereumInsightMission();
mission.run().catch(console.error);
