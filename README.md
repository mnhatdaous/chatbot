# Chatbot

Chat application with AI responses, file uploads, and chat history.

Built with React, Node.js, Express, and MongoDB.

## Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) — download and install for your OS
- A [Gemini API key](https://aistudio.google.com/apikey)

## Quick Start

### 1. Install Docker Desktop

Download from <https://www.docker.com/products/docker-desktop/> and follow the installer. Once installed, open Docker Desktop and wait until it says "Running".

### 2. Configure environment

```bash
cp .env.example .env
```

Open `.env` and add your Gemini API key:

```bash
GEMINI_API_KEY=your-key-here
```

### 3. Run the app

```bash
docker compose up -d
```

Open <http://localhost:3000>

### Useful commands

```bash
docker compose up -d --build   # rebuild after code changes
docker compose logs -f         # view logs
docker compose down            # stop the app
```
