# AI-Enabled AR Indoor Navigation System with Voice Assistant and Emergency Guidance

An elegant 3D-inspired full-stack web application that simulates indoor AR navigation, voice-driven routing, and emergency-safe guidance for campuses, malls, and hospitals.

## 200-Word Project Brief

This project delivers an AI-enabled indoor navigation platform designed for environments where standard GPS performs poorly, such as academic buildings, hospitals, and shopping complexes. The system combines augmented-reality-style route visualization, voice command processing, and emergency evacuation intelligence in one unified experience. Users can select destinations manually or speak natural requests such as “Take me to the lab” and immediately receive route guidance. The interface simulates AR overlays with animated directional waypoints, giving users an intuitive understanding of indoor movement paths. The backend stores buildings, floors, locations, navigation sessions, voice intents, and emergency events, enabling analytics and future optimization.

The application also includes an emergency mode that identifies available exit points and surfaces active alerts so users can quickly follow safer paths during fire, panic, or drill scenarios. Administrators can manage buildings and seed core datasets for rapid setup. The frontend design uses glassmorphism, layered gradients, smooth transitions, and specialized animations (AR pulse markers, voice waveform, emergency highlighting) to provide a modern and immersive experience. By integrating AR simulation, AI-like voice intent handling, and safety-first workflows, the platform offers a smart, scalable, and interactive indoor guidance system for modern infrastructure.

## Tech Stack

- Next.js 16 (App Router) + TypeScript
- Prisma ORM + SQLite
- Framer Motion animations
- Zod validation
- JWT + bcryptjs auth basics

## Project Structure

```text
src/
	app/
		api/
			auth/login
			auth/register
			buildings
			navigation
			voice
			emergency
			admin/seed
		auth/login
		auth/register
		dashboard
		ar-navigation
		voice-assistant
		emergency
		admin
		map-viewer
	components/
		layout/
		ui/
		ar/
		voice/
		emergency/
	lib/
prisma/
	schema.prisma
	seed.ts
```

## Setup

```bash
npm install
npm run prisma:generate
npm run prisma:push
npm run prisma:seed
npm run dev
```

Open `http://localhost:3000`.

## API Endpoints

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/buildings`, `POST /api/buildings`
- `POST /api/navigation`
- `POST /api/voice`
- `GET /api/emergency`, `POST /api/emergency`
- `POST /api/admin/seed`

## Frontend Pages

- `/` Landing page with hero, animations, and project brief
- `/auth/login`, `/auth/register`
- `/dashboard`
- `/ar-navigation`
- `/voice-assistant`
- `/emergency`
- `/admin`
- `/map-viewer`

## Checkpoint Coverage

- Defined project structure and stack
- Created implementation plan and executed setup
- Implemented Prisma schema/models for users, buildings, floors, locations, logs, emergencies, voice commands
- Built requested backend APIs
- Built requested frontend pages with modern animated UI
- Added reusable design system and animation components
- Verified with lint, build, Prisma sync/seed, and API smoke tests

## Verification Commands

```bash
npm run lint
npm run build
```

Optional smoke checks while dev server is running:

```bash
curl http://localhost:3000/api/buildings
curl -X POST http://localhost:3000/api/voice -H 'Content-Type: application/json' -d '{"command":"Take me to AI Lab"}'
curl -X POST http://localhost:3000/api/navigation -H 'Content-Type: application/json' -d '{"destinationText":"AI Lab","mode":"VOICE"}'
curl http://localhost:3000/api/emergency
```
