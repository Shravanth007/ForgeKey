#!/usr/bin/env node

const readline = require('readline');
const https = require('https');
const passwordPrompt = require('password-prompt');

const C = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  underline: '\x1b[4m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  black: '\x1b[30m',
  bgRed: '\x1b[41m',
  bgGreen: '\x1b[42m',
  bgYellow: '\x1b[43m',
  bgBlue: '\x1b[44m',
  bgMagenta: '\x1b[45m',
  bgCyan: '\x1b[46m',
  gray: '\x1b[90m',
};

const TEST_QUESTION = 'What is 2 + 2? Reply with just the number.';
const BOX_WIDTH = 61;

const PROVIDERS = [
  {
    id: 'claude',
    name: 'Claude (Anthropic)',
    color: C.yellow,
    keyHint: 'sk-ant-api03-...',
    models: [
      'claude-opus-4-1',
      'claude-opus-4',
      'claude-sonnet-4',
      'claude-3-7-sonnet-latest',
      'claude-3-5-haiku-latest',
    ],
    buildRequest(apiKey, modelName) {
      const body = JSON.stringify({
        model: modelName,
        max_tokens: 50,
        messages: [{ role: 'user', content: TEST_QUESTION }],
      });

      return {
        method: 'POST',
        hostname: 'api.anthropic.com',
        path: '/v1/messages',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'Content-Length': Buffer.byteLength(body),
        },
        body,
      };
    },
    parseResponse(data, modelName) {
      if (data.content && data.content[0]) {
        return {
          success: true,
          model: data.model || modelName,
          answer: data.content[0].text,
          tokens: data.usage
            ? `Input: ${data.usage.input_tokens}, Output: ${data.usage.output_tokens}`
            : 'N/A',
        };
      }

      return {
        success: false,
        error: data.error?.message || JSON.stringify(data),
      };
    },
  },
  {
    id: 'gpt',
    name: 'GPT (OpenAI)',
    color: C.green,
    keyHint: 'sk-proj-...',
    models: [
      'gpt-5.2',
      'gpt-5.1',
      'gpt-5',
      'gpt-5-mini',
      'gpt-5-nano',
      'gpt-4.1',
      'gpt-4.1-mini',
      'gpt-4.1-nano',
      'o3',
      'o3-pro',
      'o4-mini',
      'gpt-4o',
      'gpt-4o-mini',
    ],
    buildRequest(apiKey, modelName) {
      const body = JSON.stringify({
        model: modelName,
        max_completion_tokens: 50,
        messages: [{ role: 'user', content: TEST_QUESTION }],
      });

      return {
        method: 'POST',
        hostname: 'api.openai.com',
        path: '/v1/chat/completions',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'Content-Length': Buffer.byteLength(body),
        },
        body,
      };
    },
    parseResponse(data, modelName) {
      if (data.choices && data.choices[0]) {
        return {
          success: true,
          model: data.model || modelName,
          answer: data.choices[0].message.content,
          tokens: data.usage
            ? `Prompt: ${data.usage.prompt_tokens}, Completion: ${data.usage.completion_tokens}`
            : 'N/A',
        };
      }

      return {
        success: false,
        error: data.error?.message || JSON.stringify(data),
      };
    },
  },
  {
    id: 'gemini',
    name: 'Gemini (Google)',
    color: C.blue,
    keyHint: 'AIzaSy...',
    models: [
      'gemini-3-pro-preview',
      'gemini-3-flash-preview',
      'gemini-2.5-pro',
      'gemini-2.5-flash',
      'gemini-2.5-flash-lite',
      'gemini-2.0-flash',
    ],
    buildRequest(apiKey, modelName) {
      const body = JSON.stringify({
        contents: [{ parts: [{ text: TEST_QUESTION }] }],
        generationConfig: { maxOutputTokens: 50 },
      });

      return {
        method: 'POST',
        hostname: 'generativelanguage.googleapis.com',
        path: `/v1beta/models/${modelName}:generateContent`,
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
          'Content-Length': Buffer.byteLength(body),
        },
        body,
      };
    },
    parseResponse(data, modelName) {
      if (data.candidates && data.candidates[0]) {
        const text = data.candidates[0].content?.parts?.[0]?.text || '';
        return {
          success: true,
          model: data.model || modelName,
          answer: text,
          tokens: data.usageMetadata
            ? `Prompt: ${data.usageMetadata.promptTokenCount}, Output: ${data.usageMetadata.candidatesTokenCount}`
            : 'N/A',
        };
      }

      return {
        success: false,
        error: data.error?.message || JSON.stringify(data),
      };
    },
  },
  {
    id: 'groq',
    name: 'Groq',
    color: C.red,
    keyHint: 'gsk_...',
    models: [
      'llama-3.3-70b-versatile',
      'llama-3.1-8b-instant',
      'gemma2-9b-it',
    ],
    buildRequest(apiKey, modelName) {
      const body = JSON.stringify({
        model: modelName,
        max_tokens: 50,
        messages: [{ role: 'user', content: TEST_QUESTION }],
      });

      return {
        method: 'POST',
        hostname: 'api.groq.com',
        path: '/openai/v1/chat/completions',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'Content-Length': Buffer.byteLength(body),
        },
        body,
      };
    },
    parseResponse(data, modelName) {
      if (data.choices && data.choices[0]) {
        return {
          success: true,
          model: data.model || modelName,
          answer: data.choices[0].message.content,
          tokens: data.usage
            ? `Prompt: ${data.usage.prompt_tokens}, Completion: ${data.usage.completion_tokens}`
            : 'N/A',
        };
      }

      return {
        success: false,
        error: data.error?.message || JSON.stringify(data),
      };
    },
  },
  {
    id: 'mistral',
    name: 'Mistral AI',
    color: C.magenta,
    keyHint: 'rl-...',
    models: [
      'mistral-large-2411',
      'mistral-medium-2508',
      'mistral-small-2506',
      'ministral-8b-2512',
    ],
    buildRequest(apiKey, modelName) {
      const body = JSON.stringify({
        model: modelName,
        max_tokens: 50,
        messages: [{ role: 'user', content: TEST_QUESTION }],
      });

      return {
        method: 'POST',
        hostname: 'api.mistral.ai',
        path: '/v1/chat/completions',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'Content-Length': Buffer.byteLength(body),
        },
        body,
      };
    },
    parseResponse(data, modelName) {
      if (data.choices && data.choices[0]) {
        return {
          success: true,
          model: data.model || modelName,
          answer: data.choices[0].message.content,
          tokens: data.usage
            ? `Prompt: ${data.usage.prompt_tokens}, Completion: ${data.usage.completion_tokens}`
            : 'N/A',
        };
      }

      return {
        success: false,
        error: data.error?.message || JSON.stringify(data),
      };
    },
  },
  {
    id: 'cohere',
    name: 'Cohere',
    color: C.cyan,
    keyHint: 'your-cohere-key',
    models: [
      'command-a-03-2025',
      'command-r-plus-08-2024',
      'command-r-08-2024',
    ],
    buildRequest(apiKey, modelName) {
      const body = JSON.stringify({
        model: modelName,
        messages: [{ role: 'user', content: TEST_QUESTION }],
        max_tokens: 50,
        stream: false,
      });

      return {
        method: 'POST',
        hostname: 'api.cohere.com',
        path: '/v2/chat',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'Content-Length': Buffer.byteLength(body),
        },
        body,
      };
    },
    parseResponse(data, modelName) {
      const text = data.message?.content?.[0]?.text || data.text || '';
      if (text) {
        return {
          success: true,
          model: data.model || modelName,
          answer: text,
          tokens: data.usage?.tokens
            ? `Input: ${data.usage.tokens.input_tokens}, Output: ${data.usage.tokens.output_tokens}`
            : 'N/A',
        };
      }

      return {
        success: false,
        error: data.error?.message || data.message || JSON.stringify(data),
      };
    },
  },
];

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function ask(question) {
  return new Promise((resolve) => rl.question(question, resolve));
}

