# Contributing to Compose

Thank you for your interest in contributing!

## Code of Conduct

By participating in this project, you agree to abide by our standards of professional and respectful collaboration.

## Setup Instructions

1. Fork and clone the repository.
2. Configure `.env` from `.env.example`.
3. Install dependencies:
   ```bash
   pnpm install
   ```
4. Run tests:
   ```bash
   pnpm test
   npx playwright test
   ```

## Development Guidelines
- Always validate all API requests using **Zod**.
- Maintain the strict zero-log policy across `/api/proxy/**` routes.
- Verify that no credentials table is introduced. Groq/Tavily keys must reside only on the client.
