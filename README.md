# KeyForge

KeyForge is a terminal-based API key tester for major AI providers. It lets you choose a provider, pick a model, enter an API key securely, send a small test prompt, and see whether the key works along with the HTTP status, response time, and returned output.

## Features

- Test API keys from a simple terminal interface
- Supports Anthropic, OpenAI, Google Gemini, Groq, Mistral, and Cohere
- Hidden API key input using a password-style prompt
- Shows request status, response time, and parsed model output
- Supports preset models and custom model names

## Requirements

- Node.js 18 or newer recommended
- npm

## Installation

```bash
npm install
```

`npm install` downloads all required packages listed in `package.json`, including `password-prompt`, which is used to hide API key input in the terminal.

## Run

```bash
npm start
```

On a new machine, run `npm install` before `npm start`.

## How It Works

1. Select a provider from the menu.
2. Choose one of the listed models or enter a custom model name.
3. Paste your API key when prompted.
4. KeyForge sends a small test request and prints the result.

## Notes

- A successful response means the API key and selected model were accepted by the provider.
- A `429` response usually means rate limit, quota, or billing restrictions instead of an invalid key.
- Actual model availability depends on your provider account and access permissions.