function makeRequest(options, body) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, data: { error: { message: data } } });
        }
      });
    });

    req.on('error', (err) => reject(err));
    req.setTimeout(30000, () => {
      req.destroy();
      reject(new Error('Request timed out (30s)'));
    });

    if (body) {
      req.write(body);
    }

    req.end();
  });
}

function printBanner() {
  const border = '='.repeat(BOX_WIDTH + 2);
  const empty = `|${' '.repeat(BOX_WIDTH)}|`;

  console.clear();
  console.log('');
  console.log(`${C.bold}${C.cyan}  ${border}${C.reset}`);
  console.log(`${C.bold}${C.cyan}  ${empty}${C.reset}`);
  console.log(`${C.bold}${C.cyan}  |${' '.repeat(6)}${C.white}KEYFORGE${C.cyan}${' '.repeat(BOX_WIDTH - 14)}|${C.reset}`);
  console.log(`${C.bold}${C.cyan}  |${' '.repeat(6)}${C.dim}${C.white}AI API Key Tester${C.reset}${C.bold}${C.cyan}${' '.repeat(BOX_WIDTH - 24)}|${C.reset}`);
  console.log(`${C.bold}${C.cyan}  |${' '.repeat(BOX_WIDTH)}|${C.reset}`);
  console.log(`${C.bold}${C.cyan}  ${border}${C.reset}`);
  console.log('');
}

