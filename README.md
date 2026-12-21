# ClauseEffect — Project Documentation

ClauseEffect is an AI-assisted legal deal diligence and contract analysis platform. It is a portfolio project inspired by publicly described legal-product workflows; it does not reproduce any company's proprietary implementation.

## Purpose

Build a credible, working legal software product that demonstrates:
- Full-stack software engineering.
- Legal document ingestion and structural preservation.
- Retrieval-augmented generation (RAG), implemented as an understandable application pipeline.
- LLM-assisted contract analysis and drafting.
- Evaluation, validation, traceability, and human review.
- Secure multi-tenant design.

The project should be built incrementally. Prioritize a working end-to-end workflow over implementing the entire long-term vision at once.

## Current application

The current application is a React and TypeScript front-end prototype for reviewing illustrative deal findings. Its sample findings and review decisions live in browser memory; uploads, sharing, and review decisions are not connected to a backend or persistent storage.

### Requirements

- Node.js 22.13 LTS or Node.js 24 LTS.
- npm (included with Node.js).

### Run locally

Installation:
```sh
npm install
```

Run development server and linked database
```sh
npm run dev:server
```

NOTE: Local PostgreSQL database must be created
Default name: clauseeffect_dev

The development server prints the local URL. To run the unit tests, static checks, and production build:

```sh
npm test
npm run lint
npm run build
```

Use `npm run test:watch` while developing to rerun unit tests as files change.

### Source layout

```text
src/
  components/   Reusable interface pieces
  data/         Illustrative sample records
  App.tsx       Page composition and prototype state
  main.tsx      React entry point
  types.ts      Shared domain types
  styles.css    Existing visual design
```

The frontend uses Vite, React, and TypeScript. The initial architecture is a modular monolith in one repository, with a background worker in the same codebase. Backend framework, database, authentication, document processing, and AI provider choices remain open.

## Start here

Read these documents in order:

1. `docs/PRODUCT_REQUIREMENTS.md` — product purpose, users, workflows, and MVP scope.
2. `docs/ARCHITECTURE.md` — proposed system boundaries and architectural principles.
3. `docs/RAG_AND_DOCUMENT_PROCESSING.md` — document ingestion, structure, chunking, embeddings, retrieval, and generation.
4. `docs/AI_WORKFLOWS.md` — analysis, recommendations, drafting, and human approval.
5. `docs/DATA_MODEL.md` — conceptual entities and relationships.
6. `docs/EVALUATION_AND_VALIDATION.md` — testing and measuring AI quality.
7. `docs/SECURITY_AND_PRIVACY.md` — security requirements and threat considerations.
8. `docs/IMPLEMENTATION_ROADMAP.md` — phased delivery plan.
9. `docs/DECISIONS_AND_OPEN_QUESTIONS.md` — decisions not yet made and assumptions to verify.
10. `AGENTS.md` — instructions for Codex and other coding agents working in this repository.
11. `docs/DEVELOPMENT_WORKFLOW.md` — branch, commit, and automated check conventions.

## Stack decisions

The frontend and initial architecture choices are recorded in `docs/DECISIONS_AND_OPEN_QUESTIONS.md`. Do not silently lock in a database, cloud provider, ORM, or AI orchestration library. Inspect the repository and record material decisions before introducing major dependencies or infrastructure.

## Product principle

Use AI where it provides meaningful value, but use ordinary code for deterministic responsibilities. RAG supplies relevant evidence; the LLM interprets and generates; application code manages permissions, workflows, validation, persistence, and approval. AI output is a proposal, not an authorized legal decision.