function printDivider() {
  console.log(`${C.dim}  ${'-'.repeat(BOX_WIDTH + 2)}${C.reset}`);
}

function printProviderMenu() {
  console.log(`${C.bold}  Select a provider:${C.reset}`);
  console.log('');
  PROVIDERS.forEach((provider, index) => {
    console.log(`    ${provider.color}${C.bold}[${index + 1}]${C.reset}  ${provider.color}${provider.name}${C.reset}`);
  });
  console.log('');
  console.log(`    ${C.dim}[0]  Exit${C.reset}`);
  console.log('');
}

function printSpinner(text) {
  const frames = ['-', '\\', '|', '/'];
  let index = 0;

  return setInterval(() => {
    process.stdout.write(`\r  ${C.cyan}${frames[index % frames.length]}${C.reset} ${text}`);
    index++;
  }, 80);
}

function stopSpinner(spinner) {
  clearInterval(spinner);
  process.stdout.write(`\r${' '.repeat(60)}\r`);
}

function stripAnsi(text) {
  return text.replace(/\x1b\[[0-9;]*m/g, '');
}

function wrapPlainText(text, width) {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return [''];
  }

  const lines = [];
  let current = '';

  words.forEach((word) => {
    if (!current) {
      current = word;
      return;
    }

    if ((current + ' ' + word).length <= width) {
      current += ` ${word}`;
      return;
    }

    lines.push(current);
    current = word;
  });

  if (current) {
    lines.push(current);
  }

  return lines;
}

function formatBoxEntry(label, value, labelWidth = 10) {
  const prefix = `${label.padEnd(labelWidth)} `;
  const continuation = `${' '.repeat(labelWidth)} `;
  const availableWidth = BOX_WIDTH - 2;
  const rawLines = String(value).split('\n');
  const output = [];

  rawLines.forEach((rawLine, rawIndex) => {
    const wrapped = wrapPlainText(stripAnsi(rawLine), availableWidth - (rawIndex === 0 ? prefix.length : continuation.length));

    wrapped.forEach((segment, segmentIndex) => {
      if (rawIndex === 0 && segmentIndex === 0) {
        output.push(`${prefix}${segment}`);
      } else {
        output.push(`${continuation}${segment}`);
      }
    });
  });

  return output;
}

function printBoxLine(color, text = '') {
  const plainText = stripAnsi(text);
  const padding = Math.max(0, BOX_WIDTH - plainText.length - 1);
  console.log(`  ${color}|${C.reset} ${text}${' '.repeat(padding)}${color}|${C.reset}`);
}

function printBox(color, entries) {
  console.log(`  ${color}+${'-'.repeat(BOX_WIDTH)}+${C.reset}`);
  entries.forEach((entry) => {
    if (entry === '') {
      printBoxLine(color, '');
      return;
    }

    if (typeof entry === 'string') {
      formatBoxEntry('', entry, 0).forEach((line) => printBoxLine(color, line));
      return;
    }

    formatBoxEntry(`${entry.label}:`, entry.value).forEach((line) => printBoxLine(color, line));
  });
  console.log(`  ${color}+${'-'.repeat(BOX_WIDTH)}+${C.reset}`);
}

async function promptAfterResult() {
  console.log('');
  const nextStep = (await ask(`  ${C.dim}Press Enter to test another key, or type 0 to exit: ${C.reset}`)).trim().toLowerCase();
  if (nextStep === '0' || nextStep === 'exit') {
    console.log('');
    console.log(`  ${C.cyan}Goodbye!${C.reset}`);
    console.log('');
    rl.close();
    process.exit(0);
  }

  console.log('');
}

async function promptForApiKey() {
  const apiKeyRaw = await passwordPrompt(`  ${C.bold}Paste your API key: ${C.reset}`, { method: 'hide', maskChar: '' });
  return (apiKeyRaw || '').trim();
}

async function main() {
  printBanner();

  while (true) {
    printDivider();
    printProviderMenu();

    const choice = await ask(`  ${C.bold}Enter choice (1-${PROVIDERS.length}): ${C.reset}`);
    const index = parseInt(choice, 10);

    if (choice.trim() === '0' || choice.trim().toLowerCase() === 'exit') {
      console.log('');
      console.log(`  ${C.cyan}Goodbye!${C.reset}`);
      console.log('');
      rl.close();
      process.exit(0);
    }

    if (Number.isNaN(index) || index < 1 || index > PROVIDERS.length) {
      console.log(`\n  ${C.red}X Invalid choice. Pick 1-${PROVIDERS.length} or 0 to exit.${C.reset}\n`);
      continue;
    }

    const provider = PROVIDERS[index - 1];
    console.log('');
    console.log(`  ${provider.color}${C.bold}> ${provider.name}${C.reset}`);
    console.log(`  ${C.dim}Key format: ${provider.keyHint}${C.reset}`);
    console.log('');

    console.log(`  ${C.bold}Select model:${C.reset}`);
    console.log('');
    provider.models.forEach((model, modelIndex) => {
      console.log(`    ${provider.color}${C.bold}[${modelIndex + 1}]${C.reset}  ${model}`);
    });
    console.log(`    ${provider.color}${C.bold}[${provider.models.length + 1}]${C.reset}  other`);
    console.log('');

    const modelChoice = await ask(`  ${C.bold}Enter choice (1-${provider.models.length + 1}): ${C.reset}`);
    const modelIndex = parseInt(modelChoice, 10);
    let selectedModel = '';

    if (modelIndex === provider.models.length + 1) {
      selectedModel = (await ask(`\n  ${C.bold}Enter custom model name: ${C.reset}`)).trim();
    } else if (modelIndex >= 1 && modelIndex <= provider.models.length) {
      selectedModel = provider.models[modelIndex - 1];
    } else {
      console.log(`\n  ${C.red}X Invalid choice. Going back to menu.${C.reset}\n`);
      continue;
    }

    if (!selectedModel) {
      console.log(`\n  ${C.red}X No model entered. Going back to menu.${C.reset}\n`);
      continue;
    }

    console.log('');
    const apiKey = await promptForApiKey();

    if (!apiKey) {
      console.log(`\n  ${C.red}X No key entered. Going back to menu.${C.reset}\n`);
      continue;
    }

    console.log('');
    console.log(`  ${C.dim}Question: "${TEST_QUESTION}"${C.reset}`);
    console.log('');

    const spinner = printSpinner('Sending request...');
    const startTime = Date.now();

    try {
      const requestOptions = provider.buildRequest(apiKey, selectedModel);
      const { body, ...httpOptions } = requestOptions;
      const { status, data } = await makeRequest(httpOptions, body);
      const elapsedMs = Date.now() - startTime;
      const elapsedSeconds = (elapsedMs / 1000).toFixed(3);

      stopSpinner(spinner);

      if (status >= 200 && status < 300) {
        const result = provider.parseResponse(data, selectedModel);

        if (result.success) {
          const answerLines = String(result.answer || '').trim().split('\n');

          console.log(`  ${C.bgGreen}${C.white}${C.bold}  OK KEY IS VALID  ${C.reset}`);
          console.log('');
          printBox(C.green, [
            { label: 'Provider', value: `${provider.color}${provider.name}${C.reset}` },
            { label: 'Model', value: result.model },
            { label: 'Status', value: `${C.green}HTTP ${status}${C.reset}` },
            { label: 'Time', value: `${elapsedSeconds}s (${elapsedMs} ms)` },
            { label: 'Tokens', value: result.tokens },
            '',
            { label: 'Question', value: `${C.dim}"${TEST_QUESTION}"${C.reset}` },
            { label: 'Answer', value: answerLines.map((line) => `"${line}"`).join('\n') },
          ]);
        } else {
          console.log(`  ${C.bgRed}${C.white}${C.bold}  X KEY IS INVALID   ${C.reset}`);
          console.log('');
          console.log(`  ${C.red}Error: ${result.error}${C.reset}`);
        }
      } else {
        const result = provider.parseResponse(data, selectedModel);
        const errorLines = String(result.error || 'Unknown error').split('\n');

        let verdict = '';
        let boxColor = C.red;

        if (status === 429) {
          verdict = '! RATE LIMIT HIT';
          boxColor = C.yellow;
          console.log(`  ${C.bgYellow}${C.black}${C.bold}  ${verdict}   ${C.reset}`);
        } else if (status === 401 || status === 403) {
          verdict = 'X KEY IS INVALID';
          console.log(`  ${C.bgRed}${C.white}${C.bold}  ${verdict}   ${C.reset}`);
        } else if (status === 404) {
          verdict = 'X MODEL NOT FOUND';
          console.log(`  ${C.bgRed}${C.white}${C.bold}  ${verdict}   ${C.reset}`);
        } else if (status === 400) {
          verdict = 'X BAD REQUEST';
          console.log(`  ${C.bgRed}${C.white}${C.bold}  ${verdict}     ${C.reset}`);
        } else if (status >= 500) {
          verdict = 'X PROVIDER ERROR';
          console.log(`  ${C.bgRed}${C.white}${C.bold}  ${verdict}    ${C.reset}`);
        } else {
          verdict = 'X KEY IS INVALID';
          console.log(`  ${C.bgRed}${C.white}${C.bold}  ${verdict}   ${C.reset}`);
        }

        console.log('');
        printBox(boxColor, [
          { label: 'Provider', value: `${provider.color}${provider.name}${C.reset}` },
          { label: 'Status', value: `${boxColor}HTTP ${status}${C.reset}` },
          { label: 'Time', value: `${elapsedSeconds}s (${elapsedMs} ms)` },
          { label: 'Error', value: `${C.yellow}${errorLines.join('\n')}${C.reset}` },
        ]);
      }
    } catch (err) {
      stopSpinner(spinner);
      console.log(`  ${C.bgRed}${C.white}${C.bold}  X REQUEST FAILED   ${C.reset}`);
      console.log('');
      console.log(`  ${C.red}Network Error: ${err.message}${C.reset}`);
    }

    await promptAfterResult();
  }
}

main().catch((err) => {
  console.error(`\n${C.red}Fatal error: ${err.message}${C.reset}`);
  process.exit(1);
});
